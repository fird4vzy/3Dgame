import * as THREE from 'three';
import { makeRng } from '@core/math/rng';
import type { EventBus } from '@core/events/EventBus';
import { SEA_LEVEL_RADIUS } from '@config/constants';
import { loadStylisedModel } from '@engine/render/stylise';
import { flatten, orientToSurface } from '@engine/render/instancedProp';
import { horizonReach } from '@engine/render/HorizonInstances';
import { applyAtmosphere } from '@engine/render/Atmosphere';
import { PlanetTerrain } from './PlanetTerrain';
import { surfacePoint } from './placement';
import type { WorldLayout } from './layout';
import { DISTRICTS } from '../../data/content';
import { BUTTERFLIES_PER_GARDEN, BUTTERFLY_GARDENS_PER_DISTRICT, GULLS, PONDS } from '../../data/wildlife';

/**
 * Koi in the shallows, frogs on the banks, butterflies over the grass
 * (docs/40).
 *
 * Three generated models, each one InstancedMesh, so all of them together
 * are three draw calls. What makes them alive is not the models but what they
 * do about the courier: the koi dart off when she comes to the water's edge,
 * a frog hops away from her feet (into the water if that is where away is),
 * and a butterfly that has settled lifts off as she comes close. By night the
 * butterflies are gone and the frogs sing; in the rain they sing too.
 *
 * A koi bends as it swims and a butterfly's wings beat, both in the vertex
 * shader from one number per instance worked out here; everything else is
 * the whole body moving, like the cats.
 */

/** Metres the courier can see a creature from: past this it is not drawn. */
const SEEN_WITHIN = 48;
/**
 * How high a koi's middle rides over the water's surface. The water is 90%
 * opaque, so a fish a hand's depth under it would not be there at all: they
 * swim flattened against the surface instead, tinted with the water's colour
 * (`KOI_TINT`), which from the bank reads as a fish just under it.
 */
const KOI_LIFT = 0.012;
/** A koi, nose to tail, and how much of its depth is kept when it is flattened. */
const KOI_LENGTH = 0.55;
const KOI_FLAT = 0.35;
/** A frog sitting, crown to toe; a butterfly's wings, tip to tip. */
const FROG_HEIGHT = 0.11;
const BUTTERFLY_SPAN = 0.18;
/** A gull's wings, tip to tip, and how tall the model is for that span (its wings are raised). */
const GULL_SPAN = 1.4;
const GULL_HEIGHT_PER_SPAN = 0.3 / 0.768;
/**
 * The sea gate is 8.5 m tall and about as wide: a gull within `GATE_CLEAR` m
 * of it, along the ground, is over its top, easing up from 2.5 m further out.
 */
const GATE_TOP = 10.5;
const GATE_CLEAR = 6.5;
/** Gulls are seen from further off than anything on the ground. */
const GULLS_SEEN_WITHIN = 110;
/** Metres from the bank the koi's circle passes: near enough to see from it. */
const KOI_FROM_BANK = 1.0;

/** How near she comes before each kind moves off, in metres along the ground. */
export const SHY = { koi: 3.2, frog: 2.3, butterfly: 1.6 } as const;
/**
 * Koi scatter from someone who comes running (faster than this, m/s) and
 * gather at the bank in front of someone who has stood still this long (s),
 * the way pond koi come up to whoever might feed them.
 */
export const KOI_STARTLE_SPEED = 2.2;
export const KOI_GATHER_AFTER = 1.5;

export interface Pond {
  centre: THREE.Vector3;
  /** Where the koi circle: drawn in toward the nearest bank, so they can be seen from it. */
  swim: THREE.Vector3;
  /** The radius of the circle that keeps them `KOI_FROM_BANK` off that bank. */
  reach: number;
  koi: number;
  /** Bank spots for its frogs, each at the water's edge. */
  banks: THREE.Vector3[];
}

export interface WildlifePlan {
  ponds: Pond[];
  /** Ground points the butterflies keep to. */
  gardens: THREE.Vector3[];
  /** Where the gulls wheel: a point on the sea, how many, and the gate they rise over (docs/42). */
  gulls: { centre: THREE.Vector3; count: number; gate: THREE.Vector3 } | null;
}

/** What the day is like, as the creatures care about it. */
export interface Conditions {
  /** Sine of the sun's height: above zero, it is up. */
  sunHeight: number;
  /** 0 by day, 1 once it is dark. */
  night: number;
  rain: number;
}

// ── planning ─────────────────────────────────────────────────────────────

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _c = new THREE.Vector3();

/** The local up, north and east at a point: the frame every placement uses. */
function frameAt(point: THREE.Vector3): { up: THREE.Vector3; along: THREE.Vector3; side: THREE.Vector3 } {
  const up = point.clone().normalize();
  const along = new THREE.Vector3(0, 1, 0).projectOnPlane(up);
  if (along.lengthSq() < 1e-6) along.set(1, 0, 0).projectOnPlane(up);
  along.normalize();
  return { up, along, side: up.clone().cross(along).normalize() };
}

function ground(direction: THREE.Vector3): THREE.Vector3 {
  const d = direction.clone().normalize();
  return d.multiplyScalar(PlanetTerrain.heightAt(d));
}

/**
 * Bank spots round a pond: dry ground less than a metre up from the water,
 * with water a stride further toward the middle, so a frog there sits at the
 * edge facing in. Spread at least a metre and a quarter apart, nearest the
 * koi first.
 */
