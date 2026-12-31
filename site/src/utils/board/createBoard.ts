import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createMaterials } from "@/utils/board/materials";
import {
  box,
  chipBody,
  chipPins,
  disc,
  fanRotor,
  graphicsCard,
  LOGO_UNIT,
  fromLogo,
  merge,
  raise,
  roundRect,
} from "@/utils/board/shapes";
import { bend, traceRibbons, type Point, type Trace } from "@/utils/board/traces";
import { eyeOpening, type Gaze } from "@/utils/chip";
import { clamp } from "@/utils/math";
import { PLACES, type View } from "@/utils/story/chapters";
import { PALETTES, type Hue } from "@/utils/story/palettes";

export interface BoardState {
  from: Hue;
  to: Hue;
  waveCenter: [number, number];
  waveRadius: number;
  view: View;
  lid: number;
  gaze: Gaze;
  loads: [number, number, number];
  /** Part de la mémoire remplie */
  memory: number;
  fanSpeed: number;
  hotAir: number;
}

export type Board = ReturnType<typeof createBoard>;

const FIELD_OF_VIEW = 30;
const SUN_DIRECTION = new THREE.Vector3(-0.52, 1, -0.42).normalize();
/** Part du soleil : le sol doit rendre exactement la couleur choisie, le texte se lit dessus. */
const SUN_SHARE = 0.52;

const STICK_PLACES = [7.3, 8.57, 9.84, 11.11];
const CELLS_PER_STICK = 8;
const FAN_PLACES = [-6.1, 0, 6.1];
const FAN_RADIUS = 2.72;
const AIR_COUNT = 90;
const [GPU_X, GPU_Z] = PLACES.gpu;

type BoxSpec = [size: [number, number, number], place: [number, number, number], radius?: number];

const RAISED_BOXES: BoxSpec[] = [
  [
    [2.6, 0.4, 9],
    [-7.6, 0, -0.4],
  ],
  [
    [9, 0.4, 2.4],
    [0, 0, -7.4],
  ],
  [[3.2, 1.9, 3], [-14.6, 0, -6.2], 0.14],
  [[3.2, 2.4, 3.6], [-14.6, 0, -2], 0.14],
  [[3.2, 1.5, 2.6], [-14.6, 0, 1.9], 0.14],
  [[3.2, 1.5, 2.6], [-14.6, 0, 5.1], 0.14],
  [[1.9, 1.4, 9], [15.2, 0, -1], 0.14],
  [[4.6, 0.5, 4.6], [11.8, 0, 22.4], 0.3],
  [[9, 0.34, 1.9], [0.4, 0, 20.4], 0.1],
  [[9, 0.34, 1.9], [-1.4, 0, 24.2], 0.1],
  [[3.2, 1.1, 1.4], [6, 0, -12.6], 0.12],
  [[3.2, 1.1, 1.4], [10, 0, -12.6], 0.12],
  [[2, 0.6, 2], [-9.4, 0, 21], 0.14],
  [[2.6, 0.4, 1.3], [14.4, 0, 9], 0.1],
  [[1.6, 0.4, 1.6], [-13, 0, 11], 0.1],
];

const SOLID_BOXES: BoxSpec[] = [
  [[3.4, 0.7, 3.4], [11.8, 0.4, 22.4], 0.3],
  [
    [1.7, 0.6, 1.3],
    [-1.6, 0.2, 20.4],
  ],
  [
    [1.7, 0.6, 1.3],
    [1, 0.2, 20.4],
  ],
  [
    [1.2, 0.6, 1.3],
    [3.4, 0.2, 20.4],
  ],
];

const LONE_CAPACITORS: Point[] = [
  [-11.2, -9.6],
  [-10, -9.6],
  [-8.8, -9.6],
  [13, 13],
  [13, 14.3],
  [13, 15.6],
  [-11.4, 13.4],
  [-11.4, 14.7],
  [6.4, 18.8],
  [7.7, 18.8],
  [16, 19],
  [16, 20.3],
  [-15, 22],
  [-15, 23.4],
];

