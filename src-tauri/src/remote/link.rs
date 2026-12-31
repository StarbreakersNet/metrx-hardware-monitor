//! Côté qui lit : garde une connexion ouverte avec chaque machine ajoutée.

use std::io;
use std::net::{Ipv4Addr, SocketAddr};
use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use tokio::net::TcpStream;
use tokio::sync::{broadcast, watch};
use tokio::task::AbortHandle;
use tokio::time::{sleep, timeout};

use super::channel::{self, Channel};
use super::config::{Machine, key_id};
use super::core::{Error, Remote};
use super::host::PORT;
use super::pairing::{Exchange, Side};
use super::protocol::{ClientMessage, HostMessage, Identity, Intent, PROTOCOL, Refusal, Watch};

const CONNECT_TIMEOUT: Duration = Duration::from_secs(3);
const REPLY_TIMEOUT: Duration = Duration::from_secs(10);
/// Trois messages « toujours là » manqués (voir `host.rs`)
const SILENCE_TIMEOUT: Duration = Duration::from_secs(15);

const RETRY_DELAYS: [u64; 4] = [2, 5, 15, 30];
/// Après un refus, rien ne changera sans l'utilisateur
const REFUSED_DELAY: Duration = Duration::from_secs(60);
const MIN_RETRY_DELAY: Duration = Duration::from_secs(1);

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Status {
    Connecting,
    Online,
    Offline,
    Refused,
    Incompatible,
}

pub(super) struct Link {
    pub status: Status,
    watch: watch::Sender<Watch>,
    task: AbortHandle,
}

enum Failure {
    Network,
    Refused(Refusal),
}

impl From<io::Error> for Failure {
    fn from(_: io::Error) -> Self {
        Self::Network
    }
}

impl Remote {
    /// Ajoute la machine à cette adresse, si le code est celui qu'elle affiche. Renvoie son id.
    pub async fn pair(self: &Arc<Self>, address: &str, code: &str) -> Result<String, Error> {
        let (stream, address) = connect(&self.resolve(address).await)
            .await
            .ok_or(Error::Unreachable)?;
        let (key, identity) = self
            .exchange_code(stream, code)
            .await
            .map_err(|failure| match failure {
                Failure::Network => Error::Unreachable,
                Failure::Refused(Refusal::WrongCode) => Error::WrongCode,
                Failure::Refused(Refusal::Incompatible) => Error::Incompatible,
                Failure::Refused(Refusal::NoCode | Refusal::Unauthorized) => Error::NoCode,
            })?
            .ok_or(Error::OwnAddress)?;
        let id = key_id(&key);

        {
            let mut inner = self.lock();
            let machines = &mut inner.config.machines;
            let machine = Machine {
                key,
                name: identity.name,
                platform: identity.platform,
                address: address.to_string(),
            };

            match machines.iter_mut().find(|known| known.key == machine.key) {
                Some(known) => *known = machine,
                None => machines.push(machine),
            }
        }

        let saved = self.save();

        self.start_link(&id);
        self.publish();
        saved.map(|()| id)
    }

    /// `None` : l'adresse est celle de ce Metrx
    async fn exchange_code(
        &self,
        stream: TcpStream,
        code: &str,
    ) -> Result<Option<(Vec<u8>, Identity)>, Failure> {
        let mut channel = Channel::connect(stream, &self.private_key()).await?;

        if channel.remote_key == self.lock().config.public_key {
            return Ok(None);
        }

        self.say_hello(&mut channel, Intent::Pair).await?;

        let exchange = Exchange::start(Side::Client, code, &channel.handshake_hash);

        channel
            .writer
            .send(&ClientMessage::Exchange(exchange.message.clone()))
            .await?;

        let HostMessage::Exchange(message) = receive(&mut channel.reader).await? else {
            return Err(Failure::Network);
        };
        let proof = exchange.finish(&message).ok_or(Failure::Network)?;

        channel
            .writer
            .send(&ClientMessage::Proof(proof.own()))
            .await?;

        match receive(&mut channel.reader).await? {
            HostMessage::Proof(host_proof) if proof.accepts(&host_proof) => {}
            // L'autre côté accepte le code sans le connaître : ce n'est pas la bonne machine
            _ => return Err(Failure::Refused(Refusal::WrongCode)),
        }

        let HostMessage::Welcome(identity) = receive(&mut channel.reader).await? else {
            return Err(Failure::Network);
        };

        Ok(Some((channel.remote_key, identity.sanitized())))
    }

