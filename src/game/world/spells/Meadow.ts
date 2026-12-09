import * as THREE from 'three';
import { SEA_LEVEL_RADIUS } from '@config/constants';
import type { BvhWorld } from '@engine/physics/BvhWorld';
import { createWorldMaterial } from '@engine/render/WorldMaterial';
import { applyAtmosphere } from '@engine/render/Atmosphere';
import { NO_INK } from '@engine/render/InkEffect';
import { PlanetTerrain } from '../PlanetTerrain';
import { MEADOW } from '../../../data/spells';

/**
 * Flower height, metres, before each one's own scale. Tall enough to stand
 * out of the grass, which reaches her knee: shorter, and the meadow is
 * sown into the grass and never seen.
 */
const HEIGHT = 0.44;
const PETALS = 5;
const PETAL_LENGTH = 0.1;
const PETAL_WIDTH = 0.055;
/** How far the petals lift from flat, radians: a cup, not a plate. */
const PETAL_LIFT = 0.42;
/** Seconds a flower takes to close when the planet needs the room. */
const WILT_SECONDS = 1.2;

/**
 * One cast's colours: a main bloom, a second, and an accent that is rare.
 * The valley's own palette — lantern gold, blossom, dusk — and never one flower
 * in one blue, which would be somebody else's.
 */
export const MEADOW_PALETTES: ReadonlyArray<readonly [string, string, string]> = [
  ['#fff3d6', '#ffc94f', '#f08a4b'],
  ['#f6b8cc', '#fff0f3', '#d9576f'],
  ['#c4b2f0', '#f3efff', '#ffd36b'],
  ['#ffffff', '#ffe27a', '#9ec7ef'],
  ['#ffa27f', '#ffe3c2', '#c8402f'],
];

const _up = new THREE.Vector3();
const _tanA = new THREE.Vector3();
const _tanB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _origin = new THREE.Vector3();
const _down = new THREE.Vector3();
const _matrix = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _colour = new THREE.Color();
const _twist = new THREE.Quaternion();
const _tilt = new THREE.Quaternion();
const _axis = new THREE.Vector3();

/**
 * A flower: a stem, five petals lifted into a cup, and a heart. Built at the
 * origin, standing up +Y. `aTint` is 1 on the petals, which take the
 * instance's colour, and 0 on the stem and the heart, which keep their own.
 */
