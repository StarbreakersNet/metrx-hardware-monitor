import { curveOf } from "@/utils/dashboard/curve";
import { clamp, ease, mix } from "@/utils/math";

export type TileKey =
  | "cpuTemperature"
  | "gpuTemperature"
  | "memory"
  | "cpuUsage"
  | "gpuUsage"
  | "gpuFan"
  | "videoMemory"
  | "gpuPower"
  | "cpuClock"
  | "gpuClock";

export type SampleUnit = "°C" | "%" | "W" | "GHz" | "gigabytes";
export type Level = "normal" | "warning" | "danger";

interface Sample {
  unit: SampleUnit;
  max: number;
  decimals: number;
  /** Au repos, en jeu, pendant un calcul */
  values: [number, number, number];
  noise: number;
  thresholds?: { warning: number; danger: number };
}

export const SAMPLES: Record<TileKey, Sample> = {
  cpuTemperature: {
    unit: "°C",
    max: 100,
    decimals: 0,
    values: [41, 66, 84],
    noise: 1.6,
    thresholds: { warning: 76, danger: 90 },
  },
  gpuTemperature: {
    unit: "°C",
    max: 100,
    decimals: 0,
    values: [38, 77, 47],
    noise: 1.2,
    thresholds: { warning: 74, danger: 86 },
  },
  memory: { unit: "gigabytes", max: 32, decimals: 1, values: [7.2, 14.8, 19.6], noise: 0.2 },
  cpuUsage: {
    unit: "%",
    max: 100,
    decimals: 0,
    values: [6, 38, 95],
    noise: 6,
    thresholds: { warning: 90, danger: 101 },
  },
  gpuUsage: {
    unit: "%",
    max: 100,
    decimals: 0,
    values: [3, 95, 7],
    noise: 3,
    thresholds: { warning: 99, danger: 101 },
  },
  gpuFan: { unit: "%", max: 100, decimals: 0, values: [0, 62, 22], noise: 1.4 },
  videoMemory: { unit: "gigabytes", max: 32, decimals: 1, values: [1.1, 9.6, 1.6], noise: 0.15 },
  gpuPower: { unit: "W", max: 300, decimals: 0, values: [14, 212, 28], noise: 12 },
  cpuClock: { unit: "GHz", max: 5.5, decimals: 2, values: [1.4, 4.6, 4.9], noise: 0.25 },
  gpuClock: { unit: "GHz", max: 3, decimals: 2, values: [0.4, 2.5, 0.6], noise: 0.12 },
};

export const TILE_KEYS = Object.keys(SAMPLES) as TileKey[];

const CYCLE_SECONDS = 42;

function wobble(rank: number, time: number) {
  return (
    Math.sin(time * (0.9 + rank * 0.13) + rank) * 0.6 +
    Math.sin(time * (2.3 - rank * 0.09) + rank * 2) * 0.4
  );
}

/** Une mesure d'exemple, qui passe du repos au jeu puis au calcul. */
export function sampleAt(key: TileKey, time: number) {
  const { values, noise, max, unit } = SAMPLES[key];
  const phase = (((time % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS) / (CYCLE_SECONDS / 3);
  const step = Math.floor(phase);
  // Une température suit la charge avec du retard
  const duration = unit === "°C" ? 0.38 : 0.16;
  const base = mix(values[step], values[(step + 1) % 3], ease((phase - step - 0.62) / duration));
  const isStopped = base < 1;
  const tremor = isStopped ? 0 : wobble(TILE_KEYS.indexOf(key) + 1, time) * noise;
  return clamp(base + tremor, 0, max);
}

export function levelOf(key: TileKey, value: number): Level {
  const { thresholds } = SAMPLES[key];
  if (thresholds && value >= thresholds.danger) {
    return "danger";
  }
  return thresholds && value >= thresholds.warning ? "warning" : "normal";
}

export function sampleCurve(key: TileKey, time: number) {
  return curveOf(moment => sampleAt(key, moment), { top: SAMPLES[key].max, time });
}
