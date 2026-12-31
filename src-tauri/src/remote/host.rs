//! Côté qui partage : accepte les Metrx autorisés et leur envoie les mesures de cette machine.

use std::io;
use std::net::{IpAddr, Ipv4Addr, SocketAddr};
use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use serde_json::value::RawValue;
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::mpsc;
use tokio::task::AbortHandle;
use tokio::time::timeout;

use super::channel::{self, Channel};
use super::config::{Client, key_id};
use super::core::{Error, Remote, now_ms};
use super::discovery;
use super::pairing::{Exchange, Side};
use super::protocol::{
    ClientMessage, HostMessage, Identity, Intent, PROTOCOL, Refusal, Watch, clean_name,
};

/// Port fixe, pour qu'une adresse tapée à la main et une règle de pare-feu restent valables ; les
/// suivants servent quand il est pris
pub const PORT: u16 = 47610;
const PORT_ATTEMPTS: u16 = 10;

const CODE_LIFETIME: Duration = Duration::from_secs(120);
const MAX_WRONG_CODES: u8 = 5;

const REPLY_TIMEOUT: Duration = Duration::from_secs(10);
/// Un message au moins toutes les 5 s, pour que l'autre machine voie vite une coupure
const ALIVE_INTERVAL: Duration = Duration::from_secs(5);
/// Un client trop lent saute des mesures au lieu de les accumuler
const PENDING_METRICS: usize = 2;
/// Un client ne peut pas faire lire les sondes plus souvent que ça
const MIN_INTERVAL: u64 = 500;
/// Au-delà de 2^31 ms, le minuteur du sidecar déborde et se déclenche sans arrêt
const MAX_INTERVAL: u64 = 60_000;

pub(super) struct Host {
    pub port: u16,
    task: AbortHandle,
    announced: Option<String>,
}

pub(super) struct Pairing {
    pub code: String,
    pub expires_at: u64,
    wrong_codes: u8,
}

/// Metrx connecté, qui lit cette machine
pub(super) struct Reader {
    pub client_id: String,
    /// `None` tant qu'il n'a rien demandé
    watch: Option<Watch>,
    /// A reçu toutes les valeurs partagées au moins une fois depuis la dernière fois qu'elles ont été
    /// choisies
    complete: bool,
    sender: mpsc::Sender<Box<RawValue>>,
}

/// Ce que le sidecar lit pour tous les Metrx connectés
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Collection {
    #[serde(flatten)]
    pub watch: Watch,
    /// Toutes les valeurs partagées, même celles qui ne changent pas, quoi que demande `watch`
    pub complete: bool,
    /// Ids des tuiles à ne pas envoyer
    pub unshared: Vec<String>,
}

impl Remote {
    pub async fn set_sharing(self: &Arc<Self>, enabled: bool, name: &str) -> Result<(), Error> {
        let name = clean_name(name);
        let (was_enabled, renamed) = {
            let mut inner = self.lock();
            let config = &mut inner.config;
            let before = (config.sharing, !name.is_empty() && name != config.name);

            config.sharing = enabled;
            if before.1 {
                config.name = name;
            }
            before
        };
        let saved = self.save();

        if !enabled {
            self.stop_host();
        } else if !was_enabled || self.lock().host.is_none() {
            self.start_host().await;
        } else if renamed {
            self.announce();
        }

        self.publish();
        saved
    }

    pub fn set_unshared(&self, mut probes: Vec<String>) -> Result<(), Error> {
        probes.sort();
        probes.dedup();
        {
            let mut inner = self.lock();

            if inner.config.unshared == probes {
                return Ok(());
            }
            inner.config.unshared = probes;
            // Un nouvel envoi complet remplace tout ce que les autres Metrx connaissent
            for reader in inner.readers.values_mut() {
                reader.complete = false;
            }
        }
        self.update_collection();
        self.save()
    }