    async fn say_hello(&self, channel: &mut Channel, intent: Intent) -> io::Result<()> {
        channel
            .writer
            .send(&ClientMessage::Hello {
                protocol: PROTOCOL,
                identity: self.identity(),
                intent,
            })
            .await
    }

    /// Adresses à essayer pour ce que l'utilisateur a choisi ou tapé
    async fn resolve(&self, address: &str) -> Vec<SocketAddr> {
        let found = self
            .lock()
            .found
            .iter()
            .find(|found| found.addresses[0].to_string() == address)
            .map(|found| found.addresses.clone());

        if let Some(addresses) = found {
            return addresses;
        }
        if let Ok(address) = address.parse::<SocketAddr>() {
            return vec![address];
        }
        if let Ok(ip) = address.parse::<Ipv4Addr>() {
            return (PORT..PORT + 3).map(|port| (ip, port).into()).collect();
        }

        let target = if address.contains(':') {
            address.to_string()
        } else {
            format!("{address}:{PORT}")
        };

        tokio::net::lookup_host(target)
            .await
            .map(|addresses| addresses.filter(SocketAddr::is_ipv4).collect())
            .unwrap_or_default()
    }

    pub fn forget(&self, id: &str) -> Result<(), Error> {
        let link = {
            let mut inner = self.lock();

            inner
                .config
                .machines
                .retain(|machine| key_id(&machine.key) != id);
            inner.links.remove(id)
        };

        if let Some(link) = link {
            link.task.abort();
        }

        let saved = self.save();

        self.publish();
        saved
    }

    pub fn watch(&self, id: &str, watch: Watch) {
        if let Some(link) = self.lock().links.get(id) {
            link.watch.send_if_modified(|current| {
                let changed = *current != watch;

                *current = watch;
                changed
            });
        }
    }

    pub(super) fn start_link(self: &Arc<Self>, id: &str) {
        let previous = self.lock().links.remove(id);
        // Une machine ajoutée à nouveau garde ce que l'interface lui demandait
        let watch = previous.map_or_else(Watch::default, |link| {
            link.task.abort();
            link.watch.borrow().clone()
        });
        let (sender, receiver) = watch::channel(watch);
        let remote = self.clone();
        let machine_id = id.to_string();
        let mut inner = self.lock();
        let task =
            tokio::spawn(async move { remote.follow(&machine_id, receiver).await }).abort_handle();

        inner.links.insert(
            id.to_string(),
            Link {
                status: Status::Connecting,
                watch: sender,
                task,
            },
        );
    }

    async fn follow(self: Arc<Self>, id: &str, mut watch: watch::Receiver<Watch>) {
        let mut attempts = 0;
        let mut browse = None;

        loop {
            let failure = match self.open_link(id).await {
                Ok(channel) => {
                    attempts = 0;
                    browse = None;
                    self.set_status(id, Status::Online);
                    self.read_metrics(id, channel, &mut watch).await
                }
                Err(failure) => failure,
            };
            let delay = match failure {
                Failure::Network => {
                    self.set_status(id, Status::Offline);
                    Duration::from_secs(RETRY_DELAYS[attempts])
                }
                Failure::Refused(Refusal::Incompatible) => {
                    self.set_status(id, Status::Incompatible);
                    REFUSED_DELAY
                }
                Failure::Refused(_) => {
                    self.set_status(id, Status::Refused);
                    REFUSED_DELAY
                }
            };

            attempts = (attempts + 1).min(RETRY_DELAYS.len() - 1);
            // La machine a pu changer d'adresse, et la recherche dit dès qu'elle revient
            let mut found = self.found_events.subscribe();

            if browse.is_none() {
                browse = self.browse().ok();
            }
            sleep(MIN_RETRY_DELAY).await;
            tokio::select! {
                () = sleep(delay) => {}
                () = wait_for(&mut found, id) => {}
            }
        }
    }

