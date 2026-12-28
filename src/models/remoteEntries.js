import { getChartEntries } from "@/models/chartEntries";

/**
 * Tuiles d'un autre Metrx : les mêmes que celles de cette machine, avec l'id de la machine à la fin
 * du leur (`usage#cpu@<machine>`). Ordre, fusions, couleurs et masquage marchent donc pareil.
 */
const SEPARATOR = "@";

/** Affichées dès l'ajout d'une machine ; les autres s'activent dans la page Sondes */
const DEFAULT_TITLES = ["usage", "temperature"];

/** Rangées après les tuiles de cette machine tant que l'utilisateur ne les a pas déplacées */
export const REMOTE_ORDER = 1000;

export function getMachineId(entryId) {
  return entryId.split(SEPARATOR)[1] ?? null;
}

export function isShownByDefault(entry) {
  return entry.available && DEFAULT_TITLES.includes(entry.titleKey);
}

/** `isIntelMac` de `src/api/app.js`, pour un autre Metrx */
export function isRemoteIntelMac({ platform }, metrics) {
  return platform === "macos" && metrics?.cpu?.manufacturer === "Intel";
}

/** Hors ligne, les tuiles gardent leur place : leur valeur est inconnue, pas « Non disponible » */
export function getRemoteEntries(machine, metrics, cpuPeakClock) {
  const online = machine.status === "online";

  return getChartEntries(metrics, { cpuInfo: metrics.cpu, cpuPeakClock }).map(entry => ({
    ...entry,
    id: entry.id + SEPARATOR + machine.id,
    value: online ? entry.value : null,
    machine: { id: machine.id, name: machine.name, online },
  }));
}
