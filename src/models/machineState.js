import { getMachineId } from "@/models/remoteEntries";

/**
 * État d'une machine, d'après ses tuiles affichées et les seuils que l'utilisateur leur a choisis.
 */
export const LEVELS = ["normal", "warning", "error"];

// Ce qui mérite une phrase, du plus urgent au moins urgent. L'horloge et les ventilateurs n'y sont
// pas : les voir au maximum est normal (et l'horloge reste figée au maximum sous Windows).
const ALERTS = ["temperature", "vramUsage", "usage#ram", "usage", "power"];

function getRank(entry) {
  const exact = ALERTS.indexOf(entry.id.split("@")[0]);

  return exact >= 0 ? exact : ALERTS.indexOf(entry.titleKey);
}

export function getLevel(entry, { chartsSettings, chartsDefault }) {
  const config = chartsSettings.find(({ id }) => id === entry.id) ?? chartsDefault;
  const percent = (entry.value / entry.max) * 100;

  if (!Number.isFinite(percent) || percent < config.warningThreshold) {
    return "normal";
  }
  return percent > config.dangerThreshold ? "error" : "warning";
}

/** Tuiles au-dessus de leur seuil, la plus urgente en premier */
export function getAlerts(entries, settings) {
  return entries
    .filter(entry => entry.value !== null && getRank(entry) >= 0)
    .filter(entry => getLevel(entry, settings) !== "normal")
    .sort((first, second) => getRank(first) - getRank(second));
}

export function getMachineEntries(entries, machineId) {
  return entries.filter(entry => getMachineId(entry.id) === machineId);
}

/** « AMD Ryzen 7 7700X », « GeForce RTX 4070 »… */
export function getComponentNames(cpu, gpus) {
  return [
    [cpu?.manufacturer, cpu?.brand].filter(Boolean).join(" "),
    ...(gpus ?? []).map(({ model }) => model),
  ].filter(Boolean);
}