    pub(super) async fn start_host(self: &Arc<Self>) {
        let listener = match listen().await {
            Ok(listener) => listener,
            Err(error) => {
                eprintln!("[remote] Partage impossible : {error}");
                self.lock().host_error = Some(Error::Port);
                return;
            }
        };
        let port = listener.local_addr().map_or(PORT, |address| address.port());
        let remote = self.clone();
        let task = tokio::spawn(async move { remote.accept(listener).await }).abort_handle();

        {
            let mut inner = self.lock();

            inner.host_error = None;
            if let Some(previous) = inner.host.replace(Host {
                port,
                task,
                announced: None,
            }) {
                previous.task.abort();
            }
        }
        self.announce();
    }

    fn stop_host(&self) {
        let (host, daemon) = {
            let mut inner = self.lock();

            inner.pairing = None;
            inner.host_error = None;
            // Sans leur `sender`, les connexions en cours se ferment
            inner.readers.clear();
            (inner.host.take(), inner.daemon.clone())
        };

        if let Some(host) = host {
            host.task.abort();
            if let (Some(daemon), Some(name)) = (daemon, host.announced) {
                let _ = daemon.unregister(&name);
            }
        }
        self.release_daemon();
        self.update_collection();
    }

    /// Sans annonce, l'autre machine peut encore entrer l'adresse à la main
    fn announce(&self) {
        let Ok(daemon) = self.daemon() else {
            return;
        };
        let identity = self.identity();
        let mut inner = self.lock();
        let id = key_id(&inner.config.public_key);

        if let Some(host) = &mut inner.host {
            match discovery::announce(&daemon, &id, &identity, host.port) {
                Ok(name) => host.announced = Some(name),
                Err(error) => eprintln!("[remote] Annonce impossible : {error}"),
            }
        }
    }

    async fn accept(self: Arc<Self>, listener: TcpListener) {
        loop {
            let (stream, peer) = match listener.accept().await {
                Ok(accepted) => accepted,
                Err(error) => {
                    eprintln!("[remote] Connexion perdue : {error}");
                    tokio::time::sleep(Duration::from_secs(1)).await;
                    continue;
                }
            };

            if !is_local(peer) {
                continue;
            }
            let Ok(permit) = self.connections.clone().try_acquire_owned() else {
                continue;
            };
            let remote = self.clone();

            tokio::spawn(async move {
                // Une coupure est normale : l'autre Metrx s'est fermé ou a changé de réseau
                let _ = remote.serve(stream).await;
                drop(permit);
            });
        }
    }

    async fn serve(self: Arc<Self>, stream: TcpStream) -> io::Result<()> {
        let mut channel = Channel::accept(stream, &self.private_key()).await?;
        let ClientMessage::Hello {
            protocol,
            identity,
            intent,
        } = receive(&mut channel.reader).await?
        else {
            return Err(unexpected());
        };

        if protocol != PROTOCOL {
            return refuse(&mut channel, Refusal::Incompatible).await;
        }
        match intent {
            Intent::Pair => self.serve_pairing(channel, identity.sanitized()).await,
            Intent::Read => self.serve_metrics(channel).await,
        }
    }

    async fn serve_pairing(&self, mut channel: Channel, identity: Identity) -> io::Result<()> {
        let code = self.lock().pairing.as_ref().map(|it| it.code.clone());
        let Some(code) = code else {
            return refuse(&mut channel, Refusal::NoCode).await;
        };
        let ClientMessage::Exchange(message) = receive(&mut channel.reader).await? else {
            return Err(unexpected());
        };
        let exchange = Exchange::start(Side::Host, &code, &channel.handshake_hash);

        channel
            .writer
            .send(&HostMessage::Exchange(exchange.message.clone()))
            .await?;

        let proof = exchange.finish(&message).ok_or_else(unexpected)?;
        let ClientMessage::Proof(client_proof) = receive(&mut channel.reader).await? else {
            return Err(unexpected());
        };

        // Le client prouve le code en premier : s'il se trompe, il n'apprend rien
        if let Err(refusal) = self.use_code(&code, proof.accepts(&client_proof)) {
            self.publish();
            return refuse(&mut channel, refusal).await;
        }

        {
            let mut inner = self.lock();
            let clients = &mut inner.config.clients;

            clients.retain(|client| client.key != channel.remote_key);
            clients.push(Client {
                key: channel.remote_key.clone(),
                name: identity.name,
                platform: identity.platform,
            });
        }
        let _ = self.save();
        self.publish();

        channel
            .writer
            .send(&HostMessage::Proof(proof.own()))
            .await?;
        channel
            .writer
            .send(&HostMessage::Welcome(self.identity()))
            .await
    }

