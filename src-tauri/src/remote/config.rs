//! Ce que le partage garde sur le disque (`remote.json`) : la clé de cette machine, les Metrx
//! autorisés à la lire et ceux qu'elle lit.

use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::channel;
use super::protocol::clean_name;

const ID_BYTES: usize = 8;

#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Config {
    #[serde(with = "hex")]
    pub private_key: Vec<u8>,
    #[serde(with = "hex")]
    pub public_key: Vec<u8>,
    pub name: String,
    pub sharing: bool,
    /// Ids des tuiles de cette machine qui ne sont pas partagées. Gardés ici pour que le partage les
    /// respecte dès le lancement, avant que l'interface soit prête
    #[serde(default)]
    pub unshared: Vec<String>,
    #[serde(default)]
    pub clients: Vec<Client>,
    #[serde(default)]
    pub machines: Vec<Machine>,
}

/// Metrx autorisé à lire cette machine
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Client {
    #[serde(with = "hex")]
    pub key: Vec<u8>,
    pub name: String,
    pub platform: String,
}

/// Metrx que cette machine lit
#[derive(Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Machine {
    #[serde(with = "hex")]
    pub key: Vec<u8>,
    pub name: String,
    pub platform: String,
    pub address: String,
}

/// Identifiant court d'un Metrx, tiré de sa clé publique
pub fn key_id(public_key: &[u8]) -> String {
    hex::encode(&Sha256::digest(public_key)[..ID_BYTES])
}

impl Config {
    /// Relit le fichier ou, au premier lancement, crée la clé de cette machine
    pub fn load(path: &Path) -> Result<Self, Box<dyn std::error::Error>> {
        match fs::read(path) {
            Ok(content) => match serde_json::from_slice(&content) {
                Ok(config) => return Ok(config),
                Err(error) => eprintln!("[remote] {} illisible, recréé : {error}", path.display()),
            },
            Err(error) if error.kind() == io::ErrorKind::NotFound => {}
            Err(error) => return Err(error.into()),
        }

        let keys = channel::generate_keys()?;

        Ok(Self {
            private_key: keys.private,
            public_key: keys.public,
            name: default_name(),
            sharing: false,
            unshared: Vec::new(),
            clients: Vec::new(),
            machines: Vec::new(),
        })
    }

    /// Écrit à côté puis renomme : une coupure ne laisse jamais un fichier à moitié écrit
    pub fn save(&self, path: &Path) -> io::Result<()> {
        if let Some(parent) = path.parent() {
            fs::create_dir_all(parent)?;
        }

        let temporary: PathBuf = path.with_extension("json.tmp");
        let mut options = fs::OpenOptions::new();

        options.write(true).create(true).truncate(true);
        // Le fichier contient la clé privée : lisible par cet utilisateur seulement
        #[cfg(unix)]
        std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);

        let mut file = options.open(&temporary)?;

        file.write_all(&serde_json::to_vec_pretty(self)?)?;
        file.sync_all()?;
        fs::rename(&temporary, path)
    }
}

fn default_name() -> String {
    let host = gethostname::gethostname();
    let host = host.to_string_lossy();
    let name = clean_name(host.trim_end_matches(".local"));

    if name.is_empty() {
        "Metrx".into()
    } else {
        name
    }
}
