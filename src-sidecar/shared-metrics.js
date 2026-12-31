/**
 * Mesures envoyées aux autres Metrx, dans le format de systeminformation : celles de leurs tuiles
 * (voir `src/models/chartEntries.js`) et celles de leur page Données (voir
 * `src/models/metricSources.js`). Ce sont des listes fermées : ni nom d'utilisateur, ni numéro de
 * série, ni adresse réseau n'y sont, et rien d'autre ne peut être demandé.
 *
 * `unshared` : ids des tuiles que l'utilisateur ne partage pas. Leurs valeurs sont retirées ici,
 * avant l'envoi ; leur source n'est même pas lue quand elle ne sert qu'à elles.
 */
import * as si from "systeminformation";

const CPU = {
  tiles: ["manufacturer", "brand", "speedMax"],
  details: [
    "vendor",
    "family",
    "model",
    "stepping",
    "revision",
    "voltage",
    "speed",
    "speedMin",
    "governor",
    "cores",
    "physicalCores",
    "performanceCores",
    "efficiencyCores",
    "processors",
    "socket",
    "flags",
    "virtualization",
    "cache",
  ],
};

const SOURCES = {
  currentLoad: {
    probe: "usage#cpu",
    tiles: ["currentLoad"],
    details: [
      "currentLoadUser",
      "currentLoadSystem",
      "currentLoadIdle",
      "currentLoadNice",
      "currentLoadIowait",
      "currentLoadIrq",
      "currentLoadSteal",
      "currentLoadGuest",
      "avgLoad",
      "pressure",
      "rawCurrentLoad",
      "rawCurrentLoadIdle",
    ],
    getBars: ({ cpus }) => ({ cpus: cpus?.map(({ load }) => ({ load })) }),
  },
  cpuCurrentSpeed: { probe: "clock#cpu", tiles: ["avg"], details: ["min", "max", "cores"] },
  cpuTemperature: {
    probe: "temperature#cpu",
    tiles: ["main"],
    details: ["max", "chipset", "socket", "cores"],
  },
  gpu: {
    tiles: [
      "model",
      "vram",
      "memoryTotal",
      "memoryUsed",
      "utilizationGpu",
      "temperatureGpu",
      "powerDraw",
      "powerLimit",
      "clockCore",
      "fanSpeed",
    ],
    details: [
      "vendor",
      "bus",
      "vendorId",
      "deviceId",
      "subDeviceId",
      "driverVersion",
      "cores",
      "metalVersion",
      "external",
      "vramDynamic",
      "utilizationMemory",
      "temperatureMemory",
      "memoryFree",
      "clockMemory",
    ],
  },
  mem: {
    probe: "usage#ram",
    tiles: ["total", "active"],
    details: [
      "used",
      "available",
      "free",
      "buffcache",
      "reclaimable",
      "compressed",
      "buffers",
      "cached",
      "slab",
      "writeback",
      "dirty",
      "swaptotal",
      "swapused",
      "swapfree",
      "swapin_sec",
      "swapout_sec",
      "pressure",
    ],
  },
  time: { tiles: [], details: ["current", "uptime", "timezone", "timezoneName"] },
};

/** Valeurs de chaque tuile d'un GPU ; les autres (modèle, pilote…) suivent la première partagée */
const GPU_PROBES = {
  usage: ["utilizationGpu"],
  vramusage: [
    "vram",
    "vramDynamic",
    "memoryTotal",
    "memoryUsed",
    "memoryFree",
    "utilizationMemory",
  ],
  temperature: ["temperatureGpu", "temperatureMemory"],
  power: ["powerDraw", "powerLimit"],
  clock: ["clockCore", "clockMemory"],
  fanspeed: ["fanSpeed"],
};

/** `si.time()` est synchrone : si.get ne prend pas `*` pour elle */
const PARAMS = { time: SOURCES.time.details.join(", ") };

