import { useUserStore } from "@/stores/user";

/**
 * Couleurs par défaut des autres Metrx, dans le même ordre pour les deux thèmes. Choisies pour
 * rester distinctes entre elles et loin des couleurs d'état (vert, orange, rouge).
 */
const PALETTES = {
  dark: ["#9c6bff", "#0486d3", "#ee00d2", "#b479a0", "#a6a1fd", "#60ceef", "#eba6c6"],
  light: ["#614afc", "#164781", "#ad1ac9", "#7d0563", "#5100b7", "#2e7b9c", "#894d6a"],
};

/** 31 et les sept couleurs sont premiers entre eux : PC-1 et PC-2 tombent sur deux couleurs */
function getHash(text) {
  return [...text].reduce((hash, char) => (hash * 31 + char.codePointAt(0)) >>> 0, 0);
}

/** Couleur de chaque autre Metrx : tirée de son nom, sauf si l'utilisateur en a choisi une */
export function useMachineColors() {
  const user = useUserStore();

  function getPalette() {
    return PALETTES[user.currentTheme] ?? PALETTES.light;
  }

  function getColor({ id, name }) {
    const palette = getPalette();

    return user.settings.machinesColors[id] ?? palette[getHash(name) % palette.length];
  }

  function setColor({ id }, color) {
    user.settings.machinesColors[id] = color;
  }

  function hasCustomColor({ id }) {
    return id in user.settings.machinesColors;
  }

  function resetColor({ id }) {
    delete user.settings.machinesColors[id];
  }

  return { getPalette, getColor, setColor, hasCustomColor, resetColor };
}
