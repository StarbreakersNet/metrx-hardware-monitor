//! Messages échangés entre deux Metrx, en JSON dans le canal chiffré.

use serde::{Deserialize, Serialize};
use serde_json::value::RawValue;

/// À augmenter quand un changement empêche deux versions de se comprendre
pub const PROTOCOL: u32 = 1;

const MAX_NAME_LEN: usize = 32;

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Identity {
    pub name: String,
    pub platform: String,
}

impl Identity {
    /// Identité reçue du réseau : longueur limitée, sans caractères de contrôle
    pub fn sanitized(self) -> Self {
        Self {
            name: clean_name(&self.name),
            platform: clean_name(&self.platform),
        }
    }
}

pub fn clean_name(name: &str) -> String {
    let name: String = name
        .chars()
        .filter(|char| !char.is_control())
        .take(MAX_NAME_LEN)
        .collect();

    name.trim().to_string()
}

/// Ce que veut un client : sources lues, intervalle (ms), et toutes leurs valeurs pour la page
/// Données au lieu de celles des tuiles
#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
pub struct Watch {
    pub sources: Vec<String>,
    pub interval: u64,
    pub detailed: bool,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Intent {
    Pair,
    Read,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ClientMessage {
    Hello {
        protocol: u32,
        identity: Identity,
        intent: Intent,
    },
    /// Appairage : message SPAKE2, puis preuve de la connaissance du code
    Exchange(Vec<u8>),
    Proof(Vec<u8>),
    Watch(Watch),
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HostMessage {
    Welcome(Identity),
    Refused(Refusal),
    Exchange(Vec<u8>),
    Proof(Vec<u8>),
    /// Mesures au format de systeminformation, telles que le sidecar les envoie
    Metrics(Box<RawValue>),
    /// Rien de nouveau, mais toujours là
    Alive,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum Refusal {
    /// Accès jamais donné, ou retiré
    Unauthorized,
    Incompatible,
    /// Aucun code affiché, ou code expiré
    NoCode,
    WrongCode,
}
