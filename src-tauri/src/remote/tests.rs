//! Deux Metrx complets, reliés par la boucle locale (sans mDNS : l'adresse est donnée).

use std::path::PathBuf;
use std::sync::Arc;
use std::sync::Mutex;
use std::time::Duration;

use serde_json::value::RawValue;

use super::core::{Error, Remote, Sink, State};
use super::host::Collection;
use super::link::Status;
use super::protocol::Watch;

#[derive(Clone, Default)]
struct Recorder(Arc<Mutex<Records>>);

#[derive(Default)]
struct Records {
    metrics: Vec<(String, String)>,
    collected: Vec<(u64, Option<Collection>)>,
}

impl Sink for Recorder {
    fn state(&self, _: &State) {}

    fn metrics(&self, machine_id: &str, metrics: &RawValue) {
        let metrics = (machine_id.to_string(), metrics.get().to_string());

        self.0.lock().unwrap().metrics.push(metrics);
    }

    fn collect(&self, revision: u64, collection: Option<&Collection>) {
        self.0
            .lock()
            .unwrap()
            .collected
            .push((revision, collection.cloned()));
    }
}

struct Metrx {
    remote: Arc<Remote>,
    recorder: Recorder,
    path: PathBuf,
}

impl Metrx {
    fn new(name: &str) -> Self {
        let mut random = [0; 8];

        getrandom::fill(&mut random).unwrap();

        let directory = std::env::temp_dir().join(format!("metrx-{}", hex::encode(random)));
        let path = directory.join("remote.json");
        let recorder = Recorder::default();
        let remote = Remote::new(path.clone(), "linux", Box::new(recorder.clone())).unwrap();

        remote.lock().config.name = name.to_string();
        Self {
            remote,
            recorder,
            path,
        }
    }

    async fn share(&self) -> String {
        let name = self.remote.identity().name;

        self.remote.set_sharing(true, &name).await.unwrap();
        format!("127.0.0.1:{}", self.remote.state().sharing.port.unwrap())
    }

    fn code(&self) -> String {
        self.remote.open_pairing().unwrap();
        self.remote.state().pairing.unwrap().code
    }

    /// Dernière demande faite au sidecar
    fn collected(&self) -> Option<Collection> {
        let records = self.recorder.0.lock().unwrap();

        records.collected.last().and_then(|(_, it)| it.clone())
    }

    /// Réponse du sidecar à la dernière demande
    fn answer(&self, metrics: &str) {
        let revision = self.recorder.0.lock().unwrap().collected.last().unwrap().0;

        self.remote.broadcast(revision, &raw(metrics));
    }

    fn received(&self) -> Vec<String> {
        let records = self.recorder.0.lock().unwrap();

        records.metrics.iter().map(|(_, it)| it.clone()).collect()
    }

    fn status(&self) -> Status {
        self.remote.state().machines[0].status
    }
}

impl Drop for Metrx {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(self.path.parent().unwrap());
    }
}

