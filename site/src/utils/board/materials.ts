import * as THREE from "three";
import { PALETTES, type Hue, type Palette } from "@/utils/story/palettes";

/** Le rôle d'une matière est le nom de sa couleur dans la palette. */
type Role = keyof Palette;

interface MaterialOptions {
  /** Pas d'ombre ni de lumière */
  isFlat?: boolean;
  /** À donner quand les morceaux de shader changent : three.js partage les programmes par clé */
  key?: string;
  uniforms?: Record<string, THREE.IUniform>;
  vertexHead?: string;
  vertex?: string;
  fragmentHead?: string;
  fragment?: string;
}

interface ColorPair {
  colorFrom: THREE.IUniform<THREE.Color>;
  colorTo: THREE.IUniform<THREE.Color>;
}

function createColorPair(): ColorPair {
  return { colorFrom: { value: new THREE.Color() }, colorTo: { value: new THREE.Color() } };
}

/** Toutes les matières de la scène changent de couleur ensemble, par une vague qui part d'un point. */
export function createMaterials() {
  const wave = {
    waveRadius: { value: 0 },
    waveCenter: { value: new THREE.Vector2() },
    waveColor: { value: new THREE.Color() },
  };
  const pairs: { role: Role; pair: ColorPair }[] = [];

  function colorsOf(role: Role) {
    const pair = createColorPair();
    pairs.push({ role, pair });
    return pair;
  }

  function create(role: Role, options: MaterialOptions = {}) {
    const uniforms = { ...colorsOf(role), ...wave, ...options.uniforms };
    const material = options.isFlat
      ? new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
      : new THREE.MeshLambertMaterial();
    material.onBeforeCompile = shader => {
      shader.uniforms = { ...shader.uniforms, ...uniforms };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vPlace;
          ${options.vertexHead ?? ""}`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vec4 place = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            place = instanceMatrix * place;
          #endif
          vPlace = (modelMatrix * place).xyz;
          ${options.vertex ?? ""}`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vPlace;
          uniform vec3 colorFrom, colorTo, waveColor;
          uniform vec2 waveCenter;
          uniform float waveRadius;
          ${options.fragmentHead ?? ""}`
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float fromWave = length(vPlace.xz - waveCenter) - waveRadius;
          float reached = 1. - smoothstep(-.06, .06, fromWave);
          diffuseColor.rgb = mix(colorFrom, colorTo, reached);
          ${options.fragment ?? ""}
          float edge = (1. - smoothstep(.0, .5, abs(fromWave))) * step(.01, waveRadius);
          diffuseColor.rgb = mix(diffuseColor.rgb, waveColor, edge * .75);`
        );
    };
    material.customProgramCacheKey = () => role + (options.key ?? "");
    return material;
  }

  function paint(from: Hue, to: Hue, center: [number, number], radius: number) {
    for (const { role, pair } of pairs) {
      pair.colorFrom.value.set(PALETTES[from][role]);
      pair.colorTo.value.set(PALETTES[to][role]);
    }
    wave.waveRadius.value = radius;
    wave.waveCenter.value.set(...center);
    wave.waveColor.value.set(PALETTES[to].edge);
  }

  return { create, colorsOf, paint };
}
