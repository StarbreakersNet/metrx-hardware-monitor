/**
 * Sidecar de collecte des métriques (Bun + systeminformation).
 *
 * Ce processus est lancé par Tauri (voir `src-tauri/src/sidecar.rs`) et communique
 * uniquement via stdin/stdout, une ligne JSON par message :
 *
 * - Requêtes reçues (stdin)   : { "id": 1, "method": "get", "params": { ... } }
 * - Réponses envoyées (stdout) : { "id": 1, "result": ... } ou { "id": 1, "error": "..." }
 * - Évènements (stdout)        : { "event": "data", "payload": { ... } }
 *
 * Rust relaie ces lignes vers la webview, sauf les évènements `share`, qu'il envoie aux autres Metrx
 * (voir `src-tauri/src/remote/`), et demande lui-même `share`, sans `id` donc sans réponse. Le reste
 * de la logique est ici et dans `src/api/metrics.js`. Pour ajouter une méthode, il suffit de l'ajouter
 * dans `methods` ci-dessous.
 *
 * stderr est réservé aux logs (affichés dans la console de `tauri dev`).
 */
// Doit rester le premier import (corrige child_process avant systeminformation)
import "./bun-compat.js";
import { createInterface } from "node:readline";
import * as si from "systeminformation";
import { getMacGpu, isAppleSilicon } from "./mac-gpu.js";
import { getSharedMetrics, getSharedNodes } from "./shared-metrics.js";
import { getWindowsGpu, isWindows } from "./windows-gpu.js";
import siPackage from "systeminformation/package.json" with { type: "json" };

const MIN_INTERVAL = 500;

/**
 * Qui reçoit les mesures : la fenêtre de Metrx (`window`) et les autres Metrx du réseau (`share`).
 * `{ nodes, header, delay, dueAt, lastPayload, format }`, absent quand personne n'écoute.
 */
const observers = {};
let timer = null;
let collecting = false;

/** Lecture du GPU propre à l'OS, quand celle de systeminformation relit tout à chaque appel */
const readOwnGpu = (isAppleSilicon && getMacGpu) || (isWindows && getWindowsGpu) || null;

function send(message) {
  process.stdout.write(JSON.stringify(message) + "\n");
}

function log(...args) {
  console.error("[metrx-metrics]", ...args);
}

/**
 * Équivalent de `si.get()`, avec la version de systeminformation figée au build :
 * `si.version()` lit son package.json sur le disque, qui n'existe pas dans le binaire compilé.
 */
async function get(valueObject = {}) {
  const { version, ...rest } = valueObject;
  const readsOwnGpu = readOwnGpu && rest.gpu === "*";

  if (readsOwnGpu) {
    delete rest.gpu;
  }

  const [data, gpu] = await Promise.all([si.get(rest), readsOwnGpu ? readOwnGpu() : null]);

  if (gpu) {
    data.gpu = gpu;
  }

  if (version !== undefined) {
    data.version = siPackage.version;
  }

  return data;
}

/**
 * Remplace `si.observe()` : même comportement (n'envoie que si les données ont changé), mais attend
 * la fin d'une collecte avant de planifier la suivante pour éviter que les appels se chevauchent
 * quand la machine est chargée.
 *
 * Une seule collecte sert tout le monde : partager les sondes ne les fait pas lire deux fois.
 */
function startObserver(name, { nodes, interval, header, format }) {
  observers[name] = {
    nodes,
    header,
    format,
    delay: Math.max(Number(interval) || 0, MIN_INTERVAL),
    dueAt: 0,
    lastPayload: null,
  };
  schedule();
}

function stopObserver(name) {
  delete observers[name];
  schedule();
}

function schedule() {
  clearTimeout(timer);

  const list = Object.values(observers);

  if (!collecting && list.length) {
    const nextAt = Math.min(...list.map(({ dueAt }) => dueAt));

    timer = setTimeout(collect, Math.max(0, nextAt - Date.now()));
  }
}

