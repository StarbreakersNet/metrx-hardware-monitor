//! État du partage, commun à l'hôte (`host.rs`), aux machines lues (`link.rs`) et à la découverte.
//!
//! Ne dépend pas de Tauri : ce qui sort passe par `Sink` (voir `mod.rs`). Le verrou de `Inner` n'est
//! jamais gardé pendant une attente réseau.

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use mdns_sd::ServiceDaemon;
use serde::Serialize;
use serde_json::value::RawValue;
use tokio::sync::{Semaphore, broadcast, mpsc};
use tokio::task::AbortHandle;

use super::config::{Config, key_id};
use super::discovery::{self, Event, Found};
use super::host::{Collection, Host, Pairing, Reader};
use super::link::{Link, Status};
use super::protocol::Identity;

const MAX_CONNECTIONS: usize = 32;
const GOODBYE_TIMEOUT: Duration = Duration::from_millis(300);

pub trait Sink: Send + Sync + 'static {
    fn state(&self, state: &State);
    fn metrics(&self, machine_id: &str, metrics: &RawValue);
    /// Mesures à lire sur cette machine pour les Metrx connectés, `None` quand il n'y en a plus
    fn collect(&self, revision: u64, collection: Option<&Collection>);
}

/// Codes traduits par l'interface (`remote.errors.*`)
#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Error {
    WrongCode,
    NoCode,
    Unreachable,
    Incompatible,
    #[serde(rename = "self")]
    OwnAddress,
    Port,
    Discovery,
    Storage,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    pub sharing: SharingState,
    pub pairing: Option<PairingState>,
    pub clients: Vec<ClientState>,
    pub machines: Vec<MachineState>,
    pub discovered: Vec<MachineAddress>,
}

#[derive(Clone, Debug, Serialize)]
pub struct SharingState {
    pub enabled: bool,
    pub name: String,
    pub port: Option<u16>,
    pub addresses: Vec<String>,
    pub error: Option<Error>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PairingState {
    pub code: String,
    /// Millisecondes depuis 1970, comme `Date.now()`
    pub expires_at: u64,
}

#[derive(Clone, Debug, Serialize)]
pub struct ClientState {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub connected: bool,
}

#[derive(Clone, Debug, Serialize)]
pub struct MachineAddress {
    pub id: String,
    pub name: String,
    pub platform: String,
    pub address: String,
}

#[derive(Clone, Debug, Serialize)]
pub struct MachineState {
    #[serde(flatten)]
    pub machine: MachineAddress,
    pub status: Status,
}

pub struct Remote {
    pub(super) sink: Box<dyn Sink>,
    pub(super) connections: Arc<Semaphore>,
    /// Id de chaque Metrx que la recherche vient de (re)trouver
    pub(super) found_events: broadcast::Sender<String>,
    path: PathBuf,
    /// Un seul enregistrement à la fois : ils passent par le même fichier temporaire
    saving: Mutex<()>,
    platform: String,
    inner: Mutex<Inner>,
}

pub(super) struct Inner {
    pub config: Config,
    pub host: Option<Host>,
    pub host_error: Option<Error>,
    pub pairing: Option<Pairing>,
    pub readers: HashMap<u64, Reader>,
    pub next_reader: u64,
    pub collected: Option<Collection>,
    /// Change avec `collected` : les mesures d'une demande précédente ne partent plus
    pub revision: u64,
    pub links: HashMap<String, Link>,
    pub found: Vec<Found>,
    pub daemon: Option<ServiceDaemon>,
    browsers: usize,
    search: Option<Search>,
    /// Recherche demandée par la fenêtre « Ajouter un Metrx »
    discovery: Option<Browse>,
}

impl Remote {
    pub fn new(
        path: PathBuf,
        platform: &str,
        sink: Box<dyn Sink>,
    ) -> Result<Arc<Self>, Box<dyn std::error::Error>> {
        let config = Config::load(&path)?;

        Ok(Arc::new(Self {
            sink,
            connections: Arc::new(Semaphore::new(MAX_CONNECTIONS)),
            found_events: broadcast::channel(16).0,
            path,
            saving: Mutex::new(()),
            platform: platform.to_string(),
            inner: Mutex::new(Inner {
                config,
                host: None,
                host_error: None,
                pairing: None,
                readers: HashMap::new(),
                next_reader: 0,
                collected: None,
                revision: 0,
                links: HashMap::new(),
                found: Vec::new(),
                daemon: None,
                browsers: 0,
                search: None,
                discovery: None,
            }),
        }))
    }

