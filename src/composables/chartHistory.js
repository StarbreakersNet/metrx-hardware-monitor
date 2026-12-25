/**
 * Points déjà tracés de chaque tuile, du plus récent au plus ancien : une tuile fusionnée,
 * défusionnée ou réaffichée reprend sa courbe au lieu de repartir de zéro.
 */
const histories = new Map();

/** Copie des points connus de la tuile `id` (vide si elle n'a encore rien tracé) */
export function getChartHistory(id) {
  return [...(histories.get(id) ?? [])];
}

/** `points` : le tableau que la tuile continue de remplir */
export function setChartHistory(id, points) {
  histories.set(id, points);
}