    /// Un code sert une fois, et disparaît après quelques erreurs
    fn use_code(&self, code: &str, is_right: bool) -> Result<(), Refusal> {
        let mut inner = self.lock();
        let Some(pairing) = inner.pairing.as_mut().filter(|it| it.code == code) else {
            return Err(Refusal::NoCode);
        };

        if is_right {
            inner.pairing = None;
            return Ok(());
        }

        pairing.wrong_codes += 1;
        if pairing.wrong_codes >= MAX_WRONG_CODES {
            inner.pairing = None;
        }
        Err(Refusal::WrongCode)
    }

    pub fn open_pairing(self: &Arc<Self>) -> Result<(), Error> {
        let mut random = [0; 4];

        getrandom::fill(&mut random).map_err(|_| Error::NoCode)?;

        let code = format!("{:06}", u32::from_ne_bytes(random) % 1_000_000);
        let expires_at = now_ms() + CODE_LIFETIME.as_millis() as u64;

        {
            let mut inner = self.lock();

            if inner.host.is_none() {
                return Err(Error::Port);
            }
            inner.pairing = Some(Pairing {
                code,
                expires_at,
                wrong_codes: 0,
            });
        }
        self.publish();

        let remote = self.clone();

        tokio::spawn(async move {
            tokio::time::sleep(CODE_LIFETIME).await;
            remote.close_pairing_opened_at(expires_at);
        });
        Ok(())
    }

    fn close_pairing_opened_at(&self, expires_at: u64) {
        let expired = {
            let mut inner = self.lock();

            inner
                .pairing
                .take_if(|pairing| pairing.expires_at == expires_at)
                .is_some()
        };

        if expired {
            self.publish();
        }
    }

    pub fn close_pairing(&self) {
        self.lock().pairing = None;
        self.publish();
    }

    pub fn revoke(&self, client_id: &str) -> Result<(), Error> {
        {
            let mut inner = self.lock();

            inner
                .config
                .clients
                .retain(|client| key_id(&client.key) != client_id);
            inner
                .readers
                .retain(|_, reader| reader.client_id != client_id);
        }
        self.update_collection();

        let saved = self.save();

        self.publish();
        saved
    }

    async fn serve_metrics(self: Arc<Self>, mut channel: Channel) -> io::Result<()> {
        let (sender, mut metrics) = mpsc::channel(PENDING_METRICS);
        let Some(connection) = self.add_reader(&channel.remote_key, sender) else {
            return refuse(&mut channel, Refusal::Unauthorized).await;
        };
        let Channel {
            mut reader,
            mut writer,
            ..
        } = channel;

        writer.send(&HostMessage::Welcome(self.identity())).await?;
        self.publish();

        let receiving = async {
            loop {
                if let ClientMessage::Watch(watch) = reader.receive().await? {
                    self.set_watch(connection.id, watch);
                }
            }
        };
        let sending = async {
            loop {
                let message = match timeout(ALIVE_INTERVAL, metrics.recv()).await {
                    Ok(Some(metrics)) => HostMessage::Metrics(metrics),
                    // Accès retiré ou partage arrêté
                    Ok(None) => return Ok(()),
                    Err(_) => HostMessage::Alive,
                };

                writer.send(&message).await?;
            }
        };

        tokio::select! {
            result = receiving => result,
            result = sending => result,
        }
    }

    /// `None` si ce Metrx n'est pas autorisé
    fn add_reader(
        self: &Arc<Self>,
        key: &[u8],
        sender: mpsc::Sender<Box<RawValue>>,
    ) -> Option<Connection> {
        let mut inner = self.lock();

        if inner.host.is_none() || !inner.config.clients.iter().any(|client| client.key == key) {
            return None;
        }

        let client_id = key_id(key);
        let id = inner.next_reader;

        inner.next_reader += 1;
        // Une reconnexion remplace l'ancienne, que le réseau n'a pas forcément fermée
        inner
            .readers
            .retain(|_, reader| reader.client_id != client_id);
        inner.readers.insert(
            id,
            Reader {
                client_id,
                watch: None,
                complete: false,
                sender,
            },
        );
        Some(Connection {
            remote: self.clone(),
            id,
        })
    }