export function bankSpots(centre: THREE.Vector3, count: number, avoid: readonly THREE.Vector3[] = []): THREE.Vector3[] {
  const { along, side } = frameAt(centre);
  const found: Array<{ at: THREE.Vector3; r: number }> = [];
  for (let r = 2; r <= 6.4; r += 0.3) {
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2;
      const out = _a.copy(along).multiplyScalar(Math.cos(angle)).addScaledVector(side, Math.sin(angle));
      const at = ground(_b.copy(centre).addScaledVector(out, r));
      const height = at.length();
      if (height < SEA_LEVEL_RADIUS + 0.06 || height > SEA_LEVEL_RADIUS + 1) continue;
      const inward = ground(_c.copy(centre).addScaledVector(out, r - 0.7));
      if (inward.length() > SEA_LEVEL_RADIUS) continue;
      if (avoid.some((p) => p.distanceTo(at) < 1.6)) continue;
      found.push({ at, r });
    }
  }
  found.sort((x, y) => x.r - y.r);
  const chosen: THREE.Vector3[] = [];
  for (const { at } of found) {
    if (chosen.length >= count) break;
    if (chosen.every((p) => p.distanceTo(at) >= 1.25)) chosen.push(at);
  }
  return chosen;
}

/** The nearest dry ground to a point in the water: which way, and how far. */
export function nearestShore(centre: THREE.Vector3): { direction: THREE.Vector3; distance: number } {
  const { along, side } = frameAt(centre);
  for (let r = 1; r <= 8; r += 0.25) {
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2;
      const out = new THREE.Vector3().addScaledVector(along, Math.cos(angle)).addScaledVector(side, Math.sin(angle));
      if (PlanetTerrain.heightAt(_a.copy(centre).addScaledVector(out, r)) > SEA_LEVEL_RADIUS + 0.05) {
        return { direction: out, distance: r };
      }
    }
  }
  return { direction: along.clone(), distance: 8 };
}

/**
 * Where everything lives: the ponds from the data, frogs on their banks, and
 * butterfly gardens in each district's open ground, kept off its houses,
 * stalls and lamps. Deterministic, like the rest of the layout.
 */
export function planWildlife(layout: WorldLayout, seed = 7351): WildlifePlan {
  const standing: THREE.Vector3[] = [];
  for (const district of layout.districts.values()) standing.push(...district.props, ...district.village, ...district.lamps);

  const ponds = PONDS.map((pond) => {
    const centre = surfacePoint(pond.at, 0).normalize().multiplyScalar(SEA_LEVEL_RADIUS);
    // The circle sits so its outer edge passes a metre off the nearest bank.
    const shore = nearestShore(centre);
    const reach = 1.3;
    const shift = Math.max(0, shore.distance - reach - KOI_FROM_BANK);
    const swim = centre.clone().addScaledVector(shore.direction, shift).normalize().multiplyScalar(SEA_LEVEL_RADIUS);
    // The frogs sit on that same near bank, by the koi.
    return { centre, swim, reach, koi: pond.koi, banks: bankSpots(swim, pond.frogs, standing) };
  });

  const rng = makeRng(seed);
  const gardens: THREE.Vector3[] = [];
  for (const district of DISTRICTS) {
    const centre = surfacePoint(district.centre, 0);
    const { along, side } = frameAt(centre);
    let placed = 0;
    for (let attempt = 0; attempt < 60 && placed < BUTTERFLY_GARDENS_PER_DISTRICT; attempt++) {
      const angle = rng() * Math.PI * 2;
      const distance = 7 + rng() * 15;
      const at = ground(
        _a.copy(centre).addScaledVector(along, Math.cos(angle) * distance).addScaledVector(side, Math.sin(angle) * distance),
      );
      if (at.length() < SEA_LEVEL_RADIUS + 0.4) continue;
      if (standing.some((p) => p.distanceTo(at) < 3.2)) continue;
      if (gardens.some((p) => p.distanceTo(at) < 6)) continue;
      gardens.push(at);
      placed++;
    }
  }
  // The gulls wheel over the sea beyond Tidebreak's gate, out from the shore.
  let gulls: WildlifePlan['gulls'] = null;
  const gate = layout.seaTorii?.position;
  const tidebreak = DISTRICTS.find((d) => d.id === 'tidebreak');
  if (gate && tidebreak) {
    const up = gate.clone().normalize();
    const out = gate.clone().sub(surfacePoint(tidebreak.centre, 0)).projectOnPlane(up).normalize();
    const centre = gate.clone().addScaledVector(out, GULLS.beyondGate).normalize().multiplyScalar(SEA_LEVEL_RADIUS);
    gulls = { centre, count: GULLS.count, gate: gate.clone() };
  }
  return { ponds, gardens, gulls };
}

// ── behaviour, kept apart from drawing so it can be tested ──────────────

/** How far apart two points are along the ground, near enough. */
export function groundDistance(a: THREE.Vector3, b: THREE.Vector3): number {
  const up = _a.copy(a).normalize();
  return _b.copy(b).sub(a).projectOnPlane(up).length();
}

/**
 * Where a startled frog lands: away from whoever startled it, a little to one
 * side, a metre or so off. `dive` when that is in the water.
 */
export function frogHop(
  from: THREE.Vector3,
  threat: THREE.Vector3,
  rng: () => number,
): { to: THREE.Vector3; dive: boolean } {
  const up = from.clone().normalize();
  const away = from.clone().sub(threat).projectOnPlane(up);
  if (away.lengthSq() < 1e-6) away.copy(frameAt(from).along);
  away.normalize().applyAxisAngle(up, (rng() - 0.5) * 1.2);
  const landing = ground(from.clone().addScaledVector(away, 0.8 + rng() * 0.5));
  const dive = landing.length() < SEA_LEVEL_RADIUS - 0.02;
  return { to: dive ? landing.normalize().multiplyScalar(SEA_LEVEL_RADIUS) : landing, dive };
}

