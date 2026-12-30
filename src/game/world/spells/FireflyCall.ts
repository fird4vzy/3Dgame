import * as THREE from 'three';
import { applyAtmosphere } from '@engine/render/Atmosphere';
import { NO_INK } from '@engine/render/InkEffect';
import { FIREFLIES } from '../../../data/spells';

/** Seconds a firefly takes to go out when the spell ends or its find is found. */
const FADE = 1.4;
/** Seconds between one firefly leaving the lantern and the next. */
const STAGGER = 0.07;
/** Smallest size on screen, as a share of the distance to the camera: about five pixels. */
const MIN_SCREEN = 0.0055;

const _up = new THREE.Vector3();
const _side = new THREE.Vector3();
const _p = new THREE.Vector3();
const _matrix = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _colour = new THREE.Color();

// Pale, nearly white at the heart: a yellow-green dot was the colour of the
// grass it hovered over and could not be told from it at midday.
const CORE = new THREE.Color('#fbffd8');
const CORE_DIM = new THREE.Color('#d9e59a');
const HALO = new THREE.Color('#e4ff7c');

/**
 * Lost things within reach, nearest first: at most `count` of them, none
 * farther than `reach` metres.
 */
export function nearestFinds(
  from: THREE.Vector3,
  finds: readonly THREE.Vector3[],
  reach: number = FIREFLIES.reach,
  count: number = FIREFLIES.targets,
): THREE.Vector3[] {
  return finds
    .map((position) => ({ position, distance: position.distanceTo(from) }))
    .filter((find) => find.distance <= reach)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
    .map((find) => find.position);
}

interface Firefly {
  alive: boolean;
  /** The thing it waits over. */
  target: THREE.Vector3;
  start: THREE.Vector3;
  control: THREE.Vector3;
  /** Seconds before it leaves the lantern. */
  delay: number;
  /** Seconds for the flight out. */
  flight: number;
  age: number;
  /** Seconds left of fading out; null while it is not fading. */
  fading: number | null;
  orbitRadius: number;
  orbitRate: number;
  orbitPhase: number;
  height: number;
  blinkRate: number;
  blinkPhase: number;
  size: number;
  position: THREE.Vector3;
}

/**
 * Firefly Call: a few fireflies for each lost thing within reach, flying out
 * of the lantern in a long arc and waiting over it, blinking, until the spell
 * runs out or the thing is found.
 *
 * Two instanced draws: a hard bright core, which is not added light, so it
 * shows at midday, and a soft additive halo for dusk. Both are turned to the
 * camera and never smaller than a few pixels, or a swarm forty metres off
 * would be nothing.
 */
export class FireflyCall {
  readonly group = new THREE.Group();

  private readonly core: THREE.InstancedMesh;
  private readonly halo: THREE.InstancedMesh;
  private readonly flies: Firefly[] = [];
  private cursor = 0;
  private clock = 0;