async function collect() {
  const startedAt = Date.now();
  const list = Object.values(observers);
  // Servis ensemble même s'ils n'ont pas démarré en même temps : leurs collectes se rejoignent
  const slack = Math.min(...list.map(({ delay }) => delay)) / 2;
  const due = list.filter(({ dueAt }) => dueAt <= startedAt + slack);

  collecting = true;

  try {
    const data = await get(Object.assign({}, ...due.map(({ nodes }) => nodes)));

    await Promise.all(due.map(observer => notify(observer, data)));
  } catch (error) {
    log("Erreur lors de la collecte des métriques :", error);
  }

  due.forEach(observer => (observer.dueAt = startedAt + observer.delay));
  collecting = false;
  schedule();
}

async function notify(observer, data) {
  const own = Object.fromEntries(Object.keys(observer.nodes).map(key => [key, data[key]]));
  const formatted = observer.format ? await observer.format(own) : own;

  if (!formatted) {
    return;
  }

  const payload = JSON.stringify(formatted);
  // Arrêté ou remplacé pendant la collecte
  const isActive = Object.values(observers).includes(observer);

  if (isActive && payload !== observer.lastPayload) {
    observer.lastPayload = payload;
    process.stdout.write(`${JSON.stringify(observer.header).slice(0, -1)},"payload":${payload}}\n`);
  }
}

/**
 * Demande de Rust, `collection` à `null` quand plus aucun Metrx n'est connecté. `revision` revient
 * avec chaque mesure : Rust écarte celles d'une demande qui n'est plus la dernière.
 */
function share({ revision, collection }) {
  const nodes = collection ? getSharedNodes(collection) : {};

  if (Object.keys(nodes).length) {
    startObserver("share", {
      nodes,
      interval: collection.interval,
      header: { event: "share", revision },
      format: data => getSharedMetrics(data, collection),
    });
  } else {
    stopObserver("share");
  }
}

const methods = {
  get: params => get(params),
  start: ({ nodes, interval }) =>
    startObserver("window", { nodes, interval, header: { event: "data" } }),
  stop: () => stopObserver("window"),
  share,
  versions: () => ({
    bun: process.versions.bun,
    systeminformation: siPackage.version,
  }),
};

async function handleLine(line) {
  if (!line.trim()) {
    return;
  }

  let request;

  try {
    request = JSON.parse(line);
  } catch {
    log("Message invalide ignoré :", line);
    return;
  }

  const { id, method, params } = request;
  const handler = methods[method];

  if (!handler) {
    send({ id, error: `Méthode inconnue : ${method}` });
    return;
  }

  try {
    const result = await handler(params ?? {});

    if (id !== undefined) {
      send({ id, result: result ?? null });
    }
  } catch (error) {
    send({ id, error: error?.message ?? String(error) });
  }
}

// Une erreur inattendue est journalisée sans arrêter la collecte (Tauri relancerait sinon le
// sidecar en boucle).
process.on("uncaughtException", error => log("Erreur non gérée :", error));
process.on("unhandledRejection", error => log("Promesse rejetée non gérée :", error));

const EXIT_TIMEOUT = 5000;
const input = createInterface({ input: process.stdin });
let pendingRequests = 0;
let stdinClosed = false;

function exitWhenIdle() {
  if (stdinClosed && pendingRequests === 0) {
    process.exit(0);
  }
}

input.on("line", async line => {
  pendingRequests++;

  try {
    await handleLine(line);
  } finally {
    pendingRequests--;
    exitWhenIdle();
  }
});

// Quand Tauri se ferme (ou plante), stdin se ferme : on s'arrête avec lui pour ne jamais
// laisser de processus orphelin, après avoir répondu aux requêtes en cours.
input.on("close", () => {
  stdinClosed = true;
  Object.keys(observers).forEach(stopObserver);
  exitWhenIdle();
  setTimeout(() => process.exit(0), EXIT_TIMEOUT).unref();
});

send({ event: "ready", payload: { pid: process.pid } });
