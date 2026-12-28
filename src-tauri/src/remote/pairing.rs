//! Appairage : l'utilisateur recopie sur une machine le code affiché par l'autre.
//!
//! Un code à 6 chiffres se devine vite s'il peut être essayé hors ligne. SPAKE2 l'évite : chaque
//! échange ne permet d'essayer qu'un seul code, et l'hôte retire le sien après quelques erreurs. Le
//! code est aussi lié à l'empreinte de la connexion chiffrée : un intrus placé entre les deux
//! machines a deux connexions différentes, et l'échange échoue.

use hmac::{Hmac, Mac};
use sha2::Sha256;
use spake2::{Ed25519Group, Identity, Password, Spake2};

const CLIENT: &[u8] = b"metrx-client";
const HOST: &[u8] = b"metrx-host";

#[derive(Clone, Copy)]
pub enum Side {
    Client,
    Host,
}

/// Premier temps : `message` part vers l'autre machine
pub struct Exchange {
    side: Side,
    state: Spake2<Ed25519Group>,
    pub message: Vec<u8>,
}

/// Second temps : la preuve que chacun connaît le code
pub struct Proof {
    side: Side,
    key: Vec<u8>,
}

impl Exchange {
    pub fn start(side: Side, code: &str, handshake_hash: &[u8]) -> Self {
        let password = Password::new(code.as_bytes());
        let client = Identity::new(&[CLIENT, handshake_hash].concat());
        let host = Identity::new(&[HOST, handshake_hash].concat());
        let (state, message) = match side {
            Side::Client => Spake2::<Ed25519Group>::start_a(&password, &client, &host),
            Side::Host => Spake2::<Ed25519Group>::start_b(&password, &client, &host),
        };

        Self {
            side,
            state,
            message,
        }
    }

    /// `None` si le message reçu n'est pas valide
    pub fn finish(self, message: &[u8]) -> Option<Proof> {
        let key = self.state.finish(message).ok()?;

        Some(Proof {
            side: self.side,
            key,
        })
    }
}

impl Proof {
    pub fn own(&self) -> Vec<u8> {
        self.mac(self.side).finalize().into_bytes().to_vec()
    }

    pub fn accepts(&self, other: &[u8]) -> bool {
        let side = match self.side {
            Side::Client => Side::Host,
            Side::Host => Side::Client,
        };

        self.mac(side).verify_slice(other).is_ok()
    }

    fn mac(&self, side: Side) -> Hmac<Sha256> {
        let mut mac =
            Hmac::<Sha256>::new_from_slice(&self.key).expect("HMAC accepte toutes les tailles");

        mac.update(match side {
            Side::Client => CLIENT,
            Side::Host => HOST,
        });
        mac
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn exchange(client: (&str, &[u8]), host: (&str, &[u8])) -> (Proof, Proof) {
        let client = Exchange::start(Side::Client, client.0, client.1);
        let host = Exchange::start(Side::Host, host.0, host.1);
        let (to_host, to_client) = (client.message.clone(), host.message.clone());

        (
            client.finish(&to_client).unwrap(),
            host.finish(&to_host).unwrap(),
        )
    }

    #[test]
    fn same_code_is_accepted() {
        let (client, host) = exchange(("482913", b"h"), ("482913", b"h"));

        assert!(host.accepts(&client.own()));
        assert!(client.accepts(&host.own()));
        // Renvoyer à l'autre sa propre preuve ne suffit pas
        assert!(!client.accepts(&client.own()));
    }

    #[test]
    fn wrong_code_is_refused() {
        let (client, host) = exchange(("482913", b"h"), ("482914", b"h"));

        assert!(!host.accepts(&client.own()));
        assert!(!client.accepts(&host.own()));
    }

    #[test]
    fn code_relayed_on_another_connection_is_refused() {
        let (client, host) = exchange(("482913", b"first"), ("482913", b"second"));

        assert!(!host.accepts(&client.own()));
        assert!(!client.accepts(&host.own()));
    }
}
