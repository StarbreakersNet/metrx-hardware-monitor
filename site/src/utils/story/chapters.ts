import type { Gaze } from "@/utils/chip";
import type { Hue } from "@/utils/story/palettes";

/** Cadrage de la caméra. `offsetX` et `offsetY` décalent le sujet dans l'image, 0 étant le centre. */
export interface View {
  x: number;
  z: number;
  distance: number;
  /** Depuis la verticale */
  tilt: number;
  turn: number;
  offsetX: number;
  offsetY: number;
  /** Largeur de scène à garder visible : la caméra recule sur un écran étroit */
  span: number;
}

interface Chapter {
  hue: Hue;
  view: View;
  lid: number;
  gaze: Gaze;
  /** Activité des pistes : tout le reste, vers la mémoire, vers la carte graphique */
  loads: [number, number, number];
  hotAir: number;
  /** D'où part la vague qui amène la couleur du chapitre */
  waveCenter?: [x: number, z: number];
}

export const PLACES = {
  chip: [0, 0],
  memory: [9.2, 0],
  gpu: [0.5, 13.5],
} satisfies Record<string, [number, number]>;

const DEGREE = Math.PI / 180;

/** L'accueil, puis les sept chapitres. */
export const CHAPTERS: Chapter[] = [
  {
    hue: "night",
    view: {
      x: 0,
      z: 0,
      distance: 23,
      tilt: 32 * DEGREE,
      turn: -22 * DEGREE,
      offsetX: 0.225,
      offsetY: -0.03,
      span: 9,
    },
    lid: 0.4,
    gaze: [0.5, 0.4],
    loads: [0.14, 0.05, 0.05],
    hotAir: 0,
  },
  {
    hue: "night",
    view: {
      x: 1,
      z: 6,
      distance: 58,
      tilt: 40 * DEGREE,
      turn: 26 * DEGREE,
      offsetX: 0.1,
      offsetY: -0.1,
      span: 27,
    },
    lid: 0.6,
    gaze: [0.2, 0.6],
    loads: [0.12, 0.05, 0.05],
    hotAir: 0,
  },
  {
    hue: "live",
    view: {
      x: 0.4,
      z: 0.4,
      distance: 25,
      tilt: 24 * DEGREE,
      turn: -14 * DEGREE,
      offsetX: 0.12,
      offsetY: -0.13,
      span: 9,
    },
    lid: 0,
    gaze: [0, 0.1],
    loads: [0.8, 0.7, 0.8],
    hotAir: 0,
    waveCenter: PLACES.chip,
  },
  {
    hue: "aqua",
    view: {
      x: 8.2,
      z: -0.4,
      distance: 29,
      tilt: 55 * DEGREE,
      turn: -54 * DEGREE,
      offsetX: 0.22,
      offsetY: -0.12,
      span: 13,
    },
    lid: 0.05,
    gaze: [1, 0.1],
    loads: [0.5, 1, 0.5],
    hotAir: 0,
    waveCenter: PLACES.memory,
  },
  {
    hue: "warm",
    view: {
      x: 0.5,
      z: 13,
      distance: 41,
      tilt: 46 * DEGREE,
      turn: 24 * DEGREE,
      offsetX: 0.06,
      offsetY: -0.13,
      span: 22,
    },
    lid: 0.1,
    gaze: [0.1, 1],
    loads: [0.4, 0.5, 1],
    hotAir: 0.7,
    waveCenter: PLACES.gpu,
  },
  {
    hue: "hot",
    view: {
      x: 5.4,
      z: 13.6,
      distance: 24,
      tilt: 36 * DEGREE,
      turn: 38 * DEGREE,
      offsetX: 0.12,
      offsetY: -0.13,
      span: 9,
    },
    lid: 0,
    gaze: [0.5, 1],
    loads: [0.4, 0.5, 1],
    hotAir: 1,
    waveCenter: [6.6, 13.5],
  },
  {
    hue: "calm",
    view: {
      x: 1,
      z: 6,
      distance: 60,
      tilt: 38 * DEGREE,
      turn: -28 * DEGREE,
      offsetX: 0.21,
      offsetY: -0.15,
      span: 27,
    },
    lid: 0.4,
    gaze: [0.3, 0.5],
    loads: [0.14, 0.1, 0.1],
    hotAir: 0,
    waveCenter: PLACES.chip,
  },
  {
    hue: "paper",
    view: { x: 0, z: 3, distance: 74, tilt: DEGREE, turn: 0, offsetX: 0, offsetY: -0.1, span: 30 },
    lid: 0.1,
    gaze: [0, 0],
    loads: [0.1, 0.1, 0.1],
    hotAir: 0,
    waveCenter: PLACES.chip,
  },
];

export const LAST_CHAPTER = CHAPTERS.length - 1;