/** How much of the butterflies there is: all of it in sunshine, none by night or in rain. */
export function butterflyPresence({ sunHeight, rain }: Conditions): number {
  const day = THREE.MathUtils.smoothstep(sunHeight, 0.02, 0.16);
  const dry = 1 - THREE.MathUtils.smoothstep(rain, 0.15, 0.45);
  return day * dry;
}

/** How much of the gulls there is: out by day, in light rain too, but not in a downpour. */
export function gullPresence({ sunHeight, rain }: Conditions): number {
  const day = THREE.MathUtils.smoothstep(sunHeight, -0.03, 0.08);
  const calm = 1 - THREE.MathUtils.smoothstep(rain, 0.6, 0.9);
  return day * calm;
}

/** Whether the frogs sing: in the evening and the night, and in the rain. */
export function frogsSing({ night, rain }: Conditions): boolean {
  return night > 0.35 || rain > 0.35;
}

// ── drawing ──────────────────────────────────────────────────────────────

/** A koi bends from just behind the head, more toward the tail, in a wave that runs down it. */
const KOI_SWIM = /* glsl */ `
{
  float tail = clamp(0.5 - transformed.z / ${KOI_LENGTH.toFixed(3)}, 0.0, 1.0);
  transformed.x += sin(aAnim.x - tail * 3.2) * aAnim.y * tail * tail * 0.1;
}`;
/** Seen through the surface: a third of the colour is the water's. */
const KOI_TINT = /* glsl */ `
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.45, 0.5), 0.32);`;

/**
 * Each wing turns about the body by the angle in `aAnim.y`; the body itself
 * stays put, and the turn comes in across the shoulder, from `from` to `to`
 * metres out from the middle.
 */
const wing = (from: number, to: number): string => /* glsl */ `
  float wingSide = position.x >= 0.0 ? 1.0 : -1.0;
  float wingAngle = wingSide * aAnim.y * smoothstep(${from.toFixed(3)}, ${to.toFixed(3)}, abs(position.x));
  float wingC = cos(wingAngle);
  float wingS = sin(wingAngle);`;
const wingNormal = (from: number, to: number): string => /* glsl */ `
{${wing(from, to)}
  objectNormal = vec3(objectNormal.x * wingC - objectNormal.y * wingS, objectNormal.x * wingS + objectNormal.y * wingC, objectNormal.z);
}`;
const wingVertex = (from: number, to: number): string => /* glsl */ `
{${wing(from, to)}
  transformed = vec3(transformed.x * wingC - transformed.y * wingS, transformed.x * wingS + transformed.y * wingC, transformed.z);
}`;

interface Body {
  mesh: THREE.InstancedMesh;
  anim: THREE.InstancedBufferAttribute;
}