    /// Reprend le partage et les machines enregistrés
    pub async fn start(self: &Arc<Self>) {
        if self.lock().config.sharing {
            self.start_host().await;
        }

        let ids: Vec<String> = self
            .lock()
            .config
            .machines
            .iter()
            .map(|machine| key_id(&machine.key))
            .collect();

        for id in ids {
            self.start_link(&id);
        }
        self.publish();
    }

    /// Prévient le réseau que ce Metrx s'en va
    pub fn shutdown(&self) {
        let daemon = self.lock().daemon.take();

        if let Some(receiver) = daemon.and_then(|daemon| daemon.shutdown().ok()) {
            let _ = receiver.recv_timeout(GOODBYE_TIMEOUT);
        }
    }

    pub(super) fn lock(&self) -> MutexGuard<'_, Inner> {
        self.inner.lock().unwrap()
    }

    pub(super) fn identity(&self) -> Identity {
        Identity {
            name: self.lock().config.name.clone(),
            platform: self.platform.clone(),
        }
    }

    pub(super) fn private_key(&self) -> Vec<u8> {
        self.lock().config.private_key.clone()
    }

    pub(super) fn save(&self) -> Result<(), Error> {
        let _saving = self.saving.lock().unwrap();
        let config = self.lock().config.clone();

        config.save(&self.path).map_err(|error| {
            eprintln!("[remote] {} non enregistré : {error}", self.path.display());
            Error::Storage
        })
    }

    pub(super) fn publish(&self) {
        self.sink.state(&self.state());
    }

    pub fn state(&self) -> State {
        let inner = self.lock();
        let config = &inner.config;
        let port = inner.host.as_ref().map(|host| host.port);

        State {
            sharing: SharingState {
                enabled: config.sharing,
                name: config.name.clone(),
                port,
                addresses: port.and_then(|_| local_address()).into_iter().collect(),
                error: inner.host_error,
            },
            pairing: inner.pairing.as_ref().map(|pairing| PairingState {
                code: pairing.code.clone(),
                expires_at: pairing.expires_at,
            }),
            clients: config
                .clients
                .iter()
                .map(|client| {
                    let id = key_id(&client.key);

                    ClientState {
                        connected: inner.readers.values().any(|reader| reader.client_id == id),
                        id,
                        name: client.name.clone(),
                        platform: client.platform.clone(),
                    }
                })
                .collect(),
            machines: config
                .machines
                .iter()
                .map(|machine| {
                    let id = key_id(&machine.key);

                    MachineState {
                        status: inner
                            .links
                            .get(&id)
                            .map_or(Status::Connecting, |link| link.status),
                        machine: MachineAddress {
                            id,
                            name: machine.name.clone(),
                            platform: machine.platform.clone(),
                            address: machine.address.clone(),
                        },
                    }
                })
                .collect(),
            discovered: inner
                .found
                .iter()
                .map(|found| MachineAddress {
                    id: found.id.clone(),
                    name: found.identity.name.clone(),
                    platform: found.identity.platform.clone(),
                    address: found.addresses[0].to_string(),
                })
                .collect(),
        }
    }

    /// Le service mDNS ouvre un port : il n'est lancé qu'au premier besoin (partage, ou recherche
    /// ailleurs que sous Windows)
    pub(super) fn daemon(&self) -> Result<ServiceDaemon, Error> {
        let mut inner = self.lock();

        if let Some(daemon) = &inner.daemon {
            return Ok(daemon.clone());
        }

        let daemon = ServiceDaemon::new().map_err(|error| {
            eprintln!("[remote] Découverte impossible : {error}");
            Error::Discovery
        })?;

        inner.daemon = Some(daemon.clone());
        Ok(daemon)
    }

