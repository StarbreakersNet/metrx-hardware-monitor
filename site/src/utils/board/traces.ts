import * as THREE from "three";

export type Point = [x: number, z: number];

export interface Trace {
  points: Point[];
  /** Quelle charge la fait briller : 0 tout le reste, 1 la mémoire, 2 la carte graphique */
  load: 0 | 1 | 2;
}

const TRACE_WIDTH = 0.13;

/** Va d'un point à l'autre avec un seul pli à 45 degrés, comme sur un circuit. */
export function bend([x0, z0]: Point, [x1, z1]: Point, firstPart: number, isVertical = false) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const diagonal = Math.min(Math.abs(dx), Math.abs(dz));
  const stepX = Math.sign(dx) * diagonal;
  const stepZ = Math.sign(dz) * diagonal;
  if (isVertical) {
    const run = Math.sign(dz) * (Math.abs(dz) - diagonal) * firstPart;
    const middle = z0 + run + stepZ;
    const points: Point[] = [
      [x0, z0],
      [x0, z0 + run],
      [x0 + stepX, middle],
      [x1, middle],
      [x1, z1],
    ];
    return points;
  }
  const run = Math.sign(dx) * (Math.abs(dx) - diagonal) * firstPart;
  const middle = x0 + run + stepX;
  const points: Point[] = [
    [x0, z0],
    [x0 + run, z0],
    [middle, z0 + stepZ],
    [middle, z1],
    [x1, z1],
  ];
  return points;
}

function withoutRepeats(points: Point[]) {
  return points
    .filter(
      ([x, z], index) =>
        !index || Math.hypot(x - points[index - 1][0], z - points[index - 1][1]) > 1e-4
    )
    .map(([x, z]) => new THREE.Vector2(x, z));
}

/** Un ruban plat par piste, avec la distance parcourue pour y faire courir la lumière. */
export function traceRibbons(traces: Trace[]) {
  const positions: number[] = [];
  const distances: number[] = [];
  const seeds: number[] = [];
  const loads: number[] = [];
  const indices: number[] = [];

  for (const { points, load } of traces) {
    const path = withoutRepeats(points);
    const seed = Math.random() * 40;
    const first = positions.length / 3;
    let distance = 0;
    path.forEach((point, index) => {
      const before = path[Math.max(0, index - 1)];
      const after = path[Math.min(path.length - 1, index + 1)];
      const arriving = (index ? point.clone().sub(before) : after.clone().sub(point)).normalize();
      const leaving = index < path.length - 1 ? after.clone().sub(point).normalize() : arriving;
      const normal = new THREE.Vector2(
        -(arriving.y + leaving.y),
        arriving.x + leaving.x
      ).normalize();
      // Le ruban s'élargit dans les plis pour garder la même épaisseur
      const miter = Math.max(0.4, normal.x * -arriving.y + normal.y * arriving.x);
      const half = TRACE_WIDTH / 2 / miter;
      distance += index ? point.distanceTo(before) : 0;
      for (const side of [1, -1]) {
        positions.push(point.x + normal.x * half * side, 0, point.y + normal.y * half * side);
        distances.push(distance);
        seeds.push(seed);
        loads.push(load);
      }
      if (index) {
        const corner = first + index * 2;
        indices.push(corner - 2, corner - 1, corner, corner - 1, corner + 1, corner);
      }
    });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("aDistance", new THREE.Float32BufferAttribute(distances, 1));
  geometry.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 1));
  geometry.setAttribute("aLoad", new THREE.Float32BufferAttribute(loads, 1));
  geometry.setIndex(indices);
  return geometry;
}
