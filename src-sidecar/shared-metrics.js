/**
 * Mesures envoyées aux autres Metrx : seulement ce que leurs tuiles affichent, dans le format de
 * systeminformation (voir `src/models/chartEntries.js`). Ni nom d'utilisateur, ni numéro de série, ni
 * adresse n'y passent, et une source absente d'ici ne peut pas être demandée depuis le réseau.
 */
import * as si from "systeminformation";

function pick(data, keys) {
  return Object.fromEntries(
    keys.filter(key => data?.[key] !== undefined).map(key => [key, data[key]])
  );
}

const GPU_FIELDS = [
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
];

const SOURCES = {
  currentLoad: data => pick(data, ["currentLoad"]),
  cpuCurrentSpeed: data => pick(data, ["avg"]),
  cpuTemperature: data => pick(data, ["main"]),
  gpu: data => (data ?? []).map(controller => pick(controller, GPU_FIELDS)),
  mem: data => pick(data, ["total", "active"]),
};

/** Sources connues parmi celles demandées, au format de `si.get()` */
export function getSharedNodes(sources) {
  return Object.fromEntries(
    Object.keys(SOURCES)
      .filter(source => sources?.includes(source))
      .map(source => [source, "*"])
  );
}

let cpuInfo = null;

/** Lues une fois : elles servent à la borne haute de l'horloge */
async function getCpuInfo() {
  cpuInfo ??= si.cpu().then(cpu => pick(cpu, ["manufacturer", "brand", "speedMax"]));
  return cpuInfo;
}

/**
 * `null` si une autre lecture tombe au même moment : systeminformation ne donne alors pas
 * `currentLoad`, et l'autre Metrx, qui choisit ses tuiles sur la première mesure, masquerait celle du
 * processeur.
 */
export async function getSharedMetrics(data) {
  if ("currentLoad" in data && data.currentLoad?.currentLoad === undefined) {
    return null;
  }

  const metrics = { cpu: await getCpuInfo() };

  Object.entries(SOURCES).forEach(([source, read]) => {
    if (data[source] !== undefined) {
      metrics[source] = read(data[source]);
    }
  });
  return metrics;
}
