import { clamp, ease, mix } from "@/utils/math";
import { CHAPTERS, LAST_CHAPTER } from "@/utils/story/chapters";

/** Les mesures de la machine pendant la soirée que raconte l'histoire. */
export type EveningKey =
  "cpuTemperature" | "cpuUsage" | "gpuTemperature" | "gpuUsage" | "gpuFan" | "memory";

interface EveningReading {
  /** Une valeur par chapitre */
  values: number[];
  noise: number;
  max: number;
  /** Bas et haut de sa petite courbe */
  range: [number, number];
}

export const EVENING: Record<EveningKey, EveningReading> = {
  cpuTemperature: {
    values: [41, 41, 64, 68, 70, 72, 49, 45],
    noise: 1.6,
    max: 100,
    range: [32, 80],
  },
  cpuUsage: { values: [6, 5, 58, 46, 40, 42, 8, 6], noise: 7, max: 100, range: [0, 70] },
  gpuTemperature: {
    values: [38, 38, 47, 60, 74, 83, 53, 46],
    noise: 0.9,
    max: 100,
    range: [32, 90],
  },
  gpuUsage: { values: [3, 2, 60, 88, 97, 98, 6, 4], noise: 3, max: 100, range: [0, 105] },
  gpuFan: { values: [0, 0, 12, 34, 66, 78, 26, 14], noise: 0.8, max: 100, range: [0, 90] },
  memory: {
    values: [7.2, 7.2, 8.8, 14.1, 14.8, 14.9, 7.8, 7.4],
    noise: 0.12,
    max: 32,
    range: [4, 17],
  },
};

const PHASES: Record<EveningKey, number> = {
  cpuTemperature: 5,
  cpuUsage: 5.4,
  gpuTemperature: 10,
  gpuUsage: 10.4,
  gpuFan: 7,
  memory: 7.6,
};

export function chapterAt(progress: number) {
  return Math.min(LAST_CHAPTER - 1, Math.floor(progress));
}

/** Valeur entre deux chapitres. */
export function along(values: number[], progress: number) {
  const index = chapterAt(progress);
  return mix(values[index], values[index + 1], ease(progress - index));
}

export function alongChapters(
  pick: (chapter: (typeof CHAPTERS)[number]) => number,
  progress: number
) {
  return along(CHAPTERS.map(pick), progress);
}

function wobble(key: EveningKey, x: number) {
  const phase = PHASES[key];
  return (
    Math.sin(x * (1.7 + phase * 0.11) + phase) * 0.55 +
    Math.sin(x * (4.3 - phase * 0.1) + phase * 2) * 0.45
  );
}

export function readEvening(key: EveningKey, progress: number, time: number) {
  const { values, noise, max } = EVENING[key];
  const base = along(values, progress);
  // Un ventilateur arrêté ne tremble pas
  const isStopped = key === "gpuFan" && base < 1;
  return clamp(base + (isStopped ? 0 : wobble(key, progress * 9 + time * 0.9) * noise), 0, max);
}

const CURVE_POINTS = 36;

/** La petite courbe d'une carte, dans un dessin de 100 sur 34. */
export function eveningCurve(key: EveningKey, progress: number, time: number) {
  const [low, high] = EVENING[key].range;
  let path = "";
  for (let point = 0; point <= CURVE_POINTS; point += 1) {
    const age = 1 - point / CURVE_POINTS;
    const value = readEvening(key, Math.max(0, progress - age * 1.15), time - age * 5);
    const y = 32 - ((value - low) / (high - low)) * 30;
    path += `${point ? "L" : "M"}${((1 - age) * 100).toFixed(1)} ${y.toFixed(1)}`;
  }
  return path;
}
