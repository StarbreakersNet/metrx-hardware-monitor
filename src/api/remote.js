/**
 * Partage des sondes entre plusieurs Metrx du réseau local (voir `src-tauri/src/remote/`).
 *
 * Tout l'état est tenu par Rust, qui le renvoie en entier à chaque changement :
 * {
 *   sharing: { enabled, name, port, addresses, error },
 *   pairing: null | { code, expiresAt },
 *   clients: [{ id, name, platform, connected }],            // Metrx autorisés à lire cette machine
 *   machines: [{ id, name, platform, address, status }],     // Metrx dont on lit les sondes
 *   discovered: [{ id, name, platform, address }],           // trouvés pendant une recherche
 * }
 *
 * Les commandes échouent avec un code d'erreur, traduit par `remote.errors.*`.
 */
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export default {
  getState: () => invoke("remote_state"),
  onState: callback => listen("remote:state", ({ payload }) => callback(payload)),
  /**
   * `callback({ id, metrics })` : mesures d'une machine, au format de systeminformation. Avec
   * `metrics.complete`, ce sont toutes celles qu'elle partage : le reste n'existe plus.
   */
  onData: callback => listen("remote:data", ({ payload }) => callback(payload)),

  setSharing: (enabled, name) => invoke("remote_set_sharing", { enabled, name }),
  /** `probes` : ids des tuiles de cette machine à ne jamais envoyer */
  setUnshared: probes => invoke("remote_set_unshared", { probes }),
  openPairing: () => invoke("remote_open_pairing"),
  closePairing: () => invoke("remote_close_pairing"),
  revoke: id => invoke("remote_revoke", { id }),

  startDiscovery: () => invoke("remote_discover", { active: true }),
  stopDiscovery: () => invoke("remote_discover", { active: false }),
  /** Renvoie l'id de la machine ajoutée */
  pair: (address, code) => invoke("remote_pair", { address, code }),
  forget: id => invoke("remote_forget", { id }),
  /** `detailed` : toutes les valeurs de la page Données, au lieu de celles des tuiles */
  watch: (id, { sources, interval, detailed }) =>
    invoke("remote_watch", { id, sources, interval, detailed }),
};
