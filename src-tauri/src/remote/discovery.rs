//! Découverte des autres Metrx du réseau local (mDNS, comme Bonjour).
//!
//! Écouter les annonces demande d'ouvrir le port 5353. Sous Windows, ça suffit pour que le pare-feu
//! demande l'autorisation, alors que chercher une machine ne partage rien : la recherche y pose donc
//! des questions sans ouvrir de port, comme une simple requête DNS (`ask`). Ailleurs, le pare-feu ne
//! demande rien, et certains sous Linux ne laissent passer que les réponses arrivant sur 5353.

use std::collections::{BTreeMap, HashMap};
use std::io;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::time::Duration;

use if_addrs::get_if_addrs;
use mdns_sd::{ResolvedService, ServiceDaemon, ServiceEvent, ServiceInfo};
use simple_dns::rdata::RData;
use simple_dns::{CLASS, Name, Packet, QCLASS, QTYPE, Question, TYPE};
use socket2::{Domain, Protocol, SockRef, Socket, Type};
use tokio::net::UdpSocket;
use tokio::sync::mpsc;
use tokio::time::{Instant, timeout_at};

use super::protocol::{Identity, clean_name};

const SERVICE: &str = "_metrx._tcp.local.";
const MDNS: (Ipv4Addr, u16) = (Ipv4Addr::new(224, 0, 0, 251), 5353);

const MAX_PACKET: usize = 9000;
const ROUND: Duration = Duration::from_secs(2);
/// La fenêtre « Ajouter un Metrx » attend une réponse rapide, une machine éteinte peut attendre
const FAST_ROUNDS: u32 = 5;
const SLOW_ROUND: Duration = Duration::from_secs(10);
/// Questions sans réponse avant de considérer qu'un Metrx est parti
const MAX_MISSES: u32 = 3;

#[derive(Clone, Debug, PartialEq)]
pub struct Found {
    pub id: String,
    pub identity: Identity,
    pub addresses: Vec<SocketAddr>,
}

pub enum Event {
    Found(Found),
    Gone(String),
}

/// Annonce ce Metrx. Renvoie le nom à redonner à `ServiceDaemon::unregister`.
pub fn announce(
    daemon: &ServiceDaemon,
    id: &str,
    identity: &Identity,
    port: u16,
) -> mdns_sd::Result<String> {
    let host = format!("metrx-{id}.local.");
    let properties = BTreeMap::from([
        ("id", id),
        ("name", &identity.name),
        ("platform", &identity.platform),
    ]);
    let properties: Vec<_> = properties.into_iter().collect();
    // L'id sert de nom : deux machines peuvent porter le même
    let service =
        ServiceInfo::new(SERVICE, id, &host, "", port, &properties[..])?.enable_addr_auto();
    let fullname = service.get_fullname().to_string();

    daemon.register(service)?;
    Ok(fullname)
}

/// Écoute les annonces, jusqu'à `stop_browse`
pub async fn browse(daemon: ServiceDaemon, events: mpsc::Sender<Event>) -> mdns_sd::Result<()> {
    let services = daemon.browse(SERVICE)?;

    while let Ok(event) = services.recv_async().await {
        let event = match event {
            ServiceEvent::ServiceResolved(service) => from_service(&service).map(Event::Found),
            ServiceEvent::ServiceRemoved(_, fullname) => Some(Event::Gone(instance_id(&fullname))),
            ServiceEvent::SearchStopped(_) => break,
            _ => None,
        };

        let Some(event) = event else {
            continue;
        };

        if events.send(event).await.is_err() {
            break;
        }
    }
    Ok(())
}

pub fn stop_browse(daemon: &ServiceDaemon) {
    let _ = daemon.stop_browse(SERVICE);
}

/// Pose la question régulièrement, sans jamais ouvrir de port
pub async fn ask(events: mpsc::Sender<Event>) {
    let mut misses: HashMap<String, u32> = HashMap::new();

    for round in 0.. {
        let started = Instant::now();

        misses.values_mut().for_each(|count| *count += 1);
        if let Err(error) = ask_once(&events, &mut misses).await {
            eprintln!("[remote] Recherche impossible : {error}");
        }

        let gone: Vec<_> = misses
            .iter()
            .filter(|(_, count)| **count >= MAX_MISSES)
            .map(|(id, _)| id.clone())
            .collect();

        for id in gone {
            misses.remove(&id);
            let _ = events.send(Event::Gone(id)).await;
        }
        if events.is_closed() {
            return;
        }
        tokio::time::sleep_until(
            started
                + if round < FAST_ROUNDS {
                    ROUND
                } else {
                    SLOW_ROUND
                },
        )
        .await;
    }
}

async fn ask_once(
    events: &mpsc::Sender<Event>,
    misses: &mut HashMap<String, u32>,
) -> io::Result<()> {
    let socket = send_question()?;
    let deadline = Instant::now() + ROUND;
    let mut buffer = vec![0; MAX_PACKET];

    while let Ok(received) = timeout_at(deadline, socket.recv_from(&mut buffer)).await {
        let (len, _) = received?;

        if let Some(found) = read_answer(&buffer[..len]) {
            misses.insert(found.id.clone(), 0);
            let _ = events.send(Event::Found(found)).await;
        }
    }
    Ok(())
}

