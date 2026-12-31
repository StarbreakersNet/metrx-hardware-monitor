export const CURVE_HEIGHT = 84;

const CURVE_SECONDS = 26;
const CURVE_POINTS = 44;

export interface Curve {
  path: string;
  min: number;
  average: number;
  max: number;
  /** La dernière valeur, de 0 à 1 sur l'échelle du graphique */
  ratio: number;
}

interface CurveOptions {
  top: number;
  time: number;
  /** Où s'arrête la courbe, de 0 à 1 : une machine éteinte n'envoie plus rien */
  end?: number;
}

export function curveOf(
  valueAt: (time: number) => number,
  { top, time, end = 1 }: CurveOptions
): Curve {
  const values = Array.from({ length: CURVE_POINTS + 1 }, (_, point) =>
    valueAt(time - (1 - point / CURVE_POINTS) * CURVE_SECONDS * end)
  );
  const path = values
    .map((value, point) => {
      const x = (point / CURVE_POINTS) * end * 100;
      const y = CURVE_HEIGHT - 3 - (value / top) * (CURVE_HEIGHT - 6);
      return `${point ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
  return {
    path,
    min: Math.min(...values),
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
    max: Math.max(...values),
    ratio: values[CURVE_POINTS] / top,
  };
}
