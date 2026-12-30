import * as THREE from 'three';
import { makeRng } from '@core/math/rng';
import { applyAtmosphere } from '@engine/render/Atmosphere';
import { NO_INK } from '@engine/render/InkEffect';
import { createWorldMaterial, toonGradient } from '@engine/render/WorldMaterial';
import { surfaceQuaternion } from './placement';
import type { GarlandPlan } from './garlands';
import type { DistrictId } from '../../data/content';

/**
 * The festival's paper lanterns, on their cords and poles (docs/43).
 *
 * `garlands.ts` decides where they hang; this draws them. Four kinds of thing,
 * each instanced: the lanterns, one mesh to a district because each district
 * lights on its own; the cord, a straight stick from each lantern to the next,
 * which is how a cord with weights on it hangs; the bamboo; and the leaves and
 * paper strips left on at its top.
 *
 * They hang there from the first minute, dark, which is the state of the
 * festival the story opens on. A delivery sends the light running outward
 * from whoever took the parcel, lantern to lantern, until the whole string
 * has it. From then on they burn by the hour, like the lamps.
 */

/** The barrel of a lantern: widest radius and height, metres. */
const RADIUS = 0.135;
const BARREL = 0.3;
const CAP = 0.035;
/** From the cord to the top of the upper cap. */
const HANGER = 0.05;

/** Paper: mostly cream, one in three red. */
const CREAM = new THREE.Color('#ffe4ba');
const RED = new THREE.Color('#e8482c');
/** The candle inside, linear. */
const FLAME = new THREE.Color(1.0, 0.68, 0.36);
/** How far over paper-white a lantern burns at full strength. */
const STRENGTH = 1.9;
/** What a lit lantern keeps of its glow at noon. */
const BY_DAY = 0.1;

/** The rows of the texture the caps take their black from, and the paper's own. */
const PAPER_FROM = 0.07;
const PAPER_TO = 0.93;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _spin = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _d = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * The paper: a ribbed barrel unrolled, with the festival's character (祭,
 * matsuri) painted on two sides of it and lacquer-black rings at its ends.
 */
function paperTexture(): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const W = (canvas.width = 512);
  const H = (canvas.height = 256);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  // The ribs, a hoop of bamboo behind the paper every few centimetres.
  const top = H * (1 - PAPER_TO);
  const paper = H * (PAPER_TO - PAPER_FROM);
  const RIBS = 9;
  for (let i = 0; i <= RIBS; i++) {
    const y = top + (paper * i) / RIBS;
    const shade = ctx.createLinearGradient(0, y - 7, 0, y + 7);
    shade.addColorStop(0, 'rgba(120, 78, 50, 0)');
    shade.addColorStop(0.5, 'rgba(120, 78, 50, 0.34)');
    shade.addColorStop(1, 'rgba(120, 78, 50, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, y - 7, W, 14);
  }
  ctx.fillStyle = '#3a1712';
  ctx.font = '700 150px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif JP", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const x of [W * 0.25, W * 0.75]) ctx.fillText('祭', x, H * 0.53);
  ctx.fillStyle = '#120c0a';
  ctx.fillRect(0, 0, W, top * 0.8);
  ctx.fillRect(0, H - top * 0.8, W, top * 0.8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** One lantern, hanging from its origin. */
function lanternGeometry(): THREE.BufferGeometry {
  // Bottom to top, so the lathe's faces look outward.
  const top = -HANGER;
  const bottom = top - CAP * 2 - BARREL;
  const rim = RADIUS * 0.46;
  const profile: Array<[radius: number, y: number, v: number]> = [
    [0.001, bottom, 0.01],
    [rim, bottom, 0.01],
    [rim, bottom + CAP, 0.04],
  ];
  const ROWS = 6;
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS;
    const bulge = Math.pow(Math.sin(Math.PI * (0.13 + 0.74 * t)), 0.62);
    profile.push([RADIUS * bulge, bottom + CAP + BARREL * t, PAPER_FROM + (PAPER_TO - PAPER_FROM) * t]);
  }
  profile.push([rim, top - CAP, 0.96], [rim, top, 0.99], [0.001, top, 0.99]);

  const geometry = new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    9,
  );
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  // The lathe spaces v evenly; the paper and the caps each want their own rows.
  for (let i = 0; i < uv.count; i++) {
    const y = position.getY(i);
    const radius = Math.hypot(position.getX(i), position.getZ(i));
    let row = profile[0]!;
    for (const candidate of profile) {
      if (Math.abs(candidate[1] - y) + Math.abs(candidate[0] - radius) < Math.abs(row[1] - y) + Math.abs(row[0] - radius)) {
        row = candidate;
      }
    }
    uv.setY(i, row[2]);
  }
  return geometry;
}