    /// Referme le port de mDNS dès que ni le partage ni une recherche ne s'en servent
    pub(super) fn release_daemon(&self) {
        let daemon = {
            let mut inner = self.lock();
            let is_searching =
                inner.browsers > 0 && !matches!(inner.search, Some(Search::Questions(_)));

            if inner.host.is_some() || is_searching {
                return;
            }
            inner.daemon.take()
        };

        if let Some(daemon) = daemon {
            let _ = daemon.shutdown();
        }
    }

    pub fn discover(self: &Arc<Self>, active: bool) -> Result<(), Error> {
        let browse = active.then(|| self.browse()).transpose()?;
        // L'ancienne recherche se termine hors du verrou : elle le reprend pour se retirer
        let previous = std::mem::replace(&mut self.lock().discovery, browse);

        drop(previous);
        self.publish();
        Ok(())
    }

    /// Cherche les autres Metrx tant que la valeur renvoyée existe. Une seule recherche est
    /// partagée entre tous ceux qui en ont besoin.
    pub(super) fn browse(self: &Arc<Self>) -> Result<Browse, Error> {
        let is_first = {
            let mut inner = self.lock();

            inner.browsers += 1;
            inner.browsers == 1
        };
        let browse = Browse(self.clone());

        if is_first {
            let search = self.start_search()?;

            self.lock().search = Some(search);
        }
        Ok(browse)
    }

    fn start_search(self: &Arc<Self>) -> Result<Search, Error> {
        let (sender, mut events) = mpsc::channel(16);
        let search = if cfg!(windows) {
            Search::Questions(tokio::spawn(discovery::ask(sender)).abort_handle())
        } else {
            let daemon = self.daemon()?;
            let browsing = discovery::browse(daemon.clone(), sender);

            tokio::spawn(async move {
                if let Err(error) = browsing.await {
                    eprintln!("[remote] Recherche impossible : {error}");
                }
            });
            Search::Announcements(daemon)
        };
        let remote = Arc::downgrade(self);

        tokio::spawn(async move {
            while let Some(event) = events.recv().await {
                let Some(remote) = remote.upgrade() else {
                    break;
                };

                remote.on_discovery(event);
            }
        });
        Ok(search)
    }

    fn on_discovery(&self, event: Event) {
        match event {
            Event::Found(found) => {
                let id = found.id.clone();
                let changed = {
                    let mut inner = self.lock();

                    if inner.browsers == 0 || id == key_id(&inner.config.public_key) {
                        return;
                    }

                    match inner.found.iter_mut().find(|known| known.id == id) {
                        Some(known) if *known == found => false,
                        Some(known) => {
                            *known = found;
                            true
                        }
                        None => {
                            inner.found.push(found);
                            true
                        }
                    }
                };

                let _ = self.found_events.send(id);
                if changed {
                    self.publish();
                }
            }
            Event::Gone(id) => {
                self.lock().found.retain(|found| found.id != id);
                self.publish();
            }
        }
    }
}

/// Voir `discovery.rs`
enum Search {
    Announcements(ServiceDaemon),
    Questions(AbortHandle),
}

pub(super) struct Browse(Arc<Remote>);

impl Drop for Browse {
    fn drop(&mut self) {
        let search = {
            let mut inner = self.0.lock();

            inner.browsers -= 1;
            if inner.browsers > 0 {
                return;
            }
            inner.found.clear();
            inner.search.take()
        };

        match search {
            Some(Search::Announcements(daemon)) => discovery::stop_browse(&daemon),
            Some(Search::Questions(task)) => task.abort(),
            None => {}
        }
        self.0.release_daemon();
    }
}

pub(super) fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |elapsed| elapsed.as_millis() as u64)
}

/// Adresse de cette machine sur le réseau local, celle de sa connexion principale. Associer un
/// socket UDP à une adresse publique n'envoie rien : le système choisit seulement l'interface.
fn local_address() -> Option<String> {
    let socket = std::net::UdpSocket::bind("0.0.0.0:0").ok()?;

    socket.connect("1.1.1.1:9").ok()?;

    match socket.local_addr().ok()?.ip() {
        std::net::IpAddr::V4(ip) if ip.is_private() => Some(ip.to_string()),
        _ => None,
    }
}
