import { clamp } from "@/utils/math";

/** Le dessin de la puce, sur la grille de 64 de son logo. */
export type Gaze = [x: number, y: number];

export interface Pin {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PIN_PLACES = [15.5, 28.5, 41.5];
const REVERSED_PLACES = [...PIN_PLACES].reverse();
const EYE_LEFT = 18;
const EYE_WIDTH = 28;
const BODY =
  "M19.5 8h25a11.5 11.5 0 0 1 11.5 11.5v25a11.5 11.5 0 0 1-11.5 11.5h-25a11.5 11.5 0 0 1-11.5-11.5v-25a11.5 11.5 0 0 1 11.5-11.5z";

/** Dans le sens des aiguilles d'une montre, depuis le haut à gauche. */
export const PINS: Pin[] = [
  ...PIN_PLACES.map(x => ({ x, y: 0, width: 7, height: 10 })),
  ...PIN_PLACES.map(y => ({ x: 54, y, width: 10, height: 7 })),
  ...REVERSED_PLACES.map(x => ({ x, y: 54, width: 7, height: 10 })),
  ...REVERSED_PLACES.map(y => ({ x: 0, y, width: 10, height: 7 })),
];

/** L'ouverture de l'œil. `lid` : 0 grand ouvert, 1 fermé. */
export function eyeOpening(lid: number) {
  const height = EYE_WIDTH * (1 - lid * 0.86);
  return { height, top: EYE_LEFT + (EYE_WIDTH - height) * 0.6, radius: Math.min(8, height / 2) };
}

export function chipPath(lid: number) {
  const { height, top, radius: r } = eyeOpening(lid);
  const h = EYE_WIDTH - 2 * r;
  const v = height - 2 * r;
  return `${BODY}M${EYE_LEFT + r} ${top}h${h}a${r} ${r} 0 0 1 ${r} ${r}v${v}a${r} ${r} 0 0 1-${r} ${r}h-${h}a${r} ${r} 0 0 1-${r}-${r}v-${v}a${r} ${r} 0 0 1 ${r}-${r}z`;
}

export function pupilRect([x, y]: Gaze, lid: number) {
  const { height, top } = eyeOpening(lid);
  const size = Math.min(10, height * 0.62);
  const room = Math.max(0, height / 2 - size / 2 - 1.5);
  return {
    x: 32 - size / 2 + clamp(x, -1, 1) * 7,
    y: top + height / 2 - size / 2 + clamp(y, -1, 1) * room,
    width: size,
    height: size,
    rx: size * 0.32,
  };
}

/** Le regard d'un œil vers un point de la fenêtre. */
export function gazeToward(element: Element, x: number, y: number): Gaze {
  const { left, top, width, height } = element.getBoundingClientRect();
  const dx = x - left - width / 2;
  const dy = y - top - height / 2;
  const distance = Math.hypot(dx, dy) || 1;
  const strength = Math.min(1, distance / (width * 0.9));
  return [(dx / distance) * strength, (dy / distance) * strength];
}
