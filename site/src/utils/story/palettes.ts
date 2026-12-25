/** Les couleurs de l'histoire suivent la température. `text`, `soft` et `card` servent au HTML posé dessus. */
export type Hue = "night" | "live" | "aqua" | "warm" | "hot" | "calm" | "paper";

export interface Palette {
  ground: string;
  block: string;
  raised: string;
  solid: string;
  light: string;
  chip: string;
  hole: string;
  pupil: string;
  trace: string;
  pulse: string;
  cell: string;
  litCell: string;
  edge: string;
  text: string;
  soft: string;
  card: string;
  accent: string;
}

export const PALETTES: Record<Hue, Palette> = {
  night: {
    ground: "#0b2025",
    block: "#12313a",
    raised: "#1a424c",
    solid: "#0f2a32",
    light: "#2e6a75",
    chip: "#2bdddd",
    hole: "#04211f",
    pupil: "#ffffff",
    trace: "#17414a",
    pulse: "#2bdddd",
    cell: "#1c4a54",
    litCell: "#2bdddd",
    edge: "#2bdddd",
    text: "#eef6f6",
    soft: "#b4cbcf",
    card: "#143139",
    accent: "#2bdddd",
  },
  live: {
    ground: "#2bdddd",
    block: "#1fc3c6",
    raised: "#7ff0ec",
    solid: "#05363a",
    light: "#e6fffd",
    chip: "#04282b",
    hole: "#c4fbf7",
    pupil: "#04282b",
    trace: "#12b4b9",
    pulse: "#ffffff",
    cell: "#0d565b",
    litCell: "#ffffff",
    edge: "#ffffff",
    text: "#04211f",
    soft: "#04302f",
    card: "#ffffff",
    accent: "#04211f",
  },
  aqua: {
    ground: "#c2f3ef",
    block: "#a3e6e1",
    raised: "#f2fffe",
    solid: "#0a5c63",
    light: "#ffffff",
    chip: "#06343a",
    hole: "#c2f3ef",
    pupil: "#06343a",
    trace: "#93dcd7",
    pulse: "#007a80",
    cell: "#0f747b",
    litCell: "#2bdddd",
    edge: "#ffffff",
    text: "#062b2e",
    soft: "#16474b",
    card: "#ffffff",
    accent: "#062b2e",
  },
  warm: {
    ground: "#ffc65c",
    block: "#f5b13f",
    raised: "#ffe0a3",
    solid: "#3a2408",
    light: "#fff3d6",
    chip: "#3a2408",
    hole: "#ffe9bd",
    pupil: "#3a2408",
    trace: "#f0a930",
    pulse: "#ffffff",
    cell: "#6b4716",
    litCell: "#fff3d6",
    edge: "#ffffff",
    text: "#2b1a04",
    soft: "#4a2f0b",
    card: "#fff8ea",
    accent: "#2b1a04",
  },
  hot: {
    ground: "#c81e1e",
    block: "#b01515",
    raised: "#e24a40",
    solid: "#3d0707",
    light: "#ffd7cc",
    chip: "#3d0707",
    hole: "#ffd7cc",
    pupil: "#3d0707",
    trace: "#ac1212",
    pulse: "#ffd7cc",
    cell: "#6b1010",
    litCell: "#ffd7cc",
    edge: "#ffe2d6",
    text: "#ffffff",
    soft: "#ffffff",
    card: "#fff4f1",
    accent: "#ffffff",
  },
  calm: {
    ground: "#dcefee",
    block: "#c9e3e2",
    raised: "#ffffff",
    solid: "#1c5c63",
    light: "#ffffff",
    chip: "#007a80",
    hole: "#eff9f8",
    pupil: "#007a80",
    trace: "#bcdbda",
    pulse: "#007a80",
    cell: "#2f7d84",
    litCell: "#2bdddd",
    edge: "#ffffff",
    text: "#0e1b1e",
    soft: "#3c5358",
    card: "#ffffff",
    accent: "#007a80",
  },
  paper: {
    ground: "#eff4f4",
    block: "#e2ecec",
    raised: "#ffffff",
    solid: "#cfe0e1",
    light: "#ffffff",
    chip: "#007a80",
    hole: "#eff4f4",
    pupil: "#007a80",
    trace: "#dbe7e7",
    pulse: "#9ccdcf",
    cell: "#c4dcdd",
    litCell: "#8fd6d6",
    edge: "#ffffff",
    text: "#0e1b1e",
    soft: "#50646a",
    card: "#ffffff",
    accent: "#007a80",
  },
};
