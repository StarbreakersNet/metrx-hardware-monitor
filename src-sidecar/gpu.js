/**
 * `si.gpu()` relit à chaque appel des infos qui ne changent pas, avec les commandes les plus lourdes
 * (`Get-PnpDevice`, `system_profiler`, `lspci`). Elles sont donc gardées, et seules les mesures sont
 * relues, avec les fonctions internes de systeminformation : à vérifier à chaque montée de version.
 */
import * as si from "systeminformation";
import { mergeControllerNvidia, nvidiaDevices } from "systeminformation/common/nvidia";
import { drmDevices, mergeControllerDrm, tegraDevice } from "systeminformation/linux/gpu";

const RETRY_DELAY = 10 * 1000;

/**
 * Un champ absent de cette liste est traité comme une mesure : au pire il manque, mais il n'est jamais
 * affiché figé. `powerLimit` et `driverVersion` n'y sont pas, ils peuvent changer en cours de route.
 */
const STATIC_FIELDS = [
  "vendor",
  "subVendor",
  "vendorId",
  "model",
  "name",
  "deviceId",
  "subDeviceId",
  "bus",
  "busAddress",
  "pciBus",
  "pciID",
  "external",
  "cores",
  "metalVersion",
  "vram",
  "vramDynamic",
  "memoryTotal",
];

let controllers = [];
let knownDevices = null;
let retryAt = Infinity;

function readMacTemperature() {
  if (process.platform !== "darwin") {
    return undefined;
  }

  try {
    // Module natif optionnel (voir build.js) : absent, la température n'est pas remontée
    const max = require("macos-smc").temperatures()?.gpu?.max;

    return typeof max === "number" ? Math.round(max * 100) / 100 : undefined;
  } catch {
    return undefined;
  }
}

/** Chaque lecture est vide, sans erreur, sur les systèmes qu'elle ne concerne pas */
async function readDevices() {
  const [nvidia, drm, tegra] = await Promise.all([nvidiaDevices(), drmDevices(), tegraDevice()]);

  return { nvidia, drm, tegra, macTemperature: readMacTemperature() };
}

const findNvidia = (gpu, { nvidia }) => nvidia.find(({ pciBus }) => pciBus === gpu.pciBus);

const findDrm = (gpu, { drm }) =>
  drm.find(({ busAddress }) => busAddress.toLowerCase() === gpu.busAddress?.toLowerCase());

function getStaticInfo(gpu) {
  return Object.fromEntries(Object.entries(gpu).filter(([key]) => STATIC_FIELDS.includes(key)));
}

function withMeasures(gpu, devices) {
  const measured = mergeControllerNvidia({ ...gpu }, findNvidia(gpu, devices) ?? {});

  mergeControllerDrm(measured, findDrm(gpu, devices));

  if (devices.tegra?.model === gpu.model) {
    Object.assign(measured, devices.tegra);
  }
  if (devices.macTemperature !== undefined && gpu.bus === "Built-In") {
    measured.temperatureGpu = devices.macTemperature;
  }
  // Les infos gardées priment : mergeControllerDrm efface la VRAM que clinfo a donnée à si.gpu()
  return { ...measured, ...gpu };
}

/** Sans ça, une lecture ratée (WMI ou nvidia-smi qui ne répond pas) resterait jusqu'au redémarrage */
function isComplete(gpus, { nvidia }) {
  return gpus.length > 0 && nvidia.every(({ pciBus }) => gpus.some(gpu => gpu.pciBus === pciBus));
}

export async function getGpus() {
  const devices = await readDevices();
  const deviceKey = [
    ...devices.nvidia.map(({ pciBus }) => pciBus),
    ...devices.drm.map(({ busAddress }) => busAddress),
  ].join();

  if (deviceKey === knownDevices && Date.now() < retryAt) {
    return controllers.map(gpu => withMeasures(gpu, devices));
  }

  const gpus = await si.gpu();

  controllers = gpus.map(getStaticInfo);
  knownDevices = deviceKey;
  retryAt = isComplete(gpus, devices) ? Infinity : Date.now() + RETRY_DELAY;
  return gpus;
}
