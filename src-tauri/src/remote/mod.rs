//! Partage des sondes entre plusieurs Metrx du réseau local.
//!
//! - `host.rs` : cette machine partage ses mesures avec les Metrx autorisés ;
//! - `link.rs` : cette machine lit celles des autres ;
//! - `channel.rs`, `pairing.rs` et `protocol.rs` : ce qui passe sur le réseau ;
//! - `discovery.rs` et `config.rs` : trouver les autres Metrx, et s'en souvenir.
//!
//! Ce fichier relie le tout à Tauri : l'interface (`src/api/remote.js`) et le sidecar, qui lit les
//! sondes. Rien n'écoute et rien ne part sur le réseau tant que le partage est désactivé et
//! qu'aucune machine n'est ajoutée.

mod channel;
mod config;
mod core;
mod discovery;
mod host;
mod link;
mod pairing;
mod protocol;
#[cfg(test)]
mod tests;

use std::sync::Arc;

use serde::Serialize;
use serde_json::json;
use serde_json::value::RawValue;
use tauri::{AppHandle, Emitter, Manager, Runtime, State as TauriState};

use self::core::{Error, Remote, Sink, State};
use self::host::Collection;
use self::protocol::Watch;
use crate::sidecar;
use crate::window::MAIN_WINDOW;

const CONFIG_FILE: &str = "remote.json";
const STATE_EVENT: &str = "remote:state";
const DATA_EVENT: &str = "remote:data";

struct AppSink<R: Runtime>(AppHandle<R>);

#[derive(Clone, Serialize)]
struct MachineMetrics<'a> {
    id: &'a str,
    metrics: &'a RawValue,
}

impl<R: Runtime> Sink for AppSink<R> {
    fn state(&self, state: &State) {
        let _ = self.0.emit_to(MAIN_WINDOW, STATE_EVENT, state);
    }

    fn metrics(&self, machine_id: &str, metrics: &RawValue) {
        let _ = self.0.emit_to(
            MAIN_WINDOW,
            DATA_EVENT,
            MachineMetrics {
                id: machine_id,
                metrics,
            },
        );
    }

    fn collect(&self, revision: u64, collection: Option<&Collection>) {
        let request = json!({
            "method": "share",
            "params": { "revision": revision, "collection": collection },
        });

        // Sidecar arrêté : la demande repart quand il redémarre (`on_sidecar_ready`)
        if let Err(error) = sidecar::send(&self.0, &request.to_string()) {
            eprintln!("[remote] {error}");
        }
    }
}

pub struct RemoteState(Arc<Remote>);

pub fn init<R: Runtime>(app: &AppHandle<R>) -> Result<(), Box<dyn std::error::Error>> {
    let path = app.path().app_data_dir()?.join(CONFIG_FILE);
    let remote = Remote::new(path, std::env::consts::OS, Box::new(AppSink(app.clone())))?;

    app.manage(RemoteState(remote.clone()));
    tauri::async_runtime::spawn(async move { remote.start().await });
    Ok(())
}

pub fn shutdown<R: Runtime>(app: &AppHandle<R>) {
    if let Some(state) = app.try_state::<RemoteState>() {
        state.0.shutdown();
    }
}

pub fn on_sidecar_ready<R: Runtime>(app: &AppHandle<R>) {
    if let Some(state) = app.try_state::<RemoteState>() {
        state.0.resume_collection();
    }
}

/// Mesures lues par le sidecar pour les Metrx connectés
pub fn on_shared_metrics<R: Runtime>(app: &AppHandle<R>, revision: u64, metrics: &RawValue) {
    if let Some(state) = app.try_state::<RemoteState>() {
        state.0.broadcast(revision, metrics);
    }
}

#[tauri::command]
pub fn remote_state(remote: TauriState<'_, RemoteState>) -> State {
    remote.0.state()
}

#[tauri::command]
pub async fn remote_set_sharing(
    remote: TauriState<'_, RemoteState>,
    enabled: bool,
    name: String,
) -> Result<(), Error> {
    remote.0.set_sharing(enabled, &name).await
}

#[tauri::command]
pub fn remote_set_unshared(
    remote: TauriState<'_, RemoteState>,
    probes: Vec<String>,
) -> Result<(), Error> {
    remote.0.set_unshared(probes)
}

#[tauri::command]
pub async fn remote_open_pairing(remote: TauriState<'_, RemoteState>) -> Result<(), Error> {
    remote.0.open_pairing()
}

#[tauri::command]
pub fn remote_close_pairing(remote: TauriState<'_, RemoteState>) {
    remote.0.close_pairing();
}

#[tauri::command]
pub fn remote_revoke(remote: TauriState<'_, RemoteState>, id: String) -> Result<(), Error> {
    remote.0.revoke(&id)
}

#[tauri::command]
pub async fn remote_discover(
    remote: TauriState<'_, RemoteState>,
    active: bool,
) -> Result<(), Error> {
    remote.0.discover(active)
}

#[tauri::command]
pub async fn remote_pair(
    remote: TauriState<'_, RemoteState>,
    address: String,
    code: String,
) -> Result<String, Error> {
    remote.0.pair(&address, &code).await
}

#[tauri::command]
pub fn remote_forget(remote: TauriState<'_, RemoteState>, id: String) -> Result<(), Error> {
    remote.0.forget(&id)
}

#[tauri::command]
pub fn remote_watch(
    remote: TauriState<'_, RemoteState>,
    id: String,
    sources: Vec<String>,
    interval: u64,
    detailed: bool,
) {
    let watch = Watch {
        sources,
        interval,
        detailed,
    };

    remote.0.watch(&id, watch);
}