async fn eventually(what: &str, check: impl Fn() -> bool) {
    for _ in 0..200 {
        if check() {
            return;
        }
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
    panic!("jamais arrivé : {what}");
}

fn other_code(code: &str) -> String {
    format!("{:06}", (code.parse::<u32>().unwrap() + 1) % 1_000_000)
}

fn watch(sources: &[&str], interval: u64) -> Watch {
    Watch {
        sources: sources.iter().map(ToString::to_string).collect(),
        interval,
        detailed: false,
    }
}

fn collection(watch: Watch, complete: bool, unshared: &[&str]) -> Option<Collection> {
    Some(Collection {
        watch,
        complete,
        unshared: unshared.iter().map(ToString::to_string).collect(),
    })
}

fn raw(metrics: &str) -> Box<RawValue> {
    RawValue::from_string(metrics.to_string()).unwrap()
}

#[tokio::test]
async fn paired_metrx_reads_the_metrics_it_asked_for() {
    let (host, client) = (Metrx::new("Salon"), Metrx::new("Bureau"));
    let address = host.share().await;
    let id = client.remote.pair(&address, &host.code()).await.unwrap();

    client.remote.watch(&id, watch(&["mem", "gpu"], 1000));
    eventually("en ligne", || client.status() == Status::Online).await;
    eventually("envoi complet demandé", || {
        host.collected() == collection(watch(&["gpu", "mem"], 1000), true, &[])
    })
    .await;

    // Plus long qu'une trame Noise
    let metrics = format!(r#"{{"mem":{{"total":1}},"pad":"{}"}}"#, "x".repeat(100_000));

    host.answer(&metrics);
    assert_eq!(
        host.collected(),
        collection(watch(&["gpu", "mem"], 1000), false, &[])
    );
    host.answer(&metrics);
    eventually("mesures reçues", || {
        client.recorder.0.lock().unwrap().metrics.len() == 2
    })
    .await;
    assert_eq!(
        client.recorder.0.lock().unwrap().metrics[1],
        (id.clone(), metrics)
    );

    let state = client.remote.state();

    assert_eq!(state.machines[0].machine.name, "Salon");
    assert_eq!(state.machines[0].machine.address, address);
    assert!(host.remote.state().clients[0].connected);
    // Le code n'a servi qu'une fois
    assert!(host.remote.state().pairing.is_none());

    // Les clés et les machines sont gardées pour le prochain lancement
    let saved = super::config::Config::load(&client.path).unwrap();

    assert_eq!(saved.machines[0].name, "Salon");
}

#[tokio::test]
async fn code_is_required_and_disappears_after_a_few_errors() {
    let (host, client) = (Metrx::new("Salon"), Metrx::new("Bureau"));
    let address = host.share().await;

    assert_eq!(
        client.remote.pair(&address, "123456").await,
        Err(Error::NoCode)
    );

    let code = host.code();

    for _ in 0..5 {
        assert_eq!(
            client.remote.pair(&address, &other_code(&code)).await,
            Err(Error::WrongCode)
        );
    }
    assert_eq!(
        client.remote.pair(&address, &code).await,
        Err(Error::NoCode)
    );
    assert!(host.remote.state().clients.is_empty());
    assert!(client.remote.state().machines.is_empty());
}

#[tokio::test]
async fn revoked_metrx_is_disconnected_and_refused() {
    let (host, client) = (Metrx::new("Salon"), Metrx::new("Bureau"));
    let address = host.share().await;
    let id = client.remote.pair(&address, &host.code()).await.unwrap();

    client.remote.watch(&id, watch(&["mem"], 1000));
    eventually("collecte demandée", || host.collected().is_some()).await;

    let client_id = host.remote.state().clients[0].id.clone();

    host.remote.revoke(&client_id).unwrap();
    assert_eq!(host.collected(), None);
    eventually("accès refusé", || client.status() == Status::Refused).await;
}

#[tokio::test]
async fn everything_shared_is_sent_once_and_again_when_the_choice_changes() {
    let (host, client) = (Metrx::new("Salon"), Metrx::new("Bureau"));
    let address = host.share().await;
    let id = client.remote.pair(&address, &host.code()).await.unwrap();

    // Il ne lit aucune sonde, mais reçoit quand même ce qui est partagé
    client.remote.watch(&id, watch(&[], 1000));
    eventually("envoi complet demandé", || {
        host.collected() == collection(watch(&[], 1000), true, &[])
    })
    .await;
    host.answer("1");
    assert_eq!(host.collected(), None);

    client.remote.watch(&id, watch(&["mem"], 1000));
    eventually("mesures demandées", || {
        host.collected() == collection(watch(&["mem"], 1000), false, &[])
    })
    .await;

    let before = host.recorder.0.lock().unwrap().collected.last().unwrap().0;

    host.remote.set_unshared(vec!["usage#ram".into()]).unwrap();
    assert_eq!(
        host.collected(),
        collection(watch(&["mem"], 1000), true, &["usage#ram"])
    );
    // Lue avant le changement : elle ne doit plus partir
    host.remote.broadcast(before, &raw("2"));
    host.answer("3");
    eventually("mesures reçues", || client.received().len() == 2).await;
    assert_eq!(client.received(), ["1", "3"]);

    let saved = super::config::Config::load(&host.path).unwrap();

    assert_eq!(saved.unshared, ["usage#ram"]);
}

#[tokio::test]
async fn machine_goes_offline_then_comes_back() {
    let (host, client) = (Metrx::new("Salon"), Metrx::new("Bureau"));
    let address = host.share().await;

    client.remote.pair(&address, &host.code()).await.unwrap();
    eventually("en ligne", || client.status() == Status::Online).await;

    host.remote.set_sharing(false, "").await.unwrap();
    eventually("hors ligne", || client.status() == Status::Offline).await;

    host.remote.set_sharing(true, "Salon 2").await.unwrap();
    eventually("de retour", || client.status() == Status::Online).await;
    assert_eq!(client.remote.state().machines[0].machine.name, "Salon 2");
}

#[tokio::test]
async fn own_address_is_refused() {
    let host = Metrx::new("Salon");
    let address = host.share().await;
    let code = host.code();

    assert_eq!(
        host.remote.pair(&address, &code).await,
        Err(Error::OwnAddress)
    );
}
