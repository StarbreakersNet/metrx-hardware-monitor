import { gigahertzToHertz, mebibytesToBytes, megahertzToHertz, UNITS } from "@/models/units";

/**
 * Borne haute de l'horloge du CPU : la plus haute valeur connue, entre la fréquence maximale du
 * matériel (`si.cpu()`) et la plus haute horloge lue depuis le lancement (`cpuPeakClock`).
 * systeminformation donne parfois un maximum plus bas que l'horloge réelle : fréquence de base sous
 * Windows, 2,4 GHz sur Apple Silicon.
 */
function getCpuMaxClock(cpuInfo, cpuPeakClock) {
  const maxClock = Math.max(cpuInfo?.speedMax ?? 0, cpuPeakClock);

  return maxClock > 0 ? gigahertzToHertz(maxClock) : undefined;
}

/** Nom affiché d'un GPU : « GPU », ou « GPU 0 », « GPU 1 »… quand il y en a plusieurs */
export function getGpuDescription(index, count) {
  return count > 1 ? "GPU " + index : "GPU";
}

/** Icône d'une série dans sa tuile : le composant mesuré, ou le ventilateur du GPU */
export function getSerieIcon(id) {
  const [metric, component = ""] = id.split("@")[0].split("#");

  if (metric === "fanspeed") {
    return "windmill-filled";
  }
  if (component.startsWith("gpu")) {
    return "gpu";
  }
  return component === "ram" ? "memory" : "cpu";
}

/**
 * Tuiles de l'accueil construites à partir des métriques. L'accueil, la fenêtre de fusion et la
 * page Sondes partagent cette liste.
 *
 * Chaque tuile d'une source collectée est listée, même quand la machine ne remonte pas sa valeur :
 * elle est alors `available: false` et s'affiche « Non disponible ». Celle de cette machine est
 * masquée une fois pour toutes si aucune valeur n'arrive (voir `settleTiles`, stores/system.js).
 *
 * L'id (ordre, fusions, masquage) repose sur la clé du titre (`charts.titles.*`) et la
 * description, et non sur le texte traduit : changer de langue ne fait pas perdre la
 * configuration des tuiles.
 *
 * `source` : fonction systeminformation qui fournit la valeur (sert à ne collecter que ce qui est
 * affiché). `group` : regroupement de la page Sondes (un groupe par GPU).
 *
 * `cpuInfo` : infos statiques du processeur (`si.cpu()`), et `cpuPeakClock` : plus haute horloge lue
 * (GHz), pour la borne de son horloge.
 */
