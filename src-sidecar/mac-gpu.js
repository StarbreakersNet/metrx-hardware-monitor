/**
 * GPU des Mac Apple Silicon.
 *
 * `si.gpu()` lance `system_profiler` à chaque appel, pour des infos qui ne changent pas (le GPU est
 * intégré à la puce) : elles ne sont lues qu'une fois. La température, seule mesure remontée, vient
 * de macos-smc, comme dans systeminformation.
 */
import * as si from "systeminformation";

export const isAppleSilicon = process.platform === "darwin" && process.arch === "arm64";

let controllers = null;

function readTemperature() {
  try {
    // Module natif optionnel (voir build.js) : absent, la température n'est pas remontée
    const max = require("macos-smc").temperatures()?.gpu?.max;

    return typeof max === "number" ? Math.round(max * 100) / 100 : undefined;
  } catch {
    return undefined;
  }
}

export async function getMacGpu() {
  if (!controllers?.length) {
    controllers = await si.gpu();
  }

  const temperatureGpu = readTemperature();

  return controllers.map(controller =>
    controller.bus === "Built-In" ? { ...controller, temperatureGpu } : controller
  );
}
