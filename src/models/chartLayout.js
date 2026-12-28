/**
 * Disposition des tuiles de l'accueil : la place de chacune dans la grille, selon l'ordre et la
 * taille choisis par l'utilisateur.
 *
 * Aucune case ne reste vide : une rangée incomplète s'étire sur toute la largeur, et un trou laissé
 * à côté d'une grande tuile revient à l'une de ses voisines.
 */
export const TILE_GAP = 12;
export const TILE_MAX_ROWS = 4;

const TILE_MIN_WIDTH = 250;

/**
 * Mode dashboard : tailles minimales d'une case (px), de la plus confortable à la plus serrée. Des
 * colonnes s'ajoutent à celles choisies quand les rangées deviennent trop basses.
 * La tuile perd dans l'ordre ses statistiques, sa courbe puis son titre (voir ChartLine.vue).
 */
const DASHBOARD_CELLS = [
  { width: TILE_MIN_WIDTH, height: 116 },
  { width: 200, height: 92 },
  { width: 170, height: 48 },
  { width: 120, height: 48 },
];

export function getTileSize(chartsSizes, id) {
  return { columns: 1, rows: 1, ...chartsSizes[id] };
}

function getFittingColumns(width, minWidth) {
  return Math.max(1, Math.floor((width + TILE_GAP) / (minWidth + TILE_GAP)));
}

function overlaps(tile, other) {
  return (
    tile.column < other.column + other.columns &&
    other.column < tile.column + tile.columns &&
    tile.row < other.row + other.rows &&
    other.row < tile.row + tile.rows
  );
}

/** Place les tuiles l'une après l'autre, sans jamais revenir en arrière : l'ordre reste lisible */
function placeTiles(tiles, columnCount) {
  const placed = [];
  let row = 0;
  let column = 0;

  tiles.forEach(({ id, columns, rows }) => {
    const tile = { id, row, column, columns: Math.min(columns, columnCount), rows };

    while (
      tile.column + tile.columns > columnCount ||
      placed.some(other => overlaps(tile, other))
    ) {
      tile.column++;
      if (tile.column + tile.columns > columnCount) {
        tile.column = 0;
        tile.row++;
      }
    }
    placed.push(tile);
    row = tile.row;
    column = tile.column + tile.columns;
  });

  return placed;
}

/** Groupes de rangées qu'aucune tuile ne chevauche */
function getBands(placed) {
  const bands = [];

  [...placed]
    .sort((a, b) => a.row - b.row)
    .forEach(tile => {
      const band = bands.at(-1);
      const end = tile.row + tile.rows;

      if (band && tile.row < band.end) {
        band.tiles.push(tile);
        band.end = Math.max(band.end, end);
      } else {
        bands.push({ tiles: [tile], start: tile.row, end });
      }
    });

  return bands.map(band => ({
    ...band,
    columns: Math.max(...band.tiles.map(tile => tile.column + tile.columns)),
  }));
}

function fillHoles({ tiles, start, end, columns }) {
  const growths = [
    tile => ({ ...tile, columns: tile.columns + 1 }),
    tile => ({ ...tile, rows: tile.rows + 1 }),
    tile => ({ ...tile, column: tile.column - 1, columns: tile.columns + 1 }),
    tile => ({ ...tile, row: tile.row - 1, rows: tile.rows + 1 }),
  ];

  function isFree(grown, tile) {
    return (
      grown.column >= 0 &&
      grown.column + grown.columns <= columns &&
      grown.row >= start &&
      grown.row + grown.rows <= end &&
      !tiles.some(other => other !== tile && overlaps(grown, other))
    );
  }

  growths.forEach(grow => {
    tiles.forEach(tile => {
      while (isFree(grow(tile), tile)) {
        Object.assign(tile, grow(tile));
      }
    });
  });
}

function getCommonMultiple(a, b) {
  let [divisor, rest] = [a, b];

  while (rest) {
    [divisor, rest] = [rest, divisor % rest];
  }
  return (a / divisor) * b;
}

/**
 * Les rangées n'ont pas toutes le même nombre de colonnes (trois tuiles puis deux) : la grille est
 * découpée en `tracks` pistes, un multiple commun, pour que chacune se partage en parts égales.
 */
function getLayout(tiles, columnCount) {
  const placed = placeTiles(tiles, columnCount);
  const bands = getBands(placed);
  const tracks = bands.map(band => band.columns).reduce(getCommonMultiple, 1);
  const areas = {};

  bands.forEach(band => {
    const scale = tracks / band.columns;

    fillHoles(band);
    band.tiles.forEach(({ id, row, column, columns, rows }) => {
      areas[id] = `${row + 1} / ${column * scale + 1} / span ${rows} / span ${columns * scale}`;
    });
  });

  return { columns: columnCount, rows: bands.at(-1)?.end ?? 0, tracks, areas };
}

/**
 * @param {{ id: string, columns: number, rows: number }[]} tiles dans l'ordre d'affichage
 * @param {{ columns: number, width: number, height?: number }} options colonnes choisies et place
 * disponible (px). Avec `height`, toutes les rangées doivent y tenir (mode dashboard)
 */
export function getChartLayout(tiles, { columns, width, height }) {
  const base = Math.min(columns, getFittingColumns(width, TILE_MIN_WIDTH));

  if (!height) {
    return getLayout(tiles, base);
  }

  let best = null;

  for (const cell of DASHBOARD_CELLS) {
    const maxColumns = Math.max(base, getFittingColumns(width, cell.width));

    for (let count = base; count <= maxColumns; count++) {
      const layout = getLayout(tiles, count);

      if ((height + TILE_GAP) / layout.rows - TILE_GAP >= cell.height) {
        return layout;
      }
      if (!best || layout.rows < best.rows) {
        best = layout;
      }
    }
  }

  return best;
}
