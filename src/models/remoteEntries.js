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

/**
 * `seenMaxima` : borne haute de chaque tuile qui a déjà eu une valeur, par id. Une telle tuile n'est
 * plus jamais « Non disponible » : sa valeur est seulement inconnue, hors ligne ou quand une lecture
 * échoue (celle du GPU, juste avant que la machine s'éteigne). Sa place, sa courbe et ses fusions
 * ne bougent donc pas.
 */
export function getRemoteEntries(machine, metrics, { cpuPeakClock, seenMaxima = {} } = {}) {
  const online = machine.status === "online";

  return getChartEntries(metrics, { cpuInfo: metrics.cpu, cpuPeakClock }).map(entry => {
    const id = entry.id + SEPARATOR + machine.id;
    const isKept = id in seenMaxima && !(online && entry.available);

    return {
      ...entry,
      id,
      available: entry.available || isKept,
      max: isKept ? (seenMaxima[id] ?? undefined) : entry.max,
      value: online ? entry.value : null,
      machine: { id: machine.id, name: machine.name, online },
    };
  });
}

/**
 * Au démarrage ou à l'arrêt d'une machine, la lecture des GPU peut n'en trouver aucun : ceux déjà
 * connus restent, sans leurs valeurs, pour que leurs tuiles ne disparaissent pas.
 */
export function keepKnownGpus(received, known) {
  if (received.gpu?.length !== 0 || !known?.gpu?.length) {
    return received;
  }
  return { ...received, gpu: known.gpu.map(({ model, unshared }) => ({ model, unshared })) };
}