export function getChartEntries(metrics, { cpuInfo, cpuPeakClock = 0 } = {}) {
  const list = [];

  function add(entry) {
    const available = entry.value !== undefined && entry.value !== null;

    list.push({
      ...entry,
      id: (entry.titleKey + "#" + entry.description).toLowerCase(),
      available,
      value: available ? entry.value : null,
    });
  }

  if (metrics.currentLoad) {
    add({
      max: 100,
      min: 0,
      titleKey: "usage",
      description: "CPU",
      icon: "cpu",
      unit: UNITS.PERCENT,
      source: "currentLoad",
      group: "cpu",
      value: metrics.currentLoad.currentLoad,
    });
  }
  if (metrics.cpuCurrentSpeed) {
    add({
      max: getCpuMaxClock(cpuInfo, cpuPeakClock),
      min: 0,
      titleKey: "clock",
      description: "CPU",
      icon: "wave-square",
      unit: UNITS.HERTZ,
      source: "cpuCurrentSpeed",
      group: "cpu",
      value: gigahertzToHertz(metrics.cpuCurrentSpeed.avg),
    });
  }
  // Sans capteur accessible (ex. Windows sans droits administrateur), `main` vaut null
  if (metrics.cpuTemperature) {
    add({
      max: 100,
      min: 0,
      titleKey: "temperature",
      description: "CPU",
      icon: "temperature",
      unit: UNITS.CELSIUS,
      source: "cpuTemperature",
      group: "cpu",
      value: metrics.cpuTemperature.main,
    });
  }
  if (metrics.gpu?.length) {
    metrics.gpu.forEach((controller, index) => {
      const description = getGpuDescription(index, metrics.gpu.length);
      const gpu = {
        description,
        source: "gpu",
        group: "gpu#" + index,
        groupLabel: controller.model,
      };
      const vram = controller.memoryTotal ?? controller.vram;

      // Un autre Metrx dit ainsi ce qu'il ne partage pas (voir `src-sidecar/shared-metrics.js`)
      function addGpu(field, entry) {
        if (!controller.unshared?.includes(field)) {
          add({ ...gpu, ...entry });
        }
      }

      addGpu("utilizationGpu", {
        max: 100,
        min: 0,
        titleKey: "usage",
        icon: "gpu",
        unit: UNITS.PERCENT,
        value: controller.utilizationGpu,
      });
      // La taille de la VRAM est souvent connue sans son utilisation (GPU AMD, Intel)
      addGpu("memoryUsed", {
        max: vram ? mebibytesToBytes(vram) : undefined,
        min: 0,
        titleKey: "vramUsage",
        icon: "memory",
        unit: UNITS.BYTES,
        value: mebibytesToBytes(controller.memoryUsed),
      });
      addGpu("temperatureGpu", {
        max: 100,
        min: 0,
        titleKey: "temperature",
        icon: "temperature",
        unit: UNITS.CELSIUS,
        value: controller.temperatureGpu,
      });
      // Sans limite de puissance connue, l'échelle est automatique
      addGpu("powerDraw", {
        max: controller.powerLimit || undefined,
        min: 0,
        titleKey: "power",
        icon: "bolt-filled",
        unit: UNITS.WATT,
        value: controller.powerDraw,
      });
      addGpu("clockCore", {
        max: megahertzToHertz(5000),
        min: 0,
        titleKey: "clock",
        icon: "wave-square",
        unit: UNITS.HERTZ,
        value: megahertzToHertz(controller.clockCore),
      });
      addGpu("fanSpeed", {
        max: 100,
        min: 0,
        titleKey: "fanSpeed",
        icon: "windmill-filled",
        unit: UNITS.PERCENT,
        value: controller.fanSpeed,
      });
    });
  }
  if (metrics.mem) {
    add({
      max: metrics.mem.total,
      min: 0,
      titleKey: "usage",
      description: "RAM",
      icon: "memory",
      unit: UNITS.BYTES,
      source: "mem",
      group: "ram",
      // Mémoire réellement utilisée, hors tampons et cache (`active`, définition de systeminformation).
      // `used` compte le cache de fichiers : sur macOS, il est toujours proche du total.
      value: metrics.mem.active,
    });
  }

  return list;
}

/**
 * Masquée (`chartsHidden`), ou sans valeur et pas encore décidée (`chartsSettled`) : la montrer
 * pour la masquer quelques secondes plus tard ferait bouger l'accueil au premier lancement.
 */
export function isEntryHidden(entry, { chartsHidden, chartsSettled }) {
  const isPending = !entry.machine && !entry.available && !chartsSettled[entry.id];

  return Boolean(chartsHidden[entry.id]) || isPending;
}

/** Tuiles affichées sur l'accueil */
export function getVisibleEntries(entries, settings) {
  return entries.filter(entry => !isEntryHidden(entry, settings));
}

/** Tuiles qu'on peut fusionner : affichées et dont la machine remonte la valeur */
export function getMergeableEntries(entries, settings) {
  return getVisibleEntries(entries, settings).filter(entry => entry.available);
}

/**
 * Fusions enregistrées limitées aux graphiques affichés (`chartsMerged` : id du graphique
 * principal → ids fusionnés dedans). Une fusion vers un graphique absent (masqué, non disponible,
 * autre machine, GPU retiré…) est ignorée : sinon les graphiques fusionnés dedans disparaîtraient.
 * Les graphiques d'une autre unité sont ignorés aussi.
 */
export function getActiveMerges(chartsMerged, entries) {
  const units = new Map(entries.map(entry => [entry.id, entry.unit]));
  const merges = {};

  Object.entries(chartsMerged ?? {}).forEach(([graphId, mergedIds]) => {
    const unit = units.get(graphId);
    const presentIds = (mergedIds ?? []).filter(
      id => id !== graphId && units.has(id) && units.get(id) === unit
    );

    if (units.has(graphId) && presentIds.length) {
      merges[graphId] = presentIds;
    }
  });

  return merges;
}