/// Le socket n'est volontairement lié à aucune adresse : le système choisit un port au premier
/// envoi, et le pare-feu de Windows y voit un client qui attend sa réponse
fn send_question() -> io::Result<UdpSocket> {
    let socket = Socket::new(Domain::IPV4, Type::DGRAM, Some(Protocol::UDP))?;
    let question = question().map_err(io::Error::other)?;
    let mut sent = false;

    for interface in get_if_addrs()? {
        let IpAddr::V4(ip) = interface.ip() else {
            continue;
        };

        if (ip.is_private() || ip.is_link_local())
            && SockRef::from(&socket).set_multicast_if_v4(&ip).is_ok()
        {
            sent |= socket
                .send_to(&question, &SocketAddr::from(MDNS).into())
                .is_ok();
        }
    }
    if !sent {
        return Err(io::ErrorKind::NetworkUnreachable.into());
    }

    socket.set_nonblocking(true)?;
    UdpSocket::from_std(socket.into())
}

fn question() -> Result<Vec<u8>, simple_dns::SimpleDnsError> {
    let mut packet = Packet::new_query(0);

    packet.questions.push(Question::new(
        Name::new(SERVICE.trim_end_matches('.'))?,
        QTYPE::TYPE(TYPE::PTR),
        QCLASS::CLASS(CLASS::IN),
        false,
    ));
    packet.build_bytes_vec()
}

/// Chaque Metrx répond pour lui seul, avec tout ce qu'il faut dans le même paquet
fn read_answer(bytes: &[u8]) -> Option<Found> {
    let packet = Packet::parse(bytes).ok()?;
    let mut instance = None;
    let mut port = None;
    let mut properties = HashMap::new();
    let mut addresses = Vec::new();

    for record in packet.answers.iter().chain(&packet.additional_records) {
        match &record.rdata {
            RData::PTR(name) if is_service(&record.name) => instance = Some(name.to_string()),
            RData::SRV(service) => port = Some(service.port),
            RData::TXT(text) => properties = text.attributes(),
            RData::A(address) => addresses.push(Ipv4Addr::from(address.address)),
            _ => {}
        }
    }

    let id = instance_id(&instance?);
    let property = |key: &str| properties.get(key).cloned().flatten().unwrap_or_default();

    new_found(
        &id,
        &property("name"),
        &property("platform"),
        port?,
        addresses,
    )
}

fn is_service(name: &Name) -> bool {
    name.to_string()
        .eq_ignore_ascii_case(SERVICE.trim_end_matches('.'))
}

fn from_service(service: &ResolvedService) -> Option<Found> {
    let property = |key| service.get_property_val_str(key).unwrap_or_default();

    new_found(
        property("id"),
        property("name"),
        property("platform"),
        service.get_port(),
        service.get_addresses_v4(),
    )
}

fn new_found(
    id: &str,
    name: &str,
    platform: &str,
    port: u16,
    ips: impl IntoIterator<Item = Ipv4Addr>,
) -> Option<Found> {
    let mut ips: Vec<_> = ips
        .into_iter()
        .filter(|ip| ip.is_private() || ip.is_link_local())
        .collect();

    // 172.x : souvent un réseau virtuel (Docker, WSL…), essayé après les autres
    ips.sort_by_key(|ip| (ip.octets()[0] == 172, ip.is_link_local(), ip.octets()));
    ips.dedup();

    if id.is_empty() || ips.is_empty() {
        return None;
    }

    Some(Found {
        id: clean_name(id),
        identity: Identity {
            name: clean_name(name),
            platform: clean_name(platform),
        },
        addresses: ips.into_iter().map(|ip| (ip, port).into()).collect(),
    })
}

/// Id contenu dans le nom d'un service
fn instance_id(fullname: &str) -> String {
    clean_name(fullname.split('.').next().unwrap_or_default())
}

#[cfg(test)]
mod tests {
    use super::*;
    use simple_dns::ResourceRecord;
    use simple_dns::rdata::{A, PTR, SRV, TXT};

    fn answer(service: &'static str, ip: Ipv4Addr) -> Vec<u8> {
        let instance = Name::new("a1b2._metrx._tcp.local").unwrap();
        let host = Name::new("metrx-a1b2.local").unwrap();
        let mut packet = Packet::new_reply(0);
        let record =
            |name: &Name<'static>, data| ResourceRecord::new(name.clone(), CLASS::IN, 10, data);
        let text = TXT::new()
            .with_string("id=a1b2")
            .unwrap()
            .with_string("name=Salon")
            .unwrap()
            .with_string("platform=windows")
            .unwrap();
        let service = Name::new(service).unwrap();

        packet
            .answers
            .push(record(&service, RData::PTR(PTR(instance.clone()))));
        packet.additional_records.extend([
            record(
                &instance,
                RData::SRV(SRV {
                    priority: 0,
                    weight: 0,
                    port: 47610,
                    target: host.clone(),
                }),
            ),
            record(&instance, RData::TXT(text)),
            record(&host, RData::A(A { address: ip.into() })),
        ]);
        packet.build_bytes_vec_compressed().unwrap()
    }

    #[test]
    fn answer_of_a_metrx_is_read() {
        let found = read_answer(&answer("_metrx._tcp.local", Ipv4Addr::new(192, 168, 1, 20)));

        assert_eq!(
            found,
            Some(Found {
                id: "a1b2".into(),
                identity: Identity {
                    name: "Salon".into(),
                    platform: "windows".into(),
                },
                addresses: vec!["192.168.1.20:47610".parse().unwrap()],
            })
        );
    }

    #[test]
    fn other_answers_are_ignored() {
        let local = Ipv4Addr::new(192, 168, 1, 20);

        assert_eq!(read_answer(&answer("_http._tcp.local", local)), None);
        assert_eq!(
            read_answer(&answer("_metrx._tcp.local", Ipv4Addr::new(8, 8, 8, 8))),
            None
        );
        assert_eq!(read_answer(b"pas du DNS"), None);
    }
}
