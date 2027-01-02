import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { eyeOpening } from "@/utils/chip";

/** Taille d'une unité du logo dans la scène. */
export const LOGO_UNIT = 0.1;

const PIN_PLACES = [15.5, 28.5, 41.5];

export function fromLogo(value: number) {
  return (value - 32) * LOGO_UNIT;
}

function traceRoundRect<T extends THREE.Path>(
  path: T,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.absarc(x + width - r, y + r, r, -Math.PI / 2, 0);
  path.lineTo(x + width, y + height - r);
  path.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2);
  path.lineTo(x + r, y + height);
  path.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI);
  path.lineTo(x, y + r);
  path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return path;
}

export function roundRect(x: number, y: number, width: number, height: number, radius: number) {
  return traceRoundRect(new THREE.Shape(), x, y, width, height, radius);
}

/** Une forme dessinée vue de dessus, puis montée en hauteur. */
export function raise(shape: THREE.Shape, height: number, bevel = 0.06, curveSegments = 10) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height - bevel,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  return geometry.rotateX(-Math.PI / 2);
}

/** Un bloc aux arêtes arrondies, posé à la hauteur `y`. */
export function box(
  [width, height, depth]: [number, number, number],
  [x, y, z]: [number, number, number] = [0, 0, 0],
  radius = 0.08
) {
  const r = Math.min(radius, width / 2.01, height / 2.01, depth / 2.01);
  return new RoundedBoxGeometry(width, height, depth, radius > 0.12 ? 2 : 1, r).translate(
    x,
    y + height / 2,
    z
  );
}

export function disc(
  radius: number,
  height: number,
  [x, y, z]: [number, number, number],
  segments = 28
) {
  return new THREE.CylinderGeometry(radius, radius, height, segments).translate(
    x,
    y + height / 2,
    z
  );
}

/** Un seul maillage pour plusieurs formes de la même matière : une seule commande de dessin. */
export function merge(geometries: THREE.BufferGeometry[]) {
  const flat = geometries.map(geometry => {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry;
    Object.keys(copy.attributes)
      .filter(name => name !== "position" && name !== "normal")
      .forEach(name => copy.deleteAttribute(name));
    return copy;
  });
  return mergeGeometries(flat);
}

export function chipBody(lid: number) {
  const { height, top, radius } = eyeOpening(lid);
  const shape = roundRect(fromLogo(8), fromLogo(8), 4.8, 4.8, 1.15);
  shape.holes.push(
    traceRoundRect(
      new THREE.Path(),
      fromLogo(18),
      -fromLogo(top + height),
      28 * LOGO_UNIT,
      height * LOGO_UNIT,
      radius * LOGO_UNIT
    )
  );
  return raise(shape, 0.86, 0.07, 8);
}

export function chipPins() {
  return merge(
    PIN_PLACES.flatMap(place => [
      raise(roundRect(fromLogo(place), fromLogo(48), 0.7, 1.6, 0.22), 0.5, 0.05),
      raise(roundRect(fromLogo(place), fromLogo(0), 0.7, 1.6, 0.22), 0.5, 0.05),
      raise(roundRect(fromLogo(0), fromLogo(place), 1.6, 0.7, 0.22), 0.5, 0.05),
      raise(roundRect(fromLogo(48), fromLogo(place), 1.6, 0.7, 0.22), 0.5, 0.05),
    ])
  );
}

/** La carte graphique vue de dessus, percée d'un trou par ventilateur. */
export function graphicsCard(fanPlaces: number[], fanRadius: number) {
  const shape = roundRect(-9.6, -3.7, 19.2, 7.4, 1.1);
  for (const x of fanPlaces) {
    const hole = new THREE.Path();
    hole.absarc(x, 0, fanRadius, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return raise(shape, 1.5, 0.12, 20);
}

export function fanRotor() {
  const shape = new THREE.Shape();
  shape.moveTo(0.5, -0.34);
  shape.quadraticCurveTo(1.7, -1.05, 2.42, -0.62);
  shape.quadraticCurveTo(2.62, 0, 2.4, 0.42);
  shape.quadraticCurveTo(1.6, -0.1, 0.5, 0.36);
  const blade = raise(shape, 0.16, 0.03, 8).rotateX(0.2);
  const blades = Array.from({ length: 9 }, (_, index) =>
    blade.clone().rotateY((index * Math.PI * 2) / 9)
  );
  return merge([...blades, disc(0.86, 0.36, [0, 0.02, 0])]);
}
