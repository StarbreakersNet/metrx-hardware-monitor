export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function mix(from: number, to: number, ratio: number) {
  return from + (to - from) * ratio;
}

/** Part douce au début et à la fin, de 0 à 1. */
export function ease(ratio: number) {
  const bounded = clamp(ratio);
  return bounded * bounded * (3 - 2 * bounded);
}

/** Part du chemin à faire pendant `seconds` pour rejoindre une cible, quel que soit le nombre d'images par seconde. */
export function approach(seconds: number, speed: number) {
  return 1 - Math.exp(-seconds * speed);
}