/** Sources à lire, au format de `si.get()` : celles demandées, ou toutes pour un envoi complet */
export function getSharedNodes({ sources, complete, unshared }) {
  return Object.fromEntries(
    Object.entries(SOURCES)
      .filter(([source, { probe }]) => {
        return (complete || sources.includes(source)) && !unshared.includes(probe);
      })
      .map(([source]) => [source, PARAMS[source] ?? "*"])
  );
}

function read(data, { tiles, details, getBars }, detailed) {
  const keys = detailed ? [...tiles, ...details] : tiles;
  const values = Object.fromEntries(
    keys.filter(key => data?.[key] !== undefined).map(key => [key, data[key]])
  );

  return detailed && data ? { ...values, ...getBars?.(data) } : values;
}

function getUnsharedGpuFields(index, count, unshared) {
  // Mêmes ids que `getChartEntries`, qui numérote les GPU quand il y en a plusieurs
  const name = count > 1 ? `gpu ${index}` : "gpu";
  const probes = Object.keys(GPU_PROBES).filter(probe => unshared.includes(`${probe}#${name}`));

  return probes.length === Object.keys(GPU_PROBES).length
    ? [...SOURCES.gpu.tiles, ...SOURCES.gpu.details]
    : probes.flatMap(probe => GPU_PROBES[probe]);
}

/**
 * Un GPU garde sa place dans la liste même si rien n'en est partagé : les ids des tuiles des
 * suivants en dépendent. Son `unshared` dit à l'autre Metrx de ne pas afficher ces valeurs comme
 * « non remontées ».
 */
function readGpus(gpus, detailed, unshared) {
  const list = gpus.map((gpu, index) => {
    const fields = getUnsharedGpuFields(index, gpus.length, unshared);
    const values = Object.entries(read(gpu, SOURCES.gpu, detailed)).filter(
      ([key]) => !fields.includes(key)
    );

    return { ...Object.fromEntries(values), ...(fields.length && { unshared: fields }) };
  });
  const isShared = list.some(gpu => Object.keys(gpu).some(key => key !== "unshared"));

  // Une lecture sans aucun GPU part vide : l'autre Metrx garde ceux qu'il connaît
  return isShared || !gpus.length ? list : undefined;
}

let cpuInfo = null;

/** Lues une fois, elles ne changent pas */
function getCpuInfo() {
  cpuInfo ??= si.cpu();
  return cpuInfo;
}

/**
 * `complete` : premier envoi à un Metrx, avec toutes les valeurs partagées. Les infos du processeur,
 * fixes, ne partent que dans celui-là.
 *
 * `null` si une autre lecture tombe au même moment : systeminformation ne donne alors pas
 * `currentLoad`, et l'autre Metrx, qui choisit ses tuiles sur la première mesure, masquerait celle du
 * processeur.
 */
export async function getSharedMetrics(data, { complete, detailed, unshared }) {
  if ("currentLoad" in data && data.currentLoad?.currentLoad === undefined) {
    return null;
  }

  const isDetailed = complete || detailed;
  const { gpu, time, ...others } = data;
  const metrics = {};

  Object.entries(others)
    .filter(([, values]) => values !== undefined)
    .forEach(([source, values]) => {
      metrics[source] = read(values, SOURCES[source], isDetailed);
    });

  if (complete && ["currentLoad", "cpuCurrentSpeed", "cpuTemperature"].some(key => metrics[key])) {
    metrics.cpu = read(await getCpuInfo(), CPU, true);
  }
  if (gpu) {
    metrics.gpu = readGpus(gpu, isDetailed, unshared);
  }
  // L'heure ne dépend d'aucune tuile : elle accompagne les autres valeurs, jamais seule
  if (time && Object.values(metrics).some(values => values && values.length !== 0)) {
    metrics.time = read(time, SOURCES.time, true);
  }
  return { complete, detailed: isDetailed, ...metrics };
}