/** Des tirages toujours identiques, pour que la carte mère soit la même à chaque visite. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function coolingFins() {
  const vertical = Array.from({ length: 11 }, (_, index) =>
    box([2.4, 1.5, 0.4], [-7.6, 0.2, -4.8 + (index + 0.5) * 0.8], 0.06)
  );
  const horizontal = Array.from({ length: 11 }, (_, index) =>
    box([0.4, 1.5, 2.2], [-4.4 + (index + 0.5) * 0.8, 0.2, -7.4], 0.06)
  );
  return [...vertical, ...horizontal];
}

function isFree(x: number, z: number) {
  const isChip = Math.abs(x) < 5 && Math.abs(z) < 9;
  const isMemory = x > 6 && x < 12.2 && Math.abs(z) < 6.4;
  const isGraphicsCard = Math.abs(x - GPU_X) < 10.8 && Math.abs(z - GPU_Z) < 5;
  const isCooling = x < -5.8 && x > -16.6 && z > -7 && z < 6.8;
  return !(isChip || isMemory || isGraphicsCard || isCooling);
}

/** Les pistes, et le trou au bout de celles qui ne rejoignent pas un composant. */
function layTraces() {
  const traces: Trace[] = [];
  const holes: Point[] = [];

  function addLoose(points: Point[], load: Trace["load"] = 0) {
    traces.push({ points, load });
    holes.push(points[points.length - 1]);
  }

  for (let index = 0; index < 9; index += 1) {
    const offset = (index - 4) * 0.42;
    traces.push({ points: bend([3, offset], [6.9, offset * 2.5], 0.35), load: 1 });
  }
  for (let index = 0; index < 11; index += 1) {
    const offset = (index - 5) * 0.42;
    const end: Point = [GPU_X - 2 + offset * 2.1, GPU_Z - 4.3];
    traces.push({ points: bend([offset, 3], end, 0.3, true), load: 2 });
  }
  for (let index = 0; index < 6; index += 1) {
    const offset = (index - 2.5) * 0.5;
    traces.push({ points: bend([-3, offset], [-6.2, offset * 2.6], 0.3), load: 0 });
    traces.push({ points: bend([offset, -3], [offset * 2.4, -6], 0.3, true), load: 0 });
  }
  for (let index = 0; index < 7; index += 1) {
    const offset = index * 0.44;
    addLoose(bend([12.3, -4 + offset * 1.4], [22 + offset, -15 + offset], 0.6));
    addLoose(bend([12.4, 3 + offset], [30, 9 + offset], 0.3));
    addLoose(bend([GPU_X + 9.7, GPU_Z - 2 + offset], [26 + offset, GPU_Z + 7 + offset], 0.4), 2);
    addLoose(bend([GPU_X - 5 + offset, GPU_Z + 3.8], [-22 + offset, 33], 0.45, true));
    addLoose(bend([GPU_X + 4 + offset, GPU_Z + 3.8], [13 + offset, 20], 0.4, true), 2);
    addLoose(bend([-9, -5 + offset], [-24, -13 + offset], 0.75));
    addLoose(bend([-4 + offset, -8.8], [-9 + offset, -24], 0.4, true));
    addLoose(bend([2 + offset, -8.8], [18 + offset, -26], 0.3, true));
    addLoose(bend([-16.4, 3 + offset], [-34, 12 + offset], 0.3));
    addLoose(bend([-9.6, GPU_Z - 2 + offset], [-26, GPU_Z + 8 + offset], 0.35));
  }
  return { traces, holes };
}