async function loadBody(
  url: string,
  height: number,
  capacity: number,
  shape: (geometry: THREE.BufferGeometry) => void,
  shader: { key: string; normal?: string; vertex: string; fragment?: string } | null,
  castShadow: boolean,
): Promise<Body | null> {
  if (capacity === 0) return null;
  let model: THREE.Object3D;
  try {
    // Their own colours: a koi pulled toward the valley's tint is a koi gone grey.
    model = await loadStylisedModel(url, { height, anchor: 'feet', harmonise: 0 });
  } catch (error) {
    console.warn(`[wildlife] ${url} did not load; going without`, error);
    return null;
  }
  const flat = flatten(model);
  if (!flat) return null;
  shape(flat.geometry);
  flat.geometry.computeBoundingSphere();

  const anim = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  anim.setUsage(THREE.DynamicDrawUsage);
  flat.geometry.setAttribute('aAnim', anim);

  const material = flat.material;
  if (shader) {
    material.onBeforeCompile = (program) => {
      // Its own hook replaces the default one, which brings the air.
      applyAtmosphere(program);
      let vertex = program.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aAnim;');
      if (shader.normal) vertex = vertex.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${shader.normal}`);
      program.vertexShader = vertex.replace('#include <begin_vertex>', `#include <begin_vertex>\n${shader.vertex}`);
      if (shader.fragment) {
        program.fragmentShader = program.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>\n${shader.fragment}`,
        );
      }
    };
    material.customProgramCacheKey = () => shader.key;
  }

  const mesh = new THREE.InstancedMesh(flat.geometry, material, capacity);
  mesh.name = url.split('/').pop() ?? 'wildlife';
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  // Instances span the planet; the horizon test below is per instance.
  mesh.frustumCulled = false;
  mesh.count = 0;
  return { mesh, anim };
}

/** Put a model's middle at its origin, so it turns and bends about itself. */
function centre(geometry: THREE.BufferGeometry, keepFeet = false): void {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  const middle = box.getCenter(new THREE.Vector3());
  geometry.translate(-middle.x, keepFeet ? 0 : -middle.y, -middle.z);
}

// ── the creatures ────────────────────────────────────────────────────────

interface Koi {
  pond: number;
  angle: number;
  radius: number;
  /** Radians a second round the pond, signed. */
  speed: number;
  swim: number;
  dart: number;
  phase: number;
  /** Where in the crowd at the bank this one waits, radians either side of her. */
  slot: number;
  /** 0 circling, 1 crowded at the bank in front of her. */
  gather: number;
}

interface Gull {
  angle: number;
  radius: number;
  /** Radians a second round the circle, signed. */
  speed: number;
  /** Metres over the sea. */
  height: number;
  phase: number;
  /** Wingbeat phase, and beats left in this bout of flapping. */
  flap: number;
  beats: number;
  flapIn: number;
  presence: number;
}

interface Frog {
  pond: number;
  home: THREE.Vector3;
  at: THREE.Vector3;
  yaw: number;
  state: 'sit' | 'hop' | 'under';
  /** Seconds into a hop, or left under water. */
  t: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  dive: boolean;
  puff: number;
  breath: number;
  turn: number;
}

interface Butterfly {
  anchor: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  target: THREE.Vector3;
  retarget: number;
  flap: number;
  /** Seconds of rest left; 0 in flight. */
  rest: number;
  landIn: number;
  /** Coming down onto the place in `target`, chosen once; for how long. */
  landing: boolean;
  landClock: number;
  presence: number;
  /** For one drawn to a meadow: seconds it stays, counting down; null for a resident. */
  visiting: number | null;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _tilt = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _d = new THREE.Vector3();
const _x = new THREE.Vector3(1, 0, 0);
const _z = new THREE.Vector3(0, 0, 1);

/** Yaw about the local up at `at` that faces along `direction`. */
function yawAt(at: THREE.Vector3, direction: THREE.Vector3): number {
  const { along, side } = frameAt(at);
  return Math.atan2(direction.dot(side), direction.dot(along));
}

export class Wildlife {
  readonly group = new THREE.Group();
  private koiBody: Body | null = null;
  private frogBody: Body | null = null;
  private butterflyBody: Body | null = null;
  private gullBody: Body | null = null;
  private readonly gulls: Gull[] = [];
  private gullCallIn = 4;
  private readonly koi: Koi[] = [];
  private readonly frogs: Frog[] = [];
  private readonly butterflies: Butterfly[] = [];
  private readonly frames: Array<ReturnType<typeof frameAt>>;
  private readonly croakIn: number[];
  private readonly plopIn: number[];
  private readonly rng: () => number;
  private time = 0;
  private gullFrame: ReturnType<typeof frameAt> | null = null;
  /** Open flowers near a point, for butterflies to sit on: the meadows she sows (docs/42). */
  private flowers: ((near: THREE.Vector3, radius: number) => THREE.Vector3[]) | null = null;
  /** Where she was last frame, how fast she is going, and how long she has stood. */
  private readonly lastPlayer = new THREE.Vector3();
  private playerSpeed = 0;
  private stillFor = 0;

  constructor(
    private readonly plan: WildlifePlan,
    private readonly bus: EventBus | null = null,
    seed = 2207,
  ) {
    this.group.name = 'wildlife';
    const rng = (this.rng = makeRng(seed));
    this.frames = plan.ponds.map((pond) => frameAt(pond.swim));
    this.croakIn = plan.ponds.map(() => 2 + rng() * 4);
    this.plopIn = plan.ponds.map(() => 0);

    plan.ponds.forEach((pond, index) => {
      for (let i = 0; i < pond.koi; i++) {
        this.koi.push({
          pond: index,
          angle: rng() * Math.PI * 2,
          radius: pond.reach * (0.4 + rng() * 0.45),
          speed: (0.32 + rng() * 0.22) * (rng() < 0.5 ? -1 : 1),
          swim: rng() * Math.PI * 2,
          dart: 0,
          phase: rng() * Math.PI * 2,
          slot: (rng() - 0.5) * 0.9,
          gather: 0,
        });
      }
      for (const bank of pond.banks) {
        const inward = pond.centre.clone().sub(bank).projectOnPlane(bank.clone().normalize()).normalize();
        this.frogs.push({
          pond: index,
          home: bank.clone(),
          at: bank.clone(),
          yaw: yawAt(bank, inward),
          state: 'sit',
          t: 0,
          from: bank.clone(),
          to: bank.clone(),
          dive: false,
          puff: 0,
          breath: rng() * Math.PI * 2,
          turn: 4 + rng() * 8,
        });
      }
    });

    for (const garden of plan.gardens) {
      for (let i = 0; i < BUTTERFLIES_PER_GARDEN; i++) this.butterflies.push(this.newButterfly(garden, null));
    }
    if (plan.gulls) {
      for (let i = 0; i < plan.gulls.count; i++) {
        const radius = 8 + rng() * 6;
        this.gulls.push({
          angle: rng() * Math.PI * 2,
          radius,
          // Five metres a second or so, all one way round, as a flock wheels.
          speed: (4.5 + rng() * 1.5) / radius,
          height: 5 + rng() * 4,
          phase: rng() * Math.PI * 2,
          flap: 0,
          beats: 0,
          flapIn: 1 + rng() * 6,
          presence: 1,
        });
      }
    }
    // Six spare, for the meadows she sows.
    for (let i = 0; i < 6; i++) {
      const spare = this.newButterfly(plan.gardens[0] ?? new THREE.Vector3(0, SEA_LEVEL_RADIUS, 0), 0);
      this.butterflies.push(spare);
    }
  }

  /** Load the three models. A creature that does not arrive is simply not there. */
  async load(baseUrl = ''): Promise<void> {
    const [koi, frog, butterfly, gull] = await Promise.all([
      loadBody(
        `${baseUrl}assets/models/koi.glb`,
        KOI_LENGTH * 0.553,
        this.koi.length,
        (g) => {
          centre(g);
          g.scale(1, KOI_FLAT, 1);
        },
        { key: 'koi-swim', vertex: KOI_SWIM, fragment: KOI_TINT },
        false,
      ),
      loadBody(`${baseUrl}assets/models/frog.glb`, FROG_HEIGHT, this.frogs.length, (g) => centre(g, true), null, true),
      loadBody(
        `${baseUrl}assets/models/butterfly.glb`,
        // The model stands upright, wings in the picture plane: as tall as it
        // is from head to tail, which is 0.58 of its span.
        BUTTERFLY_SPAN * 0.584,
        this.butterflies.length,
        (g) => {
          // Lay it flat, head forward (+Z), the patterned side up: (x, y, z) → (−x, z, y).
          g.applyMatrix4(new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1));
          centre(g);
        },
        { key: 'butterfly-wings', normal: wingNormal(0.002, 0.011), vertex: wingVertex(0.002, 0.011) },
        false,
      ),
      // Head forward and wings across already; it only has to be centred to
      // bank about itself. The wings bend at the shoulders, a hand out from
      // the middle.
      loadBody(
        `${baseUrl}assets/models/gull.glb`,
        GULL_SPAN * GULL_HEIGHT_PER_SPAN,
        this.gulls.length,
        (g) => centre(g),
        { key: 'gull-wings', normal: wingNormal(0.06, 0.18), vertex: wingVertex(0.06, 0.18) },
        false,
      ),
    ]);
    this.koiBody = koi;
    this.frogBody = frog;
    this.butterflyBody = butterfly;
    this.gullBody = gull;
    for (const body of [koi, frog, butterfly, gull]) if (body) this.group.add(body.mesh);
  }

  /** Where open flowers are, so a butterfly can settle on one rather than on the grass. */
  setFlowers(source: (near: THREE.Vector3, radius: number) => THREE.Vector3[]): void {
    this.flowers = source;
  }

  /** A meadow sown in daylight draws three butterflies to it for a while. */
  attract(point: THREE.Vector3, conditions: Conditions): void {
    if (butterflyPresence(conditions) < 0.5) return;
    const anchor = ground(point);
    let sent = 0;
    for (const b of this.butterflies) {
      if (b.visiting === null || b.visiting > 0 || sent >= 3) continue;
      const { along, side, up } = frameAt(anchor);
      const angle = this.rng() * Math.PI * 2;
      b.anchor.copy(anchor);
      b.pos
        .copy(anchor)
        .addScaledVector(along, Math.cos(angle) * 3.5)
        .addScaledVector(side, Math.sin(angle) * 3.5)
        .addScaledVector(up, 1.4);
      b.vel.set(0, 0, 0);
      b.rest = 0;
      b.presence = 0;
      b.retarget = 0;
      b.visiting = 75;
      sent++;
    }
  }

  update(dt: number, player: THREE.Vector3, viewer: THREE.Vector3, conditions: Conditions): void {
    this.time += dt;
    // How she is moving: the koi care whether she comes running or stands.
    if (this.time > dt && dt > 0) {
      const speed = player.distanceTo(this.lastPlayer) / dt;
      this.playerSpeed += (speed - this.playerSpeed) * Math.min(1, dt * 6);
    }
    this.lastPlayer.copy(player);
    this.stillFor = this.playerSpeed < 0.3 ? this.stillFor + dt : 0;
    const viewerRadius = viewer.length();
    const seen = (at: THREE.Vector3, top: number): boolean =>
      at.distanceTo(viewer) < SEEN_WITHIN &&
      at.angleTo(viewer) < horizonReach(SEA_LEVEL_RADIUS - 0.5, viewerRadius, at.length() + top) + 0.02;

    this.updateKoi(dt, player, seen);
    this.updateFrogs(dt, player, conditions, seen);
    this.updateButterflies(dt, player, conditions, seen);
    this.updateGulls(dt, player, viewer, viewerRadius, conditions);
  }

  /**
   * The gulls wheel over the sea, all one way round, gliding mostly, banked
   * into the turn, now and then a few wingbeats; by day they cry when she
   * is near enough to hear them.
   */
  private updateGulls(
    dt: number,
    player: THREE.Vector3,
    viewer: THREE.Vector3,
    viewerRadius: number,
    conditions: Conditions,
  ): void {
    const plan = this.plan.gulls;
    if (!plan) return;
    const wanted = gullPresence(conditions);
    const { along, side } = this.gullFrame ?? (this.gullFrame = frameAt(plan.centre));

    if (wanted > 0.5 && plan.centre.distanceTo(player) < 60) {
      this.gullCallIn -= dt;
      if (this.gullCallIn <= 0) {
        this.gullCallIn = 7 + this.rng() * 10;
        const caller = this.gulls[Math.floor(this.rng() * this.gulls.length)];
        if (caller) {
          this.gullAt(caller, plan.centre, along, side, _p);
          this.bus?.emit('wildlife:gull', { x: _p.x, y: _p.y, z: _p.z });
        }
      }
    }

    const body = this.gullBody;
    let drawn = 0;
    for (const gull of this.gulls) {
      gull.presence = THREE.MathUtils.clamp(gull.presence + Math.sign(wanted - gull.presence) * dt * 0.4, 0, 1);
      if (Math.abs(wanted - gull.presence) < dt * 0.4) gull.presence = wanted;
      gull.angle += gull.speed * dt;

      // A bout of flapping every few seconds, then gliding again.
      gull.flapIn -= dt;
      if (gull.beats <= 0 && gull.flapIn <= 0) {
        gull.beats = 2 + Math.floor(this.rng() * 3);
        gull.flapIn = 3 + this.rng() * 5;
      }
      let wing = 0;
      if (gull.beats > 0) {
        const before = Math.floor(gull.flap / (Math.PI * 2));
        gull.flap += dt * Math.PI * 2 * 2.4;
        if (Math.floor(gull.flap / (Math.PI * 2)) > before) gull.beats--;
        wing = 0.42 * Math.sin(gull.flap);
      }

      if (!body || gull.presence <= 0) continue;
      this.gullAt(gull, plan.centre, along, side, _p);
      if (_p.distanceTo(viewer) > GULLS_SEEN_WITHIN) continue;
      if (_p.angleTo(viewer) > horizonReach(SEA_LEVEL_RADIUS - 0.5, viewerRadius, _p.length()) + 0.02) continue;
      // Along the circle the way it is flying, rolled into the turn: a turn
      // to the left drops the left wing (the model's +X).
      this.gullAt(gull, plan.centre, along, side, _d, 0.05);
      _d.sub(_p).normalize();
      const bank = -Math.sign(gull.speed) * (0.24 + 0.08 * Math.sin(this.time * 0.4 + gull.phase));
      _q.copy(orientToSurface(_p, yawAt(_p, _d))).multiply(_tilt.setFromAxisAngle(_z, bank));
      _m.compose(_p, _q, _s.setScalar(gull.presence));
      body.mesh.setMatrixAt(drawn, _m);
      body.anim.setXYZ(drawn, 0, wing, 0);
      drawn++;
    }
    if (body) this.finish(body, drawn);
  }

  /** Where a gull is on its circle, `ahead` radians further round. */
  private gullAt(
    gull: Gull,
    centre: THREE.Vector3,
    along: THREE.Vector3,
    side: THREE.Vector3,
    out: THREE.Vector3,
    ahead = 0,
  ): THREE.Vector3 {
    const angle = gull.angle + Math.sign(gull.speed) * ahead;
    const radius = gull.radius + 1.5 * Math.sin(this.time * 0.17 + gull.phase);
    let height = gull.height + 0.9 * Math.sin(this.time * 0.23 + gull.phase * 1.7);
    out
      .copy(centre)
      .addScaledVector(along, Math.cos(angle) * radius)
      .addScaledVector(side, Math.sin(angle) * radius)
      .normalize();
    // Up and over the gate, not through its beams.
    const gate = this.plan.gulls?.gate;
    if (gate) {
      const near = groundDistance(_c.copy(out).multiplyScalar(SEA_LEVEL_RADIUS), gate);
      const lift = 1 - THREE.MathUtils.smoothstep(near, GATE_CLEAR, GATE_CLEAR + 2.5);
      height += Math.max(0, GATE_TOP - height) * lift;
    }
    return out.multiplyScalar(SEA_LEVEL_RADIUS + height);
  }

  private updateKoi(dt: number, player: THREE.Vector3, seen: (at: THREE.Vector3, top: number) => boolean): void {
    const body = this.koiBody;
    let drawn = 0;
    for (let i = 0; i < this.plopIn.length; i++) this.plopIn[i] = Math.max(0, this.plopIn[i]! - dt);
    for (const fish of this.koi) {
      const pond = this.plan.ponds[fish.pond]!;
      const { along, side } = this.frames[fish.pond]!;
      const position = (angle: number, out: THREE.Vector3): THREE.Vector3 => {
        const radius = Math.min(pond.reach, fish.radius + 0.18 * Math.sin(this.time * 0.31 + fish.phase));
        return out
          .copy(pond.swim)
          .addScaledVector(along, Math.cos(angle) * radius)
          .addScaledVector(side, Math.sin(angle) * radius)
          .normalize()
          .multiplyScalar(SEA_LEVEL_RADIUS + KOI_LIFT + 0.006 * Math.sin(this.time * 0.8 + fish.phase));
      };
      position(fish.angle, _p);

      // She comes running to the edge: they scatter.
      const near = groundDistance(_p, player) < SHY.koi;
      if (fish.dart <= 0 && near && this.playerSpeed > KOI_STARTLE_SPEED) {
        fish.dart = 1.4 + this.rng() * 0.6;
        fish.gather = 0;
        if (this.plopIn[fish.pond] === 0) {
          this.plopIn[fish.pond] = 3;
          this.bus?.emit('wildlife:plop', { x: _p.x, y: _p.y, z: _p.z });
        }
      }
      const darting = fish.dart > 0;
      fish.dart = Math.max(0, fish.dart - dt);

      // She stands on their bank: they come to her, and wait.
      const atBank = groundDistance(pond.swim, player) < pond.reach + 4;
      const gathering = !darting && atBank && this.stillFor > KOI_GATHER_AFTER;
      fish.gather = THREE.MathUtils.clamp(fish.gather + (gathering ? dt * 0.5 : -dt * 0.35), 0, 1);
      let heading = Math.sign(fish.speed);
      if (fish.gather > 0) {
        // Round toward the side of the circle facing her, each to its own place.
        _d.copy(player).sub(pond.swim);
        const toward = Math.atan2(_d.dot(side), _d.dot(along)) + fish.slot;
        const delta = Math.atan2(Math.sin(toward - fish.angle), Math.cos(toward - fish.angle));
        const step = Math.abs(fish.speed) * 1.6 * dt * fish.gather;
        fish.angle += THREE.MathUtils.clamp(delta, -step, step);
        fish.radius += (pond.reach * 0.97 - fish.radius) * Math.min(1, dt * 0.8 * fish.gather);
        if (Math.abs(delta) > 0.05) heading = Math.sign(delta);
      }
      if (fish.gather < 0.5 || darting) fish.angle += fish.speed * (darting ? 3.4 : 1) * dt * (1 - fish.gather);
      fish.swim += dt * Math.PI * 2 * (darting ? 3.2 : 1.3 - 0.5 * fish.gather);

      if (!body || !seen(_p, 0.2)) continue;
      // Heading: along the circle, the way it is going; crowded at the bank,
      // turned to face her.
      position(fish.angle + heading * 0.05, _d).sub(_p).normalize();
      if (fish.gather > 0.6) _d.lerp(_c.copy(player).sub(_p).projectOnPlane(_p.clone().normalize()).normalize(), fish.gather);
      _q.copy(orientToSurface(_p, yawAt(_p, _d.normalize())));
      _m.compose(_p, _q, _s.setScalar(1));
      body.mesh.setMatrixAt(drawn, _m);
      body.anim.setXYZ(drawn, fish.swim, darting ? 1.4 : 0.7, 0);
      drawn++;
    }
    if (body) this.finish(body, drawn);
  }

  private updateFrogs(
    dt: number,
    player: THREE.Vector3,
    conditions: Conditions,
    seen: (at: THREE.Vector3, top: number) => boolean,
  ): void {
    // The chorus: one frog at a time, somewhere she can hear it.
    if (frogsSing(conditions)) {
      this.plan.ponds.forEach((pond, index) => {
        if (pond.centre.distanceTo(player) > 24) return;
        this.croakIn[index] = this.croakIn[index]! - dt;
        if (this.croakIn[index]! > 0) return;
        this.croakIn[index] = 2.5 + this.rng() * 4.5;
        const singers = this.frogs.filter((f) => f.pond === index && f.state === 'sit');
        const singer = singers[Math.floor(this.rng() * singers.length)];
        if (!singer) return;
        singer.puff = 0.45;
        this.bus?.emit('wildlife:croak', { x: singer.at.x, y: singer.at.y, z: singer.at.z });
      });
    }

    const body = this.frogBody;
    let drawn = 0;
    for (const frog of this.frogs) {
      frog.puff = Math.max(0, frog.puff - dt);
      frog.breath += dt * 2.2;

      if (frog.state === 'sit') {
        if (groundDistance(frog.at, player) < SHY.frog) {
          const hop = frogHop(frog.at, player, this.rng);
          frog.from.copy(frog.at);
          frog.to.copy(hop.to);
          frog.dive = hop.dive;
          frog.yaw = yawAt(frog.at, _d.copy(hop.to).sub(frog.at).normalize());
          frog.state = 'hop';
          frog.t = 0;
        } else {
          frog.turn -= dt;
          if (frog.turn <= 0) {
            frog.turn = 5 + this.rng() * 9;
            frog.yaw += (this.rng() - 0.5) * 1.1;
          }
          // Back home while nobody is looking, if a hop took it far off.
          if (frog.at.distanceTo(frog.home) > 4 && frog.home.distanceTo(player) > 16) frog.at.copy(frog.home);
        }
      } else if (frog.state === 'hop') {
        frog.t += dt;
        if (frog.t >= 0.42) {
          frog.at.copy(frog.to);
          if (frog.dive) {
            frog.state = 'under';
            frog.t = 12 + this.rng() * 8;
            this.bus?.emit('wildlife:plop', { x: frog.to.x, y: frog.to.y, z: frog.to.z });
          } else {
            frog.state = 'sit';
          }
        }
      } else {
        frog.t -= dt;
        // It comes back out on its own bank when she has gone.
        if (frog.t <= 0 && frog.home.distanceTo(player) > 8) {
          frog.at.copy(frog.home);
          frog.state = 'sit';
        }
      }

      if (!body || frog.state === 'under' || !seen(frog.at, 0.15)) continue;
      const up = _d.copy(frog.at).normalize();
      if (frog.state === 'hop') {
        const k = Math.min(1, frog.t / 0.42);
        _p.copy(frog.from).lerp(frog.to, k).addScaledVector(up, 4 * 0.26 * k * (1 - k));
        // Nose up leaving, nose down landing.
        _tilt.setFromAxisAngle(_x, (k - 0.5) * 0.9);
      } else {
        _p.copy(frog.at);
        _tilt.identity();
      }
      _q.copy(orientToSurface(_p, frog.yaw)).multiply(_tilt);
      // Breathing, and the throat filling for a croak.
      const puff = frog.puff > 0 ? Math.sin((frog.puff / 0.45) * Math.PI) * 0.09 : 0;
      _s.set(1 + puff, 1 + Math.sin(frog.breath) * 0.02 + puff * 0.5, 1 + puff * 0.4);
      _m.compose(_p, _q, _s);
      body.mesh.setMatrixAt(drawn, _m);
      body.anim.setXYZ(drawn, 0, 0, 0);
      drawn++;
    }
    if (body) this.finish(body, drawn);
  }

  private updateButterflies(
    dt: number,
    player: THREE.Vector3,
    conditions: Conditions,
    seen: (at: THREE.Vector3, top: number) => boolean,
  ): void {
    const wanted = butterflyPresence(conditions);
    const body = this.butterflyBody;
    let drawn = 0;
    for (const b of this.butterflies) {
      if (b.visiting !== null) {
        b.visiting = Math.max(0, b.visiting - dt);
        if (b.visiting === 0 && b.presence <= 0) continue;
      }
      const goal = b.visiting === null ? wanted : b.visiting > 2 ? wanted : 0;
      b.presence = THREE.MathUtils.clamp(b.presence + Math.sign(goal - b.presence) * dt * 0.6, 0, 1);
      if (Math.abs(goal - b.presence) < dt * 0.6) b.presence = goal;
      if (b.presence <= 0) continue;

      const up = frameAt(b.pos).up;
      const near = groundDistance(b.pos, player) < SHY.butterfly && b.pos.distanceTo(player) < 2.4;
      if (b.rest > 0) {
        b.rest = near ? 0 : Math.max(0, b.rest - dt);
        b.flap += dt * Math.PI * 2 * 0.5;
        if (b.rest === 0) {
          b.retarget = 0;
          b.vel.copy(up).multiplyScalar(0.8);
        }
      } else {
        b.landIn -= dt;
        b.retarget -= dt;
        if (near) {
          // Off, away from her, and not down again for a moment.
          const away = b.pos.clone().sub(player).projectOnPlane(up).normalize();
          b.target.copy(b.pos).addScaledVector(away, 2.2).addScaledVector(up, 0.6);
          b.retarget = 1.5;
          b.landing = false;
          if (b.landIn <= 0) b.landIn = 3 + this.rng() * 3;
        } else if (b.landIn <= 0) {
          // Down onto a flower near home, or the grass if there is none. The
          // place is chosen once: chosen afresh every frame, the target hopped
          // about and a butterfly only ever came down by chance.
          if (!b.landing) {
            b.landing = true;
            b.landClock = 0;
            b.target.copy(this.perch(b));
          }
          b.landClock += dt;
          if (b.pos.distanceTo(b.target) < 0.05) {
            b.pos.copy(b.target);
            b.rest = 3 + this.rng() * 4;
            b.landIn = 7 + this.rng() * 9;
            b.vel.set(0, 0, 0);
            b.landing = false;
          } else if (b.landClock > 12) {
            b.landing = false;
            b.landIn = 4 + this.rng() * 6;
            b.retarget = 0;
          }
        } else if (b.retarget <= 0) {
          b.target.copy(this.wander(b.anchor, 0.35, 1.5));
          b.retarget = 1.2 + this.rng() * 1.6;
        }
        if (b.rest === 0) {
          // Steer, gently, with a flutter in it.
          _d.copy(b.target).sub(b.pos);
          const distance = _d.length();
          const landing = b.landing;
          // Coming in to land: quick across the meadow, slowing over the last half metre.
          const speed = landing ? Math.min(0.95, distance * 1.8) : 1.1;
          _d.multiplyScalar(speed / Math.max(distance, 1e-3)).sub(b.vel);
          b.vel.addScaledVector(_d, Math.min(1, dt * 2.6));
          b.flap += dt * Math.PI * 2 * 6.5;
          const bob = landing ? 0 : Math.cos(b.flap / 3) * 0.35;
          b.pos.addScaledVector(b.vel, dt).addScaledVector(up, bob * dt);
          // Never into the ground.
          const floor = PlanetTerrain.heightAt(_p.copy(b.pos).normalize()) + 0.04;
          if (b.pos.length() < floor) b.pos.normalize().multiplyScalar(floor);
        }
      }

      if (!body || !seen(b.pos, 0.1)) continue;
      const resting = b.rest > 0;
      const wing = resting
        ? 1.25 - 0.95 * Math.pow(Math.max(0, Math.sin(b.flap)), 2)
        : 0.15 + 0.95 * (0.5 + 0.5 * Math.sin(b.flap));
      const heading = b.vel.lengthSq() > 1e-4 ? _d.copy(b.vel).projectOnPlane(up).normalize() : frameAt(b.pos).along;
      _q.copy(orientToSurface(b.pos, yawAt(b.pos, heading)));
      _m.compose(b.pos, _q, _s.setScalar(b.presence));
      body.mesh.setMatrixAt(drawn, _m);
      body.anim.setXYZ(drawn, 0, wing, 0);
      drawn++;
    }
    if (body) this.finish(body, drawn);
  }

  private newButterfly(anchor: THREE.Vector3, visiting: number | null): Butterfly {
    const pos = this.wander(anchor, 0.5, 1.4);
    return {
      anchor: anchor.clone(),
      pos,
      vel: new THREE.Vector3(),
      target: pos.clone(),
      retarget: this.rng() * 2,
      flap: this.rng() * Math.PI * 2,
      rest: 0,
      landIn: 4 + this.rng() * 10,
      landing: false,
      landClock: 0,
      presence: visiting === null ? 1 : 0,
      visiting,
    };
  }

  /** Where a butterfly comes down: an open flower near home no other is on, or the grass. */
  private perch(b: Butterfly): THREE.Vector3 {
    const flowers = this.flowers?.(b.anchor, 3.5) ?? [];
    const free = flowers.filter((flower) =>
      this.butterflies.every((o) => o === b || !(o.landing || o.rest > 0) || o.target.distanceTo(flower) > 0.12),
    );
    if (free.length > 0) return free[Math.floor(this.rng() * free.length)]!.clone();
    return this.wander(b.anchor, 0.06, 0.06);
  }

  /** A point near `anchor`, between `low` and `high` metres over the ground there. */
  private wander(anchor: THREE.Vector3, low: number, high: number): THREE.Vector3 {
    const { along, side } = frameAt(anchor);
    const angle = this.rng() * Math.PI * 2;
    const distance = Math.sqrt(this.rng()) * 2.6;
    const spot = ground(
      _c.copy(anchor).addScaledVector(along, Math.cos(angle) * distance).addScaledVector(side, Math.sin(angle) * distance),
    );
    if (spot.length() < SEA_LEVEL_RADIUS + 0.05) spot.copy(anchor);
    return spot.addScaledVector(spot.clone().normalize(), low + this.rng() * (high - low));
  }

  private finish(body: Body, drawn: number): void {
    body.mesh.count = drawn;
    body.mesh.instanceMatrix.needsUpdate = true;
    body.anim.needsUpdate = true;
  }

  /** Every koi, frog and butterfly as the planet has them, for the tools. */
  get census(): { koi: number; frogs: number; butterflies: number; gulls: number; ponds: number; gardens: number } {
    return {
      gulls: this.gulls.length,
      koi: this.koi.length,
      frogs: this.frogs.length,
      butterflies: this.butterflies.filter((b) => b.visiting === null).length,
      ponds: this.plan.ponds.length,
      gardens: this.plan.gardens.length,
    };
  }

  dispose(): void {
    for (const body of [this.koiBody, this.frogBody, this.butterflyBody, this.gullBody]) {
      body?.mesh.geometry.dispose();
      (body?.mesh.material as THREE.Material | undefined)?.dispose();
    }
  }
}
