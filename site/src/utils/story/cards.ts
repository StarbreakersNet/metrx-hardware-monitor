import type { EveningKey } from "@/utils/story/evening";

type Shift = [x: number, y: number];

interface StoryCard {
  key: EveningKey;
  unit: "°C" | "%" | "gigabytes";
  /** Le point de la carte mère auquel elle est reliée */
  anchor: [x: number, y: number, z: number];
  /** Décalage depuis ce point, pour chaque chapitre où elle apparaît */
  shifts: Record<number, Shift>;
  /** Les mêmes sur un écran étroit */
  narrowShifts: Record<number, Shift>;
  /** Sa place dans la fenêtre à la fin */
  place: number;
}

export const STORY_CARDS: StoryCard[] = [
  {
    key: "cpuTemperature",
    unit: "°C",
    anchor: [0, 1.3, -1.8],
    shifts: { 1: [-250, -96], 2: [190, -70], 6: [-300, -70] },
    narrowShifts: { 1: [-104, -78], 2: [34, -150], 6: [-104, -78] },
    place: 0,
  },
  {
    key: "memory",
    unit: "gigabytes",
    anchor: [9.2, 2.8, -1],
    shifts: { 1: [110, -90], 3: [170, -120], 6: [96, -76] },
    narrowShifts: { 1: [10, -84], 3: [20, -92], 6: [10, -84] },
    place: 2,
  },
  {
    key: "gpuTemperature",
    unit: "°C",
    anchor: [6.6, 2.4, 13.5],
    shifts: { 1: [130, -70], 5: [170, -150], 6: [40, 96] },
    narrowShifts: { 1: [-20, 34], 5: [-30, -118], 6: [-20, 34] },
    place: 4,
  },
  {
    key: "cpuUsage",
    unit: "%",
    anchor: [-2, 1.3, 1.8],
    shifts: { 2: [-450, -90] },
    narrowShifts: { 2: [-130, 60] },
    place: 1,
  },
  {
    key: "gpuUsage",
    unit: "%",
    anchor: [-5.6, 2.4, 13.5],
    shifts: { 4: [-350, -100] },
    narrowShifts: { 4: [-40, -108] },
    place: 5,
  },
  {
    key: "gpuFan",
    unit: "%",
    anchor: [6.6, 2.4, 13.5],
    shifts: { 4: [150, -90] },
    narrowShifts: { 4: [-40, -100] },
    place: 3,
  },
];