    fn set_watch(&self, reader_id: u64, watch: Watch) {
        if let Some(reader) = self.lock().readers.get_mut(&reader_id) {
            reader.watch = Some(watch);
        }
        self.update_collection();
    }

    /// Une seule collecte pour tous les Metrx connectés : toutes leurs sources, au rythme du plus
    /// rapide, et un envoi complet quand il en manque un à l'un d'eux
    fn update_collection(&self) {
        let mut inner = self.lock();
        let mut wanted: Option<Collection> = None;

        for reader in inner.readers.values() {
            let Some(watch) = &reader.watch else {
                continue;
            };

            if reader.complete && watch.sources.is_empty() {
                continue;
            }

            let wanted = wanted.get_or_insert_with(|| Collection {
                watch: Watch {
                    sources: Vec::new(),
                    interval: u64::MAX,
                    detailed: false,
                },
                complete: false,
                unshared: inner.config.unshared.clone(),
            });

            wanted.complete |= !reader.complete;
            wanted.watch.interval = wanted
                .watch
                .interval
                .min(watch.interval.clamp(MIN_INTERVAL, MAX_INTERVAL));
            wanted.watch.detailed |= watch.detailed;
            wanted.watch.sources.extend(watch.sources.iter().cloned());
        }
        if let Some(wanted) = &mut wanted {
            wanted.watch.sources.sort();
            wanted.watch.sources.dedup();
        }

        if wanted != inner.collected {
            inner.revision += 1;
            self.sink.collect(inner.revision, wanted.as_ref());
            inner.collected = wanted;
        }
    }

    /// Le sidecar a redémarré : il ne sait plus ce qu'on lui demandait
    pub fn resume_collection(&self) {
        let inner = self.lock();

        if inner.collected.is_some() {
            self.sink.collect(inner.revision, inner.collected.as_ref());
        }
    }

    pub fn broadcast(&self, revision: u64, metrics: &RawValue) {
        let complete = {
            let mut inner = self.lock();
            let complete = inner.collected.as_ref().is_some_and(|it| it.complete);

            if revision != inner.revision {
                return;
            }
            for reader in inner.readers.values_mut() {
                let Some(watch) = &reader.watch else {
                    continue;
                };

                if !reader.complete || !watch.sources.is_empty() {
                    let sent = reader.sender.try_send(metrics.to_owned()).is_ok();

                    reader.complete |= complete && sent;
                }
            }
            complete
        };

        if complete {
            self.update_collection();
        }
    }
}

struct Connection {
    remote: Arc<Remote>,
    id: u64,
}

impl Drop for Connection {
    fn drop(&mut self) {
        self.remote.lock().readers.remove(&self.id);
        self.remote.update_collection();
        self.remote.publish();
    }
}

async fn listen() -> io::Result<TcpListener> {
    let mut last_error = None;

    for port in PORT..PORT + PORT_ATTEMPTS {
        match TcpListener::bind((Ipv4Addr::UNSPECIFIED, port)).await {
            Ok(listener) => return Ok(listener),
            Err(error) => last_error = Some(error),
        }
    }
    Err(last_error.unwrap_or_else(unexpected))
}

/// Le partage s'arrête au réseau local, même si la machine est exposée sur Internet
fn is_local(peer: SocketAddr) -> bool {
    match peer.ip() {
        IpAddr::V4(ip) => ip.is_private() || ip.is_link_local() || ip.is_loopback(),
        IpAddr::V6(_) => false,
    }
}

async fn receive(reader: &mut channel::Reader) -> io::Result<ClientMessage> {
    timeout(REPLY_TIMEOUT, reader.receive()).await?
}

async fn refuse(channel: &mut Channel, refusal: Refusal) -> io::Result<()> {
    channel.writer.send(&HostMessage::Refused(refusal)).await
}

fn unexpected() -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, "message inattendu")
}
