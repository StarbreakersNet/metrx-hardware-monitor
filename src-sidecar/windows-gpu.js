/**
 * GPU sous Windows.
 *
 * À chaque appel, `si.gpu()` relit des infos qui ne changent pas (modèle, VRAM, adresse PCI). Cette
 * dernière passe par `Get-PnpDevice`, qui occupe WmiPrvSE environ 0,7 s : à une lecture par seconde,
 * c'est plus d'un demi-cœur en permanence. Ces infos sont donc gardées en mémoire, et seules les
 * mesures sont relues. Elles viennent toutes de nvidia-smi : systeminformation n'en remonte aucune
 * pour les autres GPU.
 */
import * as si from "systeminformation";
import { mergeControllerNvidia, nvidiaDevices } from "systeminformation/common/nvidia";

export const isWindows = process.platform === "win32";

/** La liste est tout de même relue de temps en temps : GPU externe branché, pilote mis à jour… */
const MAX_AGE = 10 * 60 * 1000;

const MEASURES = [
  "fanSpeed",
  "memoryUsed",
  "memoryFree",
  "utilizationGpu",
  "utilizationMemory",
  "temperatureGpu",
  "temperatureMemory",
  "powerDraw",
  "clockCore",
  "clockMemory",
];

let controllers = [];
let readAt = 0;
let knownDevices = null;

/** Sans ses mesures : une valeur que nvidia-smi ne donne plus ne doit pas rester affichée */
function withoutMeasures(controller) {
  return Object.fromEntries(Object.entries(controller).filter(([key]) => !MEASURES.includes(key)));
}

export async function getWindowsGpu() {
  const devices = await nvidiaDevices();
  const deviceKey = devices.map(({ pciBus }) => pciBus).join();
  // Un GPU NVIDIA qui apparaît ou disparaît de nvidia-smi fait relire la liste tout de suite
  const isStale = deviceKey !== knownDevices || Date.now() - readAt > MAX_AGE;

  if (!controllers.length || isStale) {
    const fresh = await si.gpu();

    controllers = fresh.map(withoutMeasures);
    readAt = Date.now();
    knownDevices = deviceKey;
    return fresh;
  }

  return controllers.map(controller => {
    const device = devices.find(({ pciBus }) => pciBus === controller.pciBus);

    return device ? mergeControllerNvidia({ ...controller }, device) : controller;
  });
}