/** A length of cord: along +Y, one metre, to be stretched. */
function cordGeometry(): THREE.BufferGeometry {
  const cord = new THREE.CylinderGeometry(0.011, 0.011, 1, 3, 1, true);
  cord.translate(0, 0.5, 0);
  return cord;
}

const BAMBOO = new THREE.Color('#9aa35a');
const BAMBOO_NODE = new THREE.Color('#6d7038');

/** A bamboo pole one metre tall, to be stretched: a taper with a joint every so often. */
function poleGeometry(): THREE.BufferGeometry {
  const profile: Array<[radius: number, y: number, node: boolean]> = [];
  const JOINTS = 7;
  for (let i = 0; i <= JOINTS; i++) {
    const y = i / JOINTS;
    const radius = 0.046 - 0.02 * y;
    if (i > 0 && i < JOINTS) {
      profile.push([radius, y - 0.004, false], [radius * 1.22, y, true], [radius, y + 0.004, false]);
    } else profile.push([radius, y, false]);
  }
  const geometry = new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    6,
  );
  const position = geometry.getAttribute('position') as THREE.BufferAttribute;
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    const node = profile.some((ring) => ring[2] && Math.abs(ring[1] - y) < 1e-5);
    const c = node ? BAMBOO_NODE : BAMBOO;
    colours.set([c.r, c.g, c.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.deleteAttribute('uv');
  return geometry;
}

const LEAVES = ['#6f9440', '#86a850', '#567a34'];
/** Strips of coloured paper with a wish on each, as they are tied to festival bamboo. */
const WISHES = ['#e0503a', '#f6efe0', '#e9b949', '#5f8fc4'];

/** The leaves left on at a pole's top, and the paper strips tied among them. */
function tuftGeometry(): THREE.BufferGeometry {
  const rng = makeRng(4181);
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const colour = new THREE.Color();
  const triangle = (points: THREE.Vector3[], paint: THREE.Color): void => {
    for (const p of points) {
      positions.push(p.x, p.y, p.z);
      // Lit like the ground under them rather than like so many cards.
      normals.push(0, 1, 0);
      colours.push(paint.r, paint.g, paint.b);
    }
  };
  for (let i = 0; i < 46; i++) {
    const around = rng() * Math.PI * 2;
    const lift = -0.42 + rng() * 0.78;
    const reach = 0.02 + rng() * 0.2 * (1 - Math.max(0, lift));
    const length = 0.2 + rng() * 0.15;
    const droop = -0.35 - rng() * 0.8;
    const out = new THREE.Vector3(Math.cos(around), 0, Math.sin(around));
    // Tilted out of level, or from her height every leaf is seen edge on.
    const across = new THREE.Vector3(-out.z, 0.55 - rng() * 1.1, out.x)
      .normalize()
      .multiplyScalar(0.027 + rng() * 0.014);
    const root = out.clone().multiplyScalar(reach).setY(lift);
    const tip = root.clone().addScaledVector(out, length).add(new THREE.Vector3(0, droop * length, 0));
    const middle = root.clone().lerp(tip, 0.42);
    colour.set(LEAVES[i % LEAVES.length]!);
    triangle([root, middle.clone().add(across), middle.clone().sub(across)], colour);
    triangle([tip, middle.clone().sub(across), middle.clone().add(across)], colour);
  }
  WISHES.forEach((paper, i) => {
    const around = (i / WISHES.length) * Math.PI * 2 + 0.5;
    const at = new THREE.Vector3(Math.cos(around) * 0.24, -0.16 - (i % 2) * 0.1, Math.sin(around) * 0.24);
    const half = new THREE.Vector3(-Math.sin(around), 0, Math.cos(around)).multiplyScalar(0.028);
    const down = new THREE.Vector3(0, -0.2, 0);
    colour.set(paper);
    const [a, b] = [at.clone().sub(half), at.clone().add(half)];
    triangle([a, b, a.clone().add(down)], colour);
    triangle([b, b.clone().add(down), a.clone().add(down)], colour);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

const PARS = /* glsl */ `
uniform float uStringTime;
uniform vec3 uFrom;
uniform float uReach;
uniform float uLevel;
varying float vLit;
`;

const SWING = /* glsl */ `
#include <begin_vertex>
{
  #ifdef USE_INSTANCING
    vec3 hung = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #else
    vec3 hung = modelMatrix[3].xyz;
  #endif
  float phase = dot(hung, vec3(1.7, 2.3, 1.9));
  // It hangs from the cord: the lower the further it swings.
  transformed.x -= transformed.y * (sin(uStringTime * 1.35 + phase) * 0.13 + sin(uStringTime * 2.3 + phase * 1.7) * 0.05);
  transformed.z -= transformed.y * sin(uStringTime * 1.1 + phase * 1.3) * 0.1;
  // One right in front of the lens would be a glowing wall: it draws itself in.
  transformed *= smoothstep(0.7, 1.9, distance(hung, cameraPosition));
  // The light runs outward from whoever the parcel was for.
  float away = clamp(distance(hung, uFrom) / uReach, 0.0, 1.0) * 0.8;
  vLit = smoothstep(away, away + 0.2, uLevel) * (1.0 + 0.06 * sin(uStringTime * 7.3 + phase * 3.0) * sin(uStringTime * 4.1 + phase));
}
`;

// `diffuseColor` is the paper already: its picture times the lantern's colour.
// A lamp half a metre off lights the paper twenty times over, and it went
// white. No light puts more on it than the sun does.
const HELD = /* glsl */ `
#include <aomap_fragment>
reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb * 1.05);
`;

const GLOW = /* glsl */ `
#include <emissivemap_fragment>
{
  // Rounder than it is lit: paper seen edge on is seen through its ribs.
  float facing = 0.5 + 0.5 * abs(dot(normal, normalize(vViewPosition)));
  // The candle stands low in it.
  #ifdef USE_MAP
    float flame = 0.62 + 0.5 * smoothstep(0.02, 0.36, vMapUv.y) * (1.0 - 0.6 * smoothstep(0.45, 0.95, vMapUv.y));
  #else
    float flame = 1.0;
  #endif
  totalEmissiveRadiance += diffuseColor.rgb * uFlame * (vLit * uBurn * facing * flame);
}
`;

interface Lit {
  uFrom: { value: THREE.Vector3 };
  uReach: { value: number };
  uLevel: { value: number };
  uBurn: { value: number };
}

export class LanternStrings {
  readonly group = new THREE.Group();
  /** The poles, solid like the street lamps. */
  readonly poles: THREE.InstancedMesh;
  private readonly time = { value: 0 };
  private readonly districts = new Map<DistrictId, Lit>();
  /** How many lanterns there are, for the tests and the log. */
  readonly count: number;

  /** @param from Where each district's light is brought to: it runs outward from there. */
  constructor(plan: GarlandPlan, from: ReadonlyMap<DistrictId, THREE.Vector3>) {
    this.group.name = 'lantern-strings';

    const paper = paperTexture();
    const lantern = lanternGeometry();
    const ids = [...new Set(plan.cords.map((cord) => cord.district))];
    let hung = 0;
    for (const id of ids) {
      const cords = plan.cords.filter((cord) => cord.district === id);
      const spots = cords.flatMap((cord) => cord.lanterns.map((at, i) => ({ at, red: i % 3 === 1 })));
      const source = from.get(id)?.clone() ?? spots[0]!.at.clone();
      const lit: Lit = {
        uFrom: { value: source },
        uReach: { value: Math.max(1, ...spots.map(({ at }) => at.distanceTo(source))) },
        uLevel: { value: 0 },
        uBurn: { value: 0 },
      };
      this.districts.set(id, lit);

      const mesh = new THREE.InstancedMesh(lantern, this.paperMaterial(paper, lit), spots.length);
      spots.forEach(({ at, red }, i) => {
        // Hanging straight down, turned any way, no two quite one size.
        surfaceTurn(at, i * 2.4, _q);
        mesh.setMatrixAt(i, _m.compose(at, _q, _s.setScalar(0.92 + ((i * 7) % 5) * 0.045)));
        mesh.setColorAt(i, red ? RED : CREAM);
      });
      mesh.name = `lanterns_${id}`;
      this.add(mesh, true);
      hung += spots.length;
    }
    this.count = hung;

    const sticks = plan.cords.flatMap((cord) =>
      cord.points.slice(1).map((to, i) => [cord.points[i]!, to] as const),
    );
    const cords = new THREE.InstancedMesh(cordGeometry(), createWorldMaterial({ color: '#2a211c' }), sticks.length);
    cords.name = 'lantern-cords';
    sticks.forEach(([a, b], i) => {
      _d.subVectors(b, a);
      const length = _d.length();
      cords.setMatrixAt(i, _m.compose(a, _q.setFromUnitVectors(_up, _d.normalize()), _s.set(1, length, 1)));
    });
    this.add(cords, false);

    const stem = createWorldMaterial({ vertexColors: true });
    this.poles = new THREE.InstancedMesh(poleGeometry(), stem, plan.poles.length);
    this.poles.name = 'festival-poles';
    const leaf = createWorldMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // Slivers a pixel wide: a line round each would be a scribble (InkEffect).
    leaf.onBeforeCompile = (shader) => {
      applyAtmosphere(shader);
      shader.fragmentShader = shader.fragmentShader.replace(/}\s*$/, `${NO_INK}\n}`);
    };
    leaf.customProgramCacheKey = () => 'festival-leaves';
    const tufts = new THREE.InstancedMesh(tuftGeometry(), leaf, plan.poles.length);
    tufts.name = 'festival-leaves';
    plan.poles.forEach(({ position, height }, i) => {
      surfaceTurn(position, i * 1.9, _q);
      const thick = height > 4.5 ? 1.45 : 1;
      this.poles.setMatrixAt(i, _m.compose(position, _q, _s.set(thick, height, thick)));
      _p.copy(position).addScaledVector(_d.copy(position).normalize(), height);
      tufts.setMatrixAt(i, _m.compose(_p, _q, _s.setScalar(height > 4.5 ? 1.7 : 1.1)));
    });
    this.add(this.poles, true);
    this.add(tufts, true);
  }

  /**
   * How far a district has woken (0–1, running up as it lights) and how
   * brightly its lanterns burn at this hour (0–1).
   */
  light(district: DistrictId, level: number, burning: number): void {
    const lit = this.districts.get(district);
    if (!lit) return;
    lit.uLevel.value = level;
    lit.uBurn.value = STRENGTH * Math.max(BY_DAY, burning);
  }

  update(dt: number): void {
    this.time.value += dt;
  }

  private add(mesh: THREE.InstancedMesh, castShadow: boolean): void {
    mesh.castShadow = castShadow;
    mesh.receiveShadow = false;
    // Static, and all over the planet: only what is this side of the horizon is drawn.
    mesh.userData.horizonCull = true;
    this.group.add(mesh);
  }

  private paperMaterial(map: THREE.Texture | null, lit: Lit): THREE.MeshToonMaterial {
    const material = new THREE.MeshToonMaterial({ map, gradientMap: toonGradient() });
    material.name = 'paper_lantern';
    material.onBeforeCompile = (shader) => {
      applyAtmosphere(shader);
      Object.assign(shader.uniforms, lit, { uStringTime: this.time, uFlame: { value: FLAME } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${PARS}`)
        .replace('#include <begin_vertex>', SWING);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uFlame;\nuniform float uBurn;\nvarying float vLit;')
        .replace('#include <emissivemap_fragment>', GLOW)
        .replace('#include <aomap_fragment>', HELD);
    };
    material.customProgramCacheKey = () => 'paper-lantern';
    return material;
  }

  dispose(): void {
    for (const child of this.group.children) {
      const mesh = child as THREE.InstancedMesh;
      mesh.geometry.dispose();
      const material = mesh.material as THREE.MeshToonMaterial;
      material.map?.dispose();
      material.dispose();
      mesh.dispose();
    }
  }
}

/** Upright at a point on the sphere, turned by `yaw`. */
function surfaceTurn(at: THREE.Vector3, yaw: number, out: THREE.Quaternion): THREE.Quaternion {
  out.copy(surfaceQuaternion(at));
  return out.multiply(_spin.setFromAxisAngle(_up, yaw));
}