/** La carte mère en volumes, éclairée à plat. Lève une erreur si le navigateur n'a pas WebGL. */
export function createBoard(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 220);
  const materials = createMaterials();
  const random = createRandom(7);

  function add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    { casts = true, receives = true } = {}
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = casts;
    mesh.receiveShadow = receives;
    scene.add(mesh);
    return mesh;
  }

  function addCopies(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    places: THREE.Matrix4[]
  ) {
    const mesh = new THREE.InstancedMesh(geometry, material, places.length);
    places.forEach((place, index) => mesh.setMatrixAt(index, place));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  const sun = new THREE.DirectionalLight("#fff", (Math.PI * SUN_SHARE) / SUN_DIRECTION.y);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  const sky = new THREE.HemisphereLight("#fff", "#8aa", Math.PI * (1 - SUN_SHARE));
  scene.add(sun, sun.target, sky);

  const raised = materials.create("raised");
  const solid = materials.create("solid");
  const light = materials.create("light");
  const chip = materials.create("chip");

  add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), materials.create("ground"), {
    casts: false,
  });

  add(raise(roundRect(-3.9, -3.9, 7.8, 7.8, 0.5), 0.1, 0.03), materials.create("block"));
  add(chipPins().translate(0, 0.06, 0), chip);
  add(
    raise(roundRect(-1.6, -1.6, 3.2, 3.2, 0.9), 0.1, 0).translate(0, 0.4, 0),
    materials.create("hole"),
    { casts: false }
  );
  const chipMesh = add(chipBody(0), chip);
  chipMesh.position.y = 0.34;
  const pupil = add(
    raise(roundRect(-0.5, -0.5, 1, 1, 0.32), 0.34, 0.04),
    materials.create("pupil", { isFlat: true }),
    { casts: false, receives: false }
  );
  pupil.position.y = 0.72;

  add(
    merge(
      STICK_PLACES.flatMap(x => [
        box([0.74, 0.5, 11], [x, 0, 0], 0.12),
        box([0.9, 0.8, 0.5], [x, 0, 5.5], 0.12),
        box([0.9, 0.8, 0.5], [x, 0, -5.5], 0.12),
      ])
    ),
    raised
  );
  add(merge(STICK_PLACES.map(x => box([0.34, 2.5, 10], [x, 0.2, 0], 0.1))), solid);

  const memoryFill = { value: 0 };
  const litCell = materials.colorsOf("litCell");
  const cellMaterial = materials.create("cell", {
    uniforms: { litFrom: litCell.colorFrom, litTo: litCell.colorTo, memoryFill },
    vertexHead: "attribute float aOrder; varying float vOrder;",
    vertex: "vOrder = aOrder;",
    fragmentHead: "uniform vec3 litFrom, litTo; uniform float memoryFill; varying float vOrder;",
    fragment: `diffuseColor.rgb = mix(diffuseColor.rgb, mix(litFrom, litTo, reached),
      smoothstep(vOrder - .02, vOrder + .02, memoryFill));`,
  });
  const cellPlaces = STICK_PLACES.flatMap((x, stick) =>
    Array.from({ length: CELLS_PER_STICK }, (_, cell) => ({
      matrix: new THREE.Matrix4().makeTranslation(x, 1.62, -4.2 + cell * 1.2),
      order: (cell * 4 + ((stick * 3) % 4)) / (CELLS_PER_STICK * STICK_PLACES.length) + 0.03,
    }))
  );
  const cells = addCopies(
    new RoundedBoxGeometry(0.62, 1.15, 0.94, 1, 0.08),
    cellMaterial,
    cellPlaces.map(({ matrix }) => matrix)
  );
  cells.geometry.setAttribute(
    "aOrder",
    new THREE.InstancedBufferAttribute(new Float32Array(cellPlaces.map(({ order }) => order)), 1)
  );

  add(graphicsCard(FAN_PLACES, FAN_RADIUS).translate(GPU_X, 0.7, GPU_Z), solid);
  add(
    merge([
      box([18.6, 0.5, 6.8], [GPU_X, 0.2, GPU_Z], 0.2),
      box([12, 0.5, 0.9], [GPU_X - 2, 0, GPU_Z - 4.3], 0.12),
      box([0.4, 2.6, 6.6], [GPU_X - 10, 0, GPU_Z], 0.12),
    ]),
    raised
  );
  add(
    merge(
      FAN_PLACES.map(x =>
        new THREE.TorusGeometry(FAN_RADIUS + 0.02, 0.09, 8, 48)
          .rotateX(Math.PI / 2)
          .translate(GPU_X + x, 2.2, GPU_Z)
      )
    ),
    light,
    { casts: false }
  );
  const rotor = fanRotor();
  const fans = FAN_PLACES.map(x => {
    const fan = add(rotor, light);
    fan.position.set(GPU_X + x, 1.36, GPU_Z);
    return fan;
  });

  add(merge([...RAISED_BOXES.map(spec => box(...spec)), ...coolingFins()]), raised);
  const sockets = Array.from({ length: 24 }, (_, index) =>
    box(
      [0.52, 0.16, 0.5],
      [14.8 + (index % 2) * 0.76, 1.36, -4.8 + Math.floor(index / 2) * 0.7],
      0.05
    )
  );
  add(
    merge([
      disc(1.35, 0.42, [-13, 0, 17.6], 40),
      ...SOLID_BOXES.map(spec => box(...spec)),
      ...sockets,
    ]),
    solid
  );

  const capacitors = [
    ...Array.from({ length: 8 }, (_, index): Point => [-5.1, -3.6 + index * 1.02]),
    ...Array.from({ length: 7 }, (_, index): Point => [-3.2 + index * 1.06, -5.3]),
    ...LONE_CAPACITORS,
  ].map(([x, z]) => new THREE.Matrix4().makeTranslation(x, 0, z));
  addCopies(disc(0.4, 1.05, [0, 0, 0], 22), raised, capacitors);
  addCopies(disc(0.27, 0.06, [0, 1.04, 0], 20), solid, capacitors);

  const smallParts: THREE.Matrix4[] = [];
  for (let index = 0; index < 260; index += 1) {
    const x = Math.round((random() * 64 - 32) / 0.7) * 0.7;
    const z = Math.round((random() * 60 - 22) / 0.7) * 0.7;
    if (isFree(x, z)) {
      const turn = random() > 0.5 ? Math.PI / 2 : 0;
      const size = random();
      smallParts.push(
        new THREE.Matrix4()
          .makeRotationY(turn)
          .scale(new THREE.Vector3(1 + size * 0.7, 1 + size, 1 + size * 0.7))
          .setPosition(x, 0, z)
      );
    }
  }
  addCopies(box([0.72, 0.3, 0.36], [0, 0, 0], 0.06), raised, smallParts);

  const clock = { value: 0 };
  const traceLoads = { value: new THREE.Vector3() };
  const pulse = materials.colorsOf("pulse");
  const { traces, holes } = layTraces();
  const traceMesh = add(
    traceRibbons(traces),
    materials.create("trace", {
      isFlat: true,
      key: "ribbon",
      uniforms: { pulseFrom: pulse.colorFrom, pulseTo: pulse.colorTo, clock, traceLoads },
      vertexHead: "attribute float aDistance, aSeed, aLoad; varying float vDistance, vSeed, vLoad;",
      vertex: "vDistance = aDistance; vSeed = aSeed; vLoad = aLoad;",
      fragmentHead: `uniform vec3 pulseFrom, pulseTo, traceLoads; uniform float clock;
        varying float vDistance, vSeed, vLoad;`,
      fragment: `float load = vLoad < .5 ? traceLoads.x : vLoad < 1.5 ? traceLoads.y : traceLoads.z;
        float turns = (vDistance - clock * (5. + fract(vSeed) * 3.)) / 9. + vSeed;
        float phase = fract(turns);
        float isLit = step(fract(vSeed * 7.3 + floor(turns) * .377), load);
        float glow = smoothstep(.72, .98, phase) * step(phase, .985) * isLit;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(pulseFrom, pulseTo, reached), glow);`,
    }),
    { casts: false, receives: false }
  );
  traceMesh.position.y = 0.025;
  addCopies(
    new THREE.RingGeometry(0.1, 0.24, 18).rotateX(-Math.PI / 2).translate(0, 0.03, 0),
    materials.create("trace", { isFlat: true }),
    holes.map(([x, z]) => new THREE.Matrix4().makeTranslation(x, 0, z))
  );

  const airSeeds = Array.from({ length: AIR_COUNT }, () => ({
    fan: Math.floor(random() * FAN_PLACES.length),
    angle: random() * Math.PI * 2,
    distance: 0.5 + random() * 1.9,
    phase: random(),
    speed: 0.7 + random() * 0.6,
  }));
  const air = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.16, 0.95, 0.16, 1, 0.08),
    materials.create("light", { isFlat: true, key: "air" }),
    AIR_COUNT
  );
  air.frustumCulled = false;
  scene.add(air);

  const tint = new THREE.Color();
  const target = new THREE.Vector3();
  const point = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  let width = 1;
  let height = 1;
  let spin = 0;
  let drawnLid = 0;

  function setEye(lid: number, [x, y]: Gaze) {
    if (Math.abs(lid - drawnLid) > 0.004) {
      drawnLid = lid;
      chipMesh.geometry.dispose();
      chipMesh.geometry = chipBody(lid);
    }
    const opening = eyeOpening(lid);
    const open = opening.height * LOGO_UNIT;
    const size = Math.min(1, open * 0.6);
    const room = Math.max(0, open / 2 - size / 2 - 0.12);
    pupil.scale.set(size, 1, size);
    pupil.position.x = clamp(x, -1, 1) * 0.74;
    pupil.position.z = fromLogo(opening.top) + open / 2 + clamp(y, -1, 1) * room;
  }

  function moveAir(strength: number) {
    air.visible = strength > 0.01;
    if (air.visible) {
      airSeeds.forEach(({ fan, angle, distance, phase, speed }, index) => {
        const rise = (clock.value * speed * 0.55 + phase) % 1;
        const turn = angle + rise * 2.2;
        const reach = distance * (1 + rise * 0.5);
        const size = Math.sin(rise * Math.PI) * strength;
        matrix
          .makeScale(size, size * 1.5, size)
          .setPosition(
            GPU_X + FAN_PLACES[fan] + Math.cos(turn) * reach,
            2 + rise * 8,
            GPU_Z + Math.sin(turn) * reach
          );
        air.setMatrixAt(index, matrix);
      });
      air.instanceMatrix.needsUpdate = true;
    }
  }

  function frame({ x, z, distance, tilt, turn, offsetX, offsetY }: View) {
    target.set(x, 0.6, z);
    camera.position
      .set(Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), Math.cos(turn) * Math.sin(tilt))
      .multiplyScalar(distance)
      .add(target);
    camera.up.set(-Math.sin(turn), 0.001, -Math.cos(turn));
    camera.aspect = width / height;
    camera.near = Math.max(1, distance * 0.2);
    camera.far = distance * 5 + 60;
    camera.lookAt(target);
    camera.setViewOffset(width, height, -offsetX * width, -offsetY * height, width, height);
  }

  /** L'ombre ne couvre que ce que voit la caméra, pour rester nette de près. */
  function frameShadow({ x, z, distance }: View) {
    const span = Math.min(34, distance * 0.62 + 4);
    const shadowCamera = sun.shadow.camera;
    sun.target.position.set(x, 0, z);
    sun.position.copy(SUN_DIRECTION).multiplyScalar(60).add(sun.target.position);
    if (Math.abs(shadowCamera.right - span) > 0.4) {
      shadowCamera.left = -span;
      shadowCamera.bottom = -span;
      shadowCamera.right = span;
      shadowCamera.top = span;
      shadowCamera.near = 10;
      shadowCamera.far = 110;
      shadowCamera.updateProjectionMatrix();
    }
  }

  return {
    resize(newWidth: number, newHeight: number, pixelRatio: number) {
      width = newWidth;
      height = newHeight;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },

    draw(state: BoardState, seconds: number) {
      materials.paint(state.from, state.to, state.waveCenter, state.waveRadius);
      // Les côtés à l'ombre prennent la teinte du sol, pas du gris
      sky.groundColor
        .set(PALETTES[state.from].ground)
        .lerp(tint.set(PALETTES[state.to].ground), Math.min(1, state.waveRadius / 40))
        .multiplyScalar(1.25);
      clock.value += seconds;
      spin += seconds * state.fanSpeed * 15;
      traceLoads.value.set(...state.loads);
      memoryFill.value = state.memory;
      setEye(state.lid, state.gaze);
      fans.forEach((fan, index) => (fan.rotation.y = -(spin * (1 - index * 0.06) + index)));
      moveAir(state.hotAir);
      frame(state.view);
      frameShadow(state.view);
      renderer.render(scene, camera);
    },

    /** Où tombe un point de la scène, en pixels du dessin. */
    project(x: number, y: number, z: number): [number, number] {
      point.set(x, y, z).project(camera);
      return [((point.x + 1) / 2) * width, ((1 - point.y) / 2) * height];
    },

    dispose() {
      renderer.dispose();
    },
  };
}
