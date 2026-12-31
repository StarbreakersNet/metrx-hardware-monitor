//! Canal chiffré entre deux Metrx, au-dessus de TCP.
//!
//! Protocole Noise, motif XX : chaque Metrx a une paire de clés permanente, et chacun apprend la
//! clé publique de l'autre pendant la poignée de main. C'est à l'appelant de vérifier qu'il la
//! connaît (`remote_key`).
//!
//! Sur le réseau, chaque trame est chiffrée et précédée de sa taille (u16). Une trame Noise ne
//! dépasse pas 64 Kio : un message plus long est découpé, le premier octet de chaque trame déchiffrée
//! dit s'il en reste.

use std::io;
use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use serde::de::DeserializeOwned;
use snow::{HandshakeState, StatelessTransportState};
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpStream;
use tokio::net::tcp::{OwnedReadHalf, OwnedWriteHalf};
use tokio::time::timeout;

const PATTERN: &str = "Noise_XX_25519_ChaChaPoly_BLAKE2s";
/// Ne change pas avec le protocole : deux versions doivent pouvoir se dire qu'elles ne se comprennent pas
const PROLOGUE: &[u8] = b"metrx-remote";

const TAG_LEN: usize = 16;
const MAX_FRAME: usize = 65535;
const MAX_CHUNK: usize = MAX_FRAME - TAG_LEN - 1;
/// Bien au-dessus des mesures d'une machine (quelques Kio)
const MAX_MESSAGE: usize = 256 * 1024;

const HANDSHAKE_TIMEOUT: Duration = Duration::from_secs(10);
const WRITE_TIMEOUT: Duration = Duration::from_secs(10);

pub struct KeyPair {
    pub private: Vec<u8>,
    pub public: Vec<u8>,
}

pub fn generate_keys() -> Result<KeyPair, snow::Error> {
    let keys = snow::Builder::new(PATTERN.parse()?).generate_keypair()?;

    Ok(KeyPair {
        private: keys.private,
        public: keys.public,
    })
}

pub struct Channel {
    pub reader: Reader,
    pub writer: Writer,
    /// Clé publique de l'autre Metrx, prouvée par la poignée de main
    pub remote_key: Vec<u8>,
    /// Empreinte de cette connexion, identique des deux côtés et seulement s'il n'y a personne au
    /// milieu
    pub handshake_hash: Vec<u8>,
}

impl Channel {
    pub async fn connect(stream: TcpStream, private_key: &[u8]) -> io::Result<Self> {
        Self::open(stream, private_key, true).await
    }

    pub async fn accept(stream: TcpStream, private_key: &[u8]) -> io::Result<Self> {
        Self::open(stream, private_key, false).await
    }

    async fn open(stream: TcpStream, private_key: &[u8], initiator: bool) -> io::Result<Self> {
        timeout(
            HANDSHAKE_TIMEOUT,
            Self::handshake(stream, private_key, initiator),
        )
        .await?
    }

    async fn handshake(
        mut stream: TcpStream,
        private_key: &[u8],
        initiator: bool,
    ) -> io::Result<Self> {
        let _ = stream.set_nodelay(true);
        let mut state = build(private_key, initiator).map_err(invalid_data)?;
        let mut buffer = vec![0; MAX_FRAME];

        while !state.is_handshake_finished() {
            if state.is_my_turn() {
                let len = state
                    .write_message(&[], &mut buffer)
                    .map_err(invalid_data)?;

                write_frame(&mut stream, &buffer[..len]).await?;
            } else {
                let frame = read_frame(&mut stream).await?;

                state
                    .read_message(&frame, &mut buffer)
                    .map_err(invalid_data)?;
            }
        }

        let handshake_hash = state.get_handshake_hash().to_vec();
        let remote_key = state
            .get_remote_static()
            .ok_or_else(|| invalid_data("clé publique absente"))?
            .to_vec();
        let cipher = Arc::new(
            state
                .into_stateless_transport_mode()
                .map_err(invalid_data)?,
        );
        let (read_half, write_half) = stream.into_split();

        Ok(Self {
            reader: Reader {
                stream: read_half,
                cipher: cipher.clone(),
                nonce: 0,
            },
            writer: Writer {
                stream: write_half,
                cipher,
                nonce: 0,
            },
            remote_key,
            handshake_hash,
        })
    }
}

fn build(private_key: &[u8], initiator: bool) -> Result<HandshakeState, snow::Error> {
    let builder = snow::Builder::new(PATTERN.parse()?)
        .local_private_key(private_key)?
        .prologue(PROLOGUE)?;

    if initiator {
        builder.build_initiator()
    } else {
        builder.build_responder()
    }
}

pub struct Reader {
    stream: OwnedReadHalf,
    cipher: Arc<StatelessTransportState>,
    nonce: u64,
}

impl Reader {
    /// Lit un message. Ne pas annuler en cours de route (`select!`) : la fin du message serait perdue.
    pub async fn receive<T: DeserializeOwned>(&mut self) -> io::Result<T> {
        let mut message = Vec::new();
        let mut buffer = vec![0; MAX_FRAME];

        loop {
            let frame = read_frame(&mut self.stream).await?;
            let len = self
                .cipher
                .read_message(self.nonce, &frame, &mut buffer)
                .map_err(invalid_data)?;

            self.nonce += 1;

            let (more, chunk) = buffer[..len]
                .split_first()
                .ok_or_else(|| invalid_data("trame vide"))?;

            if message.len() + chunk.len() > MAX_MESSAGE {
                return Err(invalid_data("message trop long"));
            }
            message.extend_from_slice(chunk);

            if *more == 0 {
                return serde_json::from_slice(&message).map_err(invalid_data);
            }
        }
    }
}

pub struct Writer {
    stream: OwnedWriteHalf,
    cipher: Arc<StatelessTransportState>,
    nonce: u64,
}

impl Writer {
    pub async fn send<T: Serialize>(&mut self, message: &T) -> io::Result<()> {
        let message = serde_json::to_vec(message)?;
        let mut chunks = message.chunks(MAX_CHUNK).peekable();
        let mut plain = Vec::with_capacity(message.len().min(MAX_CHUNK) + 1);
        let mut buffer = vec![0; message.len().min(MAX_CHUNK) + 1 + TAG_LEN];

        while let Some(chunk) = chunks.next() {
            plain.clear();
            plain.push(u8::from(chunks.peek().is_some()));
            plain.extend_from_slice(chunk);

            let len = self
                .cipher
                .write_message(self.nonce, &plain, &mut buffer)
                .map_err(invalid_data)?;

            self.nonce += 1;
            timeout(WRITE_TIMEOUT, write_frame(&mut self.stream, &buffer[..len])).await??;
        }

        Ok(())
    }
}

async fn read_frame<S: AsyncReadExt + Unpin>(stream: &mut S) -> io::Result<Vec<u8>> {
    let len = stream.read_u16().await?;
    let mut frame = vec![0; len.into()];

    stream.read_exact(&mut frame).await?;
    Ok(frame)
}

async fn write_frame<S: AsyncWriteExt + Unpin>(stream: &mut S, frame: &[u8]) -> io::Result<()> {
    let len = u16::try_from(frame.len()).map_err(invalid_data)?;
    let mut bytes = Vec::with_capacity(frame.len() + 2);

    bytes.extend_from_slice(&len.to_be_bytes());
    bytes.extend_from_slice(frame);
    stream.write_all(&bytes).await
}

fn invalid_data<E: Into<Box<dyn std::error::Error + Send + Sync>>>(error: E) -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, error)
}
