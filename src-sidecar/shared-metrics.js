/**
 * Mesures envoyées aux autres Metrx, dans le format de systeminformation : celles de leurs tuiles
 * (voir `src/models/chartEntries.js`) et, quand leur page Données montre cette machine, celles de
 * cette page (voir `src/models/metricSources.js`). Ce sont des listes fermées : ni nom d'utilisateur,
 * ni numéro de série, ni adresse réseau n'y sont, et rien d'autre ne peut être demandé.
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
      "rawCurrentLoad",
      "rawCurrentLoadIdle",
    ],
    getBars: ({ cpus }) => ({ cpus: cpus?.map(({ load }) => ({ load })) }),
  },
  cpuCurrentSpeed: { tiles: ["avg"], details: ["min", "max", "cores"] },
  cpuTemperature: { tiles: ["main"], details: ["max", "chipset", "socket", "cores"] },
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
    tiles: ["total", "active"],
    details: [
      "used",
      "available",
      "free",
      "buffcache",
      "reclaimable",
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
    ],
  },
  time: { tiles: [], details: ["current", "uptime", "timezone", "timezoneName"] },
};

/** `si.time()` est synchrone : si.get ne prend pas `*` pour elle */
const PARAMS = { time: SOURCES.time.details.join(", ") };

/** Sources connues parmi celles demandées, au format de `si.get()` */
export function getSharedNodes(sources) {
  return Object.fromEntries(
    Object.keys(SOURCES)
      .filter(source => sources?.includes(source))
      .map(source => [source, PARAMS[source] ?? "*"])
  );
}

function read(data, { tiles, details, getBars }, detailed) {
  if (Array.isArray(data)) {
    return data.map(item => read(item, { tiles, details }, detailed));
  }

  const keys = detailed ? [...tiles, ...details] : tiles;
  const values = Object.fromEntries(
    keys.filter(key => data?.[key] !== undefined).map(key => [key, data[key]])
  );

  return detailed && data ? { ...values, ...getBars?.(data) } : values;
}

let cpuInfo = null;

/** Lues une fois : elles servent à la borne haute de l'horloge et à la page Données */
function getCpuInfo() {
  cpuInfo ??= si.cpu();
  return cpuInfo;
}

/**
 * `null` si une autre lecture tombe au même moment : systeminformation ne donne alors pas
 * `currentLoad`, et l'autre Metrx, qui choisit ses tuiles sur la première mesure, masquerait celle du
 * processeur.
 */
export async function getSharedMetrics(data, detailed) {
  if ("currentLoad" in data && data.currentLoad?.currentLoad === undefined) {
    return null;
  }

  const metrics = { detailed, cpu: read(await getCpuInfo(), CPU, detailed) };

  Object.entries(SOURCES).forEach(([source, fields]) => {
    if (data[source] !== undefined) {
      metrics[source] = read(data[source], fields, detailed);
    }
  });
  return metrics;
}
