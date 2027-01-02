/** Divisible par 2, 3 et 4 : une rangée se partage toujours en parts égales. */
export const TRACKS = 12;

/**
 * Le nombre de pistes de chaque tuile, sans case vide : comme dans l'app, une rangée incomplète
 * s'étire sur toute la largeur.
 */
export function spansOf(widths: number[], columns: number) {
  const rows: number[][] = [];
  let free = 0;
  for (const wanted of widths) {
    const width = Math.min(wanted, columns);
    if (width > free) {
      rows.push([]);
      free = columns;
    }
    rows.at(-1)!.push(width);
    free -= width;
  }
  return rows.flatMap(row => {
    const total = row.reduce((sum, width) => sum + width, 0);
    return row.map(width => (width * TRACKS) / total);
  });
}
