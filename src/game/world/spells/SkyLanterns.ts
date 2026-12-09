import * as THREE from 'three';
import { LANTERN } from '../../../data/spells';
import { softDot } from './FireflyCall';

/** Seconds a lantern takes to shrink out of sight at the end. */
const FADE = 3;
/** Seconds for the flame to warm the air enough to lift it. */
const WARM = 2.2;

const _up = new THREE.Vector3();
const _drift = new THREE.Vector3();
const _side = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _spin = new THREE.Quaternion();
const _tilt = new THREE.Quaternion();
const _matrix = new THREE.Matrix4();
const _scale = new THREE.Vector3();
const _colour = new THREE.Color();
const _glowAt = new THREE.Vector3();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _xAxis = new THREE.Vector3(1, 0, 0);

const FLAME = new THREE.Color('#ffb24d');

/**
 * A paper lantern: a tapered drum lit from inside, brightest at the open
 * bottom where the flame is and darkening up the paper to the top.
 * Half a metre tall, standing on the origin.
 */
export function lanternGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.21, 0.17, 0.48, 12, 3, false);
  geometry.translate(0, 0.24, 0);
  const top = new THREE.Color('#e9773b');
  const low = new THREE.Color('#ffd27e');
  const mouth = new THREE.Color('#fff4c4');
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) / 0.48;
    const ny = normal.getY(i);
    // The mouth glows; the top cap and the upper paper are in the flame's shadow.
    if (ny < -0.9) _colour.copy(mouth);
    else if (ny > 0.9) _colour.copy(top).multiplyScalar(0.85);
    else _colour.copy(low).lerp(top, THREE.MathUtils.smoothstep(y, 0.1, 1));
    colours.set([_colour.r, _colour.g, _colour.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

interface Lantern {
  alive: boolean;
  position: THREE.Vector3;
  /** Along the ground, toward the mountain. */
  toward: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  spinRate: number;
  swayPhase: number;
  flickerPhase: number;
}

/**
 * Sky Lantern: a paper lantern she lets go of, rising slowly toward the
 * mountain until it is a spark among the others.
 *
 * The paper is drawn unlit and outlined like everything else — it is the
 * lantern's own light, so the sun has no say in it — with a soft added glow
 * round each for dusk. No light is added to the scene (LightPool's rule):
 * thirty point lights would recompile every material.
 */
export class SkyLanterns {
  readonly group = new THREE.Group();

  private readonly paper: THREE.InstancedMesh;
  private readonly glow: THREE.InstancedMesh;
  private readonly lanterns: Lantern[] = [];
  private cursor = 0;

  constructor(private readonly capacity: number = LANTERN.capacity) {
    const paperMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    paperMaterial.name = 'sky-lantern';
    const glowMaterial = new THREE.MeshBasicMaterial({
      map: softDot(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    glowMaterial.name = 'sky-lantern-glow';

    this.paper = new THREE.InstancedMesh(lanternGeometry(), paperMaterial, capacity);
    this.glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial, capacity);
    this.glow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
    for (const mesh of [this.paper, this.glow]) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
    }
    this.paper.name = 'sky-lanterns';
    this.glow.name = 'sky-lantern-glow';
    this.group.add(this.glow, this.paper);
    this.group.name = 'sky-lanterns';

    for (let i = 0; i < capacity; i++) {
      this.lanterns.push({
        alive: false,
        position: new THREE.Vector3(),
        toward: new THREE.Vector3(),
        age: 0,
        life: LANTERN.life,
        size: 1,
        spinRate: 0.2,
        swayPhase: 0,
        flickerPhase: 0,
      });
    }
  }

  /** Lanterns in the sky. */
  get live(): number {
    return this.lanterns.reduce((n, lantern) => n + (lantern.alive ? 1 : 0), 0);
  }

  /** Heights over the planet's centre of every lantern aloft, for tests and tools. */
  get heights(): number[] {
    return this.lanterns.filter((l) => l.alive).map((l) => l.position.length());
  }

  /** Let one go at `from`, to drift along `toward` (a direction over the ground). */
  release(from: THREE.Vector3, toward: THREE.Vector3, random: () => number = Math.random): void {
    const lantern = this.lanterns[this.cursor]!;
    this.cursor = (this.cursor + 1) % this.capacity;
    _up.copy(from).normalize();
    lantern.alive = true;
    lantern.position.copy(from);
    lantern.toward.copy(toward).projectOnPlane(_up);
    if (lantern.toward.lengthSq() < 1e-6) lantern.toward.set(1, 0, 0).projectOnPlane(_up);
    // A few degrees off the line each, so a run of them fans out instead of
    // queueing one behind the other.
    lantern.toward.normalize().applyAxisAngle(_up, (random() - 0.5) * 0.5);
    lantern.age = 0;
    lantern.life = LANTERN.life * (0.85 + random() * 0.3);
    lantern.size = 0.9 + random() * 0.3;
    lantern.spinRate = (random() - 0.5) * 0.6;
    lantern.swayPhase = random() * Math.PI * 2;
    lantern.flickerPhase = random() * Math.PI * 2;
  }

  update(dt: number, camera: THREE.Camera): void {
    let index = 0;
    for (const lantern of this.lanterns) {
      if (!lantern.alive) continue;
      lantern.age += dt;
      if (lantern.age >= lantern.life) {
        lantern.alive = false;
        continue;
      }

      _up.copy(lantern.position).normalize();
      // Carried along the curve: the drift is re-laid on the ground under it.
      _drift.copy(lantern.toward).projectOnPlane(_up).normalize();
      lantern.toward.copy(_drift);
      _side.crossVectors(_up, _drift);
      const lift = LANTERN.rise * THREE.MathUtils.smoothstep(lantern.age, 0, WARM) + 0.12;
      const sway = Math.sin(lantern.age * 0.55 + lantern.swayPhase) * 0.18;
      lantern.position
        .addScaledVector(_up, lift * dt)
        .addScaledVector(_drift, LANTERN.drift * THREE.MathUtils.smoothstep(lantern.age, 1, 6) * dt)
        .addScaledVector(_side, sway * dt);

      const left = lantern.life - lantern.age;
      const fade = Math.min(1, left / FADE);
      _quat.setFromUnitVectors(_yAxis, _up);
      _spin.setFromAxisAngle(_yAxis, lantern.age * lantern.spinRate);
      _tilt.setFromAxisAngle(_xAxis, Math.sin(lantern.age * 0.8 + lantern.swayPhase) * 0.08);
      _quat.multiply(_spin).multiply(_tilt);
      _scale.setScalar(lantern.size * fade);
      _matrix.compose(lantern.position, _quat, _scale);
      this.paper.setMatrixAt(index, _matrix);

      const flicker =
        0.82 + 0.18 * Math.sin(lantern.age * 13 + lantern.flickerPhase) * Math.sin(lantern.age * 7.3 + lantern.flickerPhase);
      _scale.setScalar(1.7 * lantern.size * fade);
      _glowAt.copy(lantern.position).addScaledVector(_up, 0.2 * lantern.size);
      _matrix.compose(_glowAt, camera.quaternion, _scale);
      this.glow.setMatrixAt(index, _matrix);
      this.glow.setColorAt(index, _colour.copy(FLAME).multiplyScalar(0.7 * flicker * fade));
      index++;
    }
    this.paper.count = index;
    this.glow.count = index;
    this.paper.instanceMatrix.needsUpdate = true;
    this.glow.instanceMatrix.needsUpdate = true;
    if (this.glow.instanceColor) this.glow.instanceColor.needsUpdate = true;
  }

  clear(): void {
    for (const lantern of this.lanterns) lantern.alive = false;
    this.paper.count = 0;
    this.glow.count = 0;
  }

  dispose(): void {
    for (const mesh of [this.paper, this.glow]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }
}
