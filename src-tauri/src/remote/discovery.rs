//! Découverte des autres Metrx du réseau local (mDNS, comme Bonjour).

use std::collections::BTreeMap;
use std::net::SocketAddr;

use mdns_sd::{ResolvedService, ServiceDaemon, ServiceEvent, ServiceInfo};

use super::protocol::{Identity, clean_name};

const SERVICE: &str = "_metrx._tcp.local.";

#[derive(Clone, Debug, PartialEq)]
pub struct Found {
    pub id: String,
    pub identity: Identity,
    pub addresses: Vec<SocketAddr>,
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

pub type Events = mdns_sd::Receiver<ServiceEvent>;

pub fn browse(daemon: &ServiceDaemon) -> mdns_sd::Result<Events> {
    daemon.browse(SERVICE)
}

pub fn stop_browse(daemon: &ServiceDaemon) {
    let _ = daemon.stop_browse(SERVICE);
}

pub fn read(service: &ResolvedService) -> Option<Found> {
    let id = clean_name(service.get_property_val_str("id")?);
    let mut addresses: Vec<SocketAddr> = service
        .get_addresses_v4()
        .into_iter()
        .filter(|ip| ip.is_private() || ip.is_link_local())
        .map(|ip| SocketAddr::from((ip, service.get_port())))
        .collect();

    addresses.sort_by_key(|address| match address.ip() {
        // Souvent un réseau virtuel (Docker, WSL…) : essayé après les autres
        std::net::IpAddr::V4(ip) => (ip.octets()[0] == 172, ip.is_link_local(), ip.octets()),
        std::net::IpAddr::V6(_) => (true, true, [0; 4]),
    });

    if addresses.is_empty() {
        return None;
    }

    Some(Found {
        id,
        identity: Identity {
            name: clean_name(service.get_property_val_str("name").unwrap_or_default()),
            platform: clean_name(service.get_property_val_str("platform").unwrap_or_default()),
        },
        addresses,
    })
}

/// Id contenu dans le nom d'un service disparu
pub fn id_from_fullname(fullname: &str) -> &str {
    fullname.split('.').next().unwrap_or_default()
}