  constructor(private readonly capacity: number = FIREFLIES.targets * FIREFLIES.perTarget * 2) {
    const quad = new THREE.PlaneGeometry(1, 1);
    const dot = softDot();

    const coreMaterial = new THREE.MeshBasicMaterial({
      map: dot,
      alphaTest: 0.35,
      // Colour comes from the instances. No `vertexColors`: the quad has no
      // colour attribute, and asking for one reads whatever is lying about.
      toneMapped: false,
    });
    coreMaterial.name = 'firefly-core';
    // A dot a few pixels across: an ink ring round it would be most of it.
    coreMaterial.onBeforeCompile = (shader) => {
      applyAtmosphere(shader);
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>\n${NO_INK}`,
      );
    };
    const haloMaterial = new THREE.MeshBasicMaterial({
      map: dot,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      // Added light that leaves the frame's alpha alone (see ParticleSystem).
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    haloMaterial.name = 'firefly-halo';

    this.core = this.makeMesh(quad, coreMaterial, 'firefly-core');
    this.halo = this.makeMesh(quad.clone(), haloMaterial, 'firefly-halo');
    this.group.add(this.halo, this.core);
    this.group.name = 'firefly-call';

    for (let i = 0; i < capacity; i++) {
      this.flies.push({
        alive: false,
        target: new THREE.Vector3(),
        start: new THREE.Vector3(),
        control: new THREE.Vector3(),
        delay: 0,
        flight: 1,
        age: 0,
        fading: null,
        orbitRadius: 0.4,
        orbitRate: 1,
        orbitPhase: 0,
        height: 1,
        blinkRate: 3,
        blinkPhase: 0,
        size: 0.06,
        position: new THREE.Vector3(),
      });
    }
  }

  /** Fireflies in the air. */
  get live(): number {
    return this.flies.reduce((n, fly) => n + (fly.alive ? 1 : 0), 0);
  }

  /** Where they are waiting, one entry per firefly that has arrived. */
  waitingOver(): THREE.Vector3[] {
    return this.flies.filter((fly) => fly.alive && fly.fading === null && fly.age > fly.delay + fly.flight).map((fly) => fly.target);
  }

  /** Send fireflies from `from` to each of `targets`. */
  send(from: THREE.Vector3, targets: readonly THREE.Vector3[], random: () => number = Math.random): void {
    let launched = 0;
    for (const target of targets) {
      const distance = from.distanceTo(target);
      for (let i = 0; i < FIREFLIES.perTarget; i++) {
        const fly = this.flies[this.cursor]!;
        this.cursor = (this.cursor + 1) % this.capacity;

        _up.copy(target).normalize();
        _side.set(random() - 0.5, random() - 0.5, random() - 0.5).projectOnPlane(_up).normalize();
        fly.alive = true;
        fly.target.copy(target);
        fly.start.copy(from);
        // An arc: up over the middle of the way, and off to one side.
        fly.control
          .copy(from)
          .lerp(target, 0.5)
          .addScaledVector(_up, 2 + distance * 0.18)
          .addScaledVector(_side, (random() - 0.5) * distance * 0.35);
        fly.delay = launched * STAGGER;
        fly.flight = distance / FIREFLIES.speed + 0.4 + random() * 0.5;
        fly.age = 0;
        fly.fading = null;
        fly.orbitRadius = 0.25 + random() * 0.55;
        fly.orbitRate = (random() < 0.5 ? -1 : 1) * (0.6 + random() * 0.9);
        fly.orbitPhase = random() * Math.PI * 2;
        // Above the grass, which reaches her knee.
        fly.height = 0.9 + random() * 1.1;
        fly.blinkRate = 2 + random() * 3;
        fly.blinkPhase = random() * Math.PI * 2;
        fly.size = 0.06 + random() * 0.035;
        fly.position.copy(from);
        launched++;
      }
    }
  }

  /** Let them all go out. */
  release(): void {
    for (const fly of this.flies) if (fly.alive && fly.fading === null) fly.fading = FADE * (0.6 + Math.random() * 0.4);
  }

  /** Let go only the ones waiting over things no longer lost. */
  keepOnly(stillLost: readonly THREE.Vector3[]): void {
    for (const fly of this.flies) {
      if (!fly.alive || fly.fading !== null) continue;
      if (!stillLost.some((p) => p.distanceToSquared(fly.target) < 0.01)) fly.fading = FADE;
    }
  }

  update(dt: number, camera: THREE.Camera): void {
    this.clock += dt;
    let index = 0;
    for (const fly of this.flies) {
      if (!fly.alive) continue;
      fly.age += dt;
      let brightness = 1;
      if (fly.fading !== null) {
        fly.fading -= dt;
        if (fly.fading <= 0) {
          fly.alive = false;
          continue;
        }
        brightness = fly.fading / FADE;
      }

      const out = (fly.age - fly.delay) / fly.flight;
      _up.copy(fly.target).normalize();
      if (out <= 0) {
        // Still in the lantern.
        fly.position.copy(fly.start);
        continue;
      } else if (out < 1) {
        // Quadratic arc, eased so it slows as it arrives.
        const t = 1 - (1 - out) * (1 - out);
        const hover = _p.copy(fly.target).addScaledVector(_up, fly.height);
        fly.position
          .copy(fly.start)
          .multiplyScalar((1 - t) * (1 - t))
          .addScaledVector(fly.control, 2 * (1 - t) * t)
          .addScaledVector(hover, t * t);
      } else {
        // Round and round over the find, rising and dipping.
        const since = fly.age - fly.delay - fly.flight;
        const angle = fly.orbitPhase + since * fly.orbitRate;
        _side.set(0, 1, 0).projectOnPlane(_up);
        if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0).projectOnPlane(_up);
        _side.normalize().applyAxisAngle(_up, angle);
        const radius = fly.orbitRadius * Math.min(1, since * 1.5);
        fly.position
          .copy(fly.target)
          .addScaledVector(_up, fly.height + Math.sin(since * 1.3 + fly.blinkPhase) * 0.18)
          .addScaledVector(_side, radius);
        // A firefly's blink: mostly on, a slow pulse, now and then dark.
        const blink = 0.5 + 0.5 * Math.sin(this.clock * fly.blinkRate + fly.blinkPhase);
        brightness *= 0.35 + 0.65 * Math.pow(blink, 0.6);
      }

      if (brightness <= 0.02) continue;
      const toCamera = camera.position.distanceTo(fly.position);
      const size = Math.max(fly.size, toCamera * MIN_SCREEN);
      _scale.setScalar(size * (0.6 + 0.4 * brightness));
      _matrix.compose(fly.position, camera.quaternion, _scale);
      this.core.setMatrixAt(index, _matrix);
      this.core.setColorAt(index, _colour.copy(CORE_DIM).lerp(CORE, brightness));
      _scale.multiplyScalar(5);
      _matrix.compose(fly.position, camera.quaternion, _scale);
      this.halo.setMatrixAt(index, _matrix);
      this.halo.setColorAt(index, _colour.copy(HALO).multiplyScalar(0.7 * brightness));
      index++;
    }
    this.core.count = index;
    this.halo.count = index;
    for (const mesh of [this.core, this.halo]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  clear(): void {
    for (const fly of this.flies) fly.alive = false;
    this.core.count = 0;
    this.halo.count = 0;
  }

  dispose(): void {
    for (const mesh of [this.core, this.halo]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }

  private makeMesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, this.capacity);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.capacity * 3), 3);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    return mesh;
  }
}

let _dot: THREE.Texture | null = null;

/** A round dot, bright in the middle and soft to the edge. Shared with the sky lanterns' glow. */
export function softDot(): THREE.Texture {
  if (_dot) return _dot;
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  const centre = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - centre, y - centre) / centre;
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.pow(Math.max(0, 1 - d), 1.6) * 255);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  // A data texture is drawn unfiltered unless told otherwise, and a glow a
  // metre across showed its thirty-two pixels as thirty-two squares.
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  _dot = texture;
  return texture;
}