export function flowerGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const tints: number[] = [];
  const stem = new THREE.Color('#5d8f3a');
  const leaf = new THREE.Color('#78a843');
  const petal = new THREE.Color('#ffffff');
  const heart = new THREE.Color('#f2b632');

  const push = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    colour: THREE.Color,
    tint: number,
    normal?: THREE.Vector3,
  ): void => {
    const n = normal ?? new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const v of [a, b, c]) {
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      colours.push(colour.r, colour.g, colour.b);
      tints.push(tint);
    }
  };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  // Stem: two crossed slivers, so it has width from every side.
  const w = 0.007;
  for (const [x, z] of [
    [w, 0],
    [0, w],
  ] as const) {
    const up = v(0, 0, 1).set(z === 0 ? 0 : 1, 0, z === 0 ? 1 : 0);
    push(v(-x, 0, -z), v(x, 0, z), v(x, HEIGHT, z), stem, 0, up);
    push(v(-x, 0, -z), v(x, HEIGHT, z), v(-x, HEIGHT, -z), stem, 0, up);
  }
  // Leaves partway up, so it is a plant and not a pin.
  push(v(0, 0.1, 0), v(0.1, 0.17, 0.03), v(0.015, 0.19, 0), leaf, 0, v(0, 1, 0));
  push(v(0, 0.16, 0), v(-0.09, 0.23, -0.035), v(-0.012, 0.25, 0), leaf, 0, v(0, 1, 0));

  // Petals: a long diamond each, hinged at the heart and lifted.
  const top = HEIGHT;
  for (let i = 0; i < PETALS; i++) {
    const angle = (i / PETALS) * Math.PI * 2;
    const out = v(Math.cos(angle), 0, Math.sin(angle));
    const side = v(-Math.sin(angle), 0, Math.cos(angle));
    const lift = Math.sin(PETAL_LIFT);
    const reach = Math.cos(PETAL_LIFT);
    const base = v(0, top, 0);
    const tip = out.clone().multiplyScalar(PETAL_LENGTH * reach).add(v(0, top + PETAL_LENGTH * lift, 0));
    const mid = out.clone().multiplyScalar(PETAL_LENGTH * 0.55 * reach).add(v(0, top + PETAL_LENGTH * 0.55 * lift, 0));
    const left = mid.clone().addScaledVector(side, PETAL_WIDTH * 0.5);
    const right = mid.clone().addScaledVector(side, -PETAL_WIDTH * 0.5);
    // Lit as if facing the sky, so a petal is never darker than its stem.
    const up = v(0, 1, 0).addScaledVector(out, 0.25).normalize();
    push(base, left, tip, petal, 1, up);
    push(base, tip, right, petal, 1, up);
  }

  // The heart: a small raised pentagon.
  const heartTop = top + 0.016;
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * Math.PI * 2;
    const a1 = ((i + 1) / 5) * Math.PI * 2;
    push(
      v(0, heartTop, 0),
      v(Math.cos(a1) * 0.022, top + 0.005, Math.sin(a1) * 0.022),
      v(Math.cos(a0) * 0.022, top + 0.005, Math.sin(a0) * 0.022),
      heart,
      0,
      v(0, 1, 0),
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('aTint', new THREE.Float32BufferAttribute(tints, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

/** Where the ground will take a flower: not water, few on paths, none on roofs or rocks. */
export type SowCheck = (direction: THREE.Vector3, ground: number) => boolean;

interface Bloom {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: number;
  /** Clock time it starts to open. */
  opensAt: number;
  /** Clock time it starts to close, or Infinity. */
  wiltsAt: number;
  /** Size as last written to the matrix, to skip ones that have not changed. */
  shown: number;
}

/**
 * Meadow Wake: flowers open round her in a wave, and stay.
 *
 * One instanced mesh for every flower on the planet, in a ring: when it is
 * full the oldest close to make room, a cast ahead of being needed, so no
 * flower ever blinks out. Each opens with a little overshoot as the wave
 * passes it, and they all lean in one slow wind in the vertex shader.
 *
 * Nothing is saved. A meadow is for now.
 */
export class Meadow {
  readonly mesh: THREE.InstancedMesh;

  private readonly blooms: Array<Bloom | null>;
  private cursor = 0;
  private clock = 0;
  private palette = 0;
  private readonly uniforms = { uMeadowTime: { value: 0 } };

  constructor(
    private readonly world: Pick<BvhWorld, 'raycast'> | null,
    /** Called as some of the flowers open, for a glint of light there. */
    private readonly onOpen: ((position: THREE.Vector3) => void) | null = null,
    private readonly capacity: number = MEADOW.capacity,
  ) {
    const material = createWorldMaterial({ vertexColors: true, side: THREE.DoubleSide });
    material.name = 'meadow';
    material.onBeforeCompile = (shader) => {
      applyAtmosphere(shader);
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute float aTint;
          uniform float uMeadowTime;`,
        )
        .replace(
          '#include <color_vertex>',
          `#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
            vColor = vec3( 1.0 );
          #endif
          #ifdef USE_COLOR
            vColor *= color;
          #endif
          #ifdef USE_INSTANCING_COLOR
            vColor *= mix( vec3( 1.0 ), instanceColor.xyz, aTint );
          #endif`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          // A slow wind, out of step from flower to flower, bending the stem
          // more the higher up it is.
          vec3 mWhere = vec3( instanceMatrix[3] );
          float mPhase = dot( mWhere, vec3( 0.9, 1.3, 0.7 ) );
          float mBend = transformed.y * transformed.y * 5.0;
          transformed.x += sin( uMeadowTime * 1.6 + mPhase ) * 0.05 * mBend;
          transformed.z += sin( uMeadowTime * 1.1 + mPhase * 1.7 ) * 0.035 * mBend;`,
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>\n${NO_INK}`,
      );
    };

    this.mesh = new THREE.InstancedMesh(flowerGeometry(), material, capacity);
    this.mesh.name = 'meadow';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    this.mesh.count = 0;
    // Spread over the whole planet; the planet itself hides the far side.
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.blooms = new Array<Bloom | null>(capacity).fill(null);
  }

  /** Flowers standing (or opening) now. */
  get count(): number {
    return this.blooms.reduce((n, bloom) => n + (bloom && bloom.wiltsAt === Infinity ? 1 : 0), 0);
  }

  /**
   * Sow a meadow round `centre`. Returns how many flowers it will open.
   * `random` is injectable so a test can sow the same meadow twice.
   */
  sow(centre: THREE.Vector3, random: () => number = Math.random, check: SowCheck = this.defaultCheck): number {
    _up.copy(centre).normalize();
    _tanA.set(0, 1, 0).projectOnPlane(_up);
    if (_tanA.lengthSq() < 1e-6) _tanA.set(1, 0, 0).projectOnPlane(_up);
    _tanA.normalize();
    _tanB.crossVectors(_up, _tanA).normalize();

    // Each meadow in the next colours along, so two sown side by side never match.
    const colours = MEADOW_PALETTES[this.palette % MEADOW_PALETTES.length]!;
    this.palette += 1;

    // Where each flower goes, in the ground's own plane: clumps, then loose
    // ones between them. Distances are from her feet, for the wave.
    const spots: Array<[x: number, z: number]> = [];
    for (let c = 0; c < MEADOW.clumps; c++) {
      const r = Math.sqrt(random()) * (MEADOW.radius - MEADOW.clumpRadius * 0.5);
      const theta = random() * Math.PI * 2;
      const cx = Math.cos(theta) * r;
      const cz = Math.sin(theta) * r;
      const [lo, hi] = MEADOW.perClump;
      const n = lo + Math.floor(random() * (hi - lo + 1));
      for (let i = 0; i < n; i++) {
        const rr = Math.sqrt(random()) * MEADOW.clumpRadius;
        const tt = random() * Math.PI * 2;
        spots.push([cx + Math.cos(tt) * rr, cz + Math.sin(tt) * rr]);
      }
    }
    for (let i = 0; i < MEADOW.scattered; i++) {
      const r = Math.sqrt(random()) * MEADOW.radius;
      const theta = random() * Math.PI * 2;
      spots.push([Math.cos(theta) * r, Math.sin(theta) * r]);
    }

    const sown: Bloom[] = [];
    for (const [x, z] of spots) {
      const r = Math.hypot(x, z);
      _dir.copy(centre).addScaledVector(_tanA, x).addScaledVector(_tanB, z).normalize();
      const ground = PlanetTerrain.heightAt(_dir);
      if (!check(_dir, ground)) continue;

      // Upright to the ground, turned any way, leaning a little.
      const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), _dir);
      _twist.setFromAxisAngle(_axis.set(0, 1, 0), random() * Math.PI * 2);
      _tilt.setFromAxisAngle(_axis.set(1, 0, 0), (random() - 0.5) * 0.35);
      quaternion.multiply(_twist).multiply(_tilt);

      sown.push({
        position: _dir.clone().multiplyScalar(ground - 0.015),
        quaternion,
        scale: 0.7 + random() * 0.55,
        opensAt: this.clock + r / MEADOW.waveSpeed + random() * 0.12,
        wiltsAt: Infinity,
        shown: -1,
      });

      const roll = random();
      const colour = roll < 0.62 ? colours[0] : roll < 0.93 ? colours[1] : colours[2];
      _colour.set(colour).offsetHSL((random() - 0.5) * 0.03, 0, (random() - 0.5) * 0.06);
      this.mesh.setColorAt((this.cursor + sown.length - 1) % this.capacity, _colour);
    }

    for (const bloom of sown) {
      this.blooms[this.cursor] = bloom;
      this.mesh.count = Math.max(this.mesh.count, this.cursor + 1);
      this.cursor = (this.cursor + 1) % this.capacity;
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    // The slots after the cursor hold the oldest flowers, which the next cast
    // will reuse. Close as many as were just sown now, so none of them is
    // still standing when its slot is taken.
    for (let i = 0; i < sown.length; i++) {
      const bloom = this.blooms[(this.cursor + i) % this.capacity];
      if (bloom && bloom.wiltsAt === Infinity) bloom.wiltsAt = this.clock + i * 0.004;
    }
    return sown.length;
  }

  /**
   * The heads of open flowers within `radius` of a point, a centimetre above
   * the petals: where a butterfly can sit (docs/42). A flower still opening
   * or already closing is not one to land on.
   */
  flowerTops(near: THREE.Vector3, radius: number, max = 24): THREE.Vector3[] {
    const tops: THREE.Vector3[] = [];
    for (const bloom of this.blooms) {
      if (!bloom || bloom.opensAt + 0.6 > this.clock || bloom.wiltsAt <= this.clock) continue;
      if (bloom.position.distanceTo(near) > radius) continue;
      tops.push(new THREE.Vector3(0, HEIGHT * bloom.scale + 0.012, 0).applyQuaternion(bloom.quaternion).add(bloom.position));
      if (tops.length >= max) break;
    }
    return tops;
  }

  update(dt: number): void {
    this.clock += dt;
    this.uniforms.uMeadowTime.value = this.clock;
    let dirty = false;

    for (let i = 0; i < this.mesh.count; i++) {
      const bloom = this.blooms[i];
      if (!bloom) continue;
      const size = this.sizeOf(bloom);
      if (size === bloom.shown) continue;
      if (bloom.shown < 0.2 && size >= 0.2 && bloom.shown >= 0 && i % 4 === 0) this.onOpen?.(bloom.position);
      bloom.shown = size;
      _scale.setScalar(Math.max(1e-4, size * bloom.scale));
      _matrix.compose(bloom.position, bloom.quaternion, _scale);
      this.mesh.setMatrixAt(i, _matrix);
      dirty = true;
      if (bloom.wiltsAt !== Infinity && size === 0) this.blooms[i] = null;
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Every flower gone at once, for a new run. */
  clear(): void {
    this.blooms.fill(null);
    this.cursor = 0;
    this.mesh.count = 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }

  /** 0 closed .. 1 open, with a little overshoot as it opens. */
  private sizeOf(bloom: Bloom): number {
    if (bloom.wiltsAt !== Infinity) {
      const closing = (this.clock - bloom.wiltsAt) / WILT_SECONDS;
      if (closing > 0) return Math.max(0, 1 - closing * closing);
    }
    const t = (this.clock - bloom.opensAt) / MEADOW.growTime;
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // Back-out: past full size and settling.
    const s = 1.7;
    const u = t - 1;
    return 1 + (s + 1) * u * u * u + s * u * u;
  }

  private readonly defaultCheck: SowCheck = (direction, ground) => {
    if (ground < SEA_LEVEL_RADIUS + 0.12) return false;
    const surface = PlanetTerrain.surfaceAt(direction);
    if (surface === 'stone' && Math.random() > 0.12) return false;
    if (surface === 'sand' && Math.random() > 0.35) return false;
    if (this.world) {
      _origin.copy(direction).multiplyScalar(ground + 8);
      _down.copy(direction).negate();
      const hit = this.world.raycast(_origin, _down, 9);
      // Something solid stands on the ground here.
      if (hit && hit.point.length() > ground + 0.25) return false;
    }
    return true;
  };
}