    async fn open_link(&self, id: &str) -> Result<Channel, Failure> {
        let (key, addresses) = {
            let inner = self.lock();
            let machine = inner
                .config
                .machines
                .iter()
                .find(|machine| key_id(&machine.key) == id)
                .ok_or(Failure::Network)?;
            let mut addresses: Vec<SocketAddr> = machine.address.parse().into_iter().collect();

            if let Some(found) = inner.found.iter().find(|found| found.id == id) {
                addresses.extend(&found.addresses);
                addresses.dedup();
            }
            (machine.key.clone(), addresses)
        };

        for address in addresses {
            let Some((stream, _)) = connect(&[address]).await else {
                continue;
            };
            let Ok(mut channel) = Channel::connect(stream, &self.private_key()).await else {
                continue;
            };

            // Une autre machine a pu prendre cette adresse
            if channel.remote_key != key {
                continue;
            }

            self.say_hello(&mut channel, Intent::Read).await?;

            let HostMessage::Welcome(identity) = receive(&mut channel.reader).await? else {
                return Err(Failure::Network);
            };

            self.update_machine(&key, identity.sanitized(), address);
            return Ok(channel);
        }

        Err(Failure::Network)
    }

    /// La machine a pu être renommée ou changer d'adresse depuis la dernière fois
    fn update_machine(&self, key: &[u8], identity: Identity, address: SocketAddr) {
        let changed = {
            let mut inner = self.lock();
            let Some(machine) = inner.config.machines.iter_mut().find(|it| it.key == key) else {
                return;
            };
            let updated = Machine {
                key: key.to_vec(),
                name: identity.name,
                platform: identity.platform,
                address: address.to_string(),
            };
            let changed = (&machine.name, &machine.platform, &machine.address)
                != (&updated.name, &updated.platform, &updated.address);

            *machine = updated;
            changed
        };

        if changed {
            let _ = self.save();
        }
    }

    async fn read_metrics(
        &self,
        id: &str,
        channel: Channel,
        watch: &mut watch::Receiver<Watch>,
    ) -> Failure {
        let Channel {
            mut reader,
            mut writer,
            ..
        } = channel;
        let receiving = async {
            loop {
                match timeout(SILENCE_TIMEOUT, reader.receive()).await {
                    Ok(Ok(HostMessage::Metrics(metrics))) => self.sink.metrics(id, &metrics),
                    Ok(Ok(HostMessage::Refused(refusal))) => return Failure::Refused(refusal),
                    Ok(Ok(_)) => {}
                    Ok(Err(_)) | Err(_) => return Failure::Network,
                }
            }
        };
        let sending = async {
            loop {
                let current = watch.borrow_and_update().clone();

                if writer.send(&ClientMessage::Watch(current)).await.is_err()
                    || watch.changed().await.is_err()
                {
                    return Failure::Network;
                }
            }
        };

        tokio::select! {
            failure = receiving => failure,
            failure = sending => failure,
        }
    }

    fn set_status(&self, id: &str, status: Status) {
        let changed = self
            .lock()
            .links
            .get_mut(id)
            .is_some_and(|link| std::mem::replace(&mut link.status, status) != status);

        if changed {
            self.publish();
        }
    }
}

async fn wait_for(events: &mut broadcast::Receiver<String>, id: &str) {
    loop {
        match events.recv().await {
            Ok(found) if found == id => return,
            Ok(_) | Err(broadcast::error::RecvError::Lagged(_)) => {}
            Err(broadcast::error::RecvError::Closed) => std::future::pending().await,
        }
    }
}

async fn connect(addresses: &[SocketAddr]) -> Option<(TcpStream, SocketAddr)> {
    for address in addresses {
        if let Ok(Ok(stream)) = timeout(CONNECT_TIMEOUT, TcpStream::connect(address)).await {
            return Some((stream, *address));
        }
    }
    None
}

async fn receive(reader: &mut channel::Reader) -> Result<HostMessage, Failure> {
    match timeout(REPLY_TIMEOUT, reader.receive()).await {
        Ok(Ok(HostMessage::Refused(refusal))) => Err(Failure::Refused(refusal)),
        Ok(Ok(message)) => Ok(message),
        Ok(Err(_)) | Err(_) => Err(Failure::Network),
    }
}
