import * as THREE from 'three';

/** Metres a second a feather sinks once the air has it. */
const SINK = 0.32;
/** How fast its own push dies away, per second. */
const DRAG = 2.4;

const _up = new THREE.Vector3();
const _side = new THREE.Vector3();
const _toCamera = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _basis = new THREE.Matrix4();
const _matrix = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _rock = new THREE.Quaternion();
const _turn = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _yAxis = new THREE.Vector3(0, 1, 0);

/**
 * A feather, in its own plane: a quill up the middle, a vane wider on one
 * side than the other, as a real one is, pale at the root and cooler at the tip.
 * One unit long, centred on the origin.
 */
export function featherGeometry(): THREE.BufferGeometry {
  const quill = new THREE.Color('#d9c9a8');
  const root = new THREE.Color('#fbf7ee');
  const tip = new THREE.Color('#dde6f3');
  // Outline points (x, y) up each side of the quill.
  const right: Array<[number, number]> = [
    [0.0, -0.42],
    [0.1, -0.22],
    [0.15, 0.04],
    [0.12, 0.3],
    [0.0, 0.5],
  ];
  const left: Array<[number, number]> = right.map(([x, y]) => [-x * 0.72, y]);

  const positions: number[] = [];
  const colours: number[] = [];
  const colourAt = (y: number) => root.clone().lerp(tip, THREE.MathUtils.smoothstep(y, -0.3, 0.5));
  const tri = (a: [number, number], b: [number, number], c: [number, number], fixed?: THREE.Color) => {
    for (const [x, y] of [a, b, c]) {
      positions.push(x, y, 0);
      const colour = fixed ?? colourAt(y);
      colours.push(colour.r, colour.g, colour.b);
    }
  };
  for (const side of [right, left]) {
    for (let i = 0; i < side.length - 1; i++) {
      const a = side[i]!;
      const b = side[i + 1]!;
      tri([0, a[1]], a, b);
      tri([0, a[1]], b, [0, b[1]]);
    }
  }
  // The bare end of the quill, below the vane.
  tri([-0.012, -0.5], [0.012, -0.5], [0.006, -0.38], quill);
  tri([-0.012, -0.5], [0.006, -0.38], [-0.006, -0.38], quill);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

interface Feather {
  alive: boolean;
  position: THREE.Vector3;
  /** Its own push, which the air takes away; the sink is added on top. */
  push: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  swayPhase: number;
  swayRate: number;
  tumbleAxis: THREE.Vector3;
  tumbleRate: number;
  tumblePhase: number;
}

/**
 * Feathers shed while Featherstep holds.
 *
 * Opaque, paper-white and outlined like everything else, because the light
 * motes the other spells use vanish against a daytime sky; a feather drifting
 * down past her says "light" in any weather.
 *
 * A real feather does not spin as it falls: it rocks, like a pendulum, slipping
 * one way and then the other, and turns slowly as it goes. Spun freely they
 * were edge-on to the camera half the time and read as scratches, so each
 * one is drawn turned toward the camera and rocks and turns from there. One
 * instanced draw for all of them.
 */
export class Feathers {
  readonly mesh: THREE.InstancedMesh;
  private readonly feathers: Feather[] = [];
  private cursor = 0;

  constructor(private readonly capacity = 64) {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    material.name = 'feathers';
    this.mesh = new THREE.InstancedMesh(featherGeometry(), material, capacity);
    this.mesh.name = 'feathers';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = capacity;
    _matrix.makeScale(0, 0, 0);
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, _matrix);
      this.feathers.push({
        alive: false,
        position: new THREE.Vector3(),
        push: new THREE.Vector3(),
        age: 0,
        life: 1,
        size: 0.1,
        swayPhase: 0,
        swayRate: 1,
        tumbleAxis: new THREE.Vector3(1, 0, 0),
        tumbleRate: 1,
        tumblePhase: 0,
      });
    }
  }

  /** How many are in the air. */
  get live(): number {
    return this.feathers.reduce((n, f) => n + (f.alive ? 1 : 0), 0);
  }

  /** Shed one at `at`, pushed gently outward. */
  emit(at: THREE.Vector3, random: () => number = Math.random): void {
    const feather = this.feathers[this.cursor]!;
    this.cursor = (this.cursor + 1) % this.capacity;
    _up.copy(at).normalize();
    _side.set(random() - 0.5, random() - 0.5, random() - 0.5).projectOnPlane(_up);
    if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0).projectOnPlane(_up);
    _side.normalize();

    feather.alive = true;
    feather.position.copy(at).addScaledVector(_side, 0.15 + random() * 0.25);
    feather.push.copy(_side).multiplyScalar(0.4 + random() * 0.6).addScaledVector(_up, random() * 0.5);
    feather.age = 0;
    feather.life = 1.8 + random() * 1.2;
    feather.size = 0.17 + random() * 0.09;
    feather.swayPhase = random() * Math.PI * 2;
    feather.swayRate = 1.6 + random() * 1.4;
    feather.tumbleAxis.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    feather.tumbleRate = 1.5 + random() * 2.5;
    feather.tumblePhase = random() * Math.PI * 2;
  }

  /** `camera` is where the feathers turn their faces to. */
  update(dt: number, camera: THREE.Vector3): void {
    let dirty = false;
    for (let i = 0; i < this.capacity; i++) {
      const feather = this.feathers[i]!;
      if (!feather.alive) continue;
      dirty = true;
      feather.age += dt;
      if (feather.age >= feather.life) {
        feather.alive = false;
        _matrix.makeScale(0, 0, 0);
        this.mesh.setMatrixAt(i, _matrix);
        continue;
      }

      _up.copy(feather.position).normalize();
      feather.push.multiplyScalar(Math.max(0, 1 - DRAG * dt));
      // A swing from side to side, as it slips off the air one way and then the other.
      _side.copy(feather.tumbleAxis).projectOnPlane(_up);
      if (_side.lengthSq() > 1e-6) _side.normalize();
      const swing = Math.sin(feather.age * feather.swayRate + feather.swayPhase) * 0.35;
      feather.position
        .addScaledVector(feather.push, dt)
        .addScaledVector(_up, -SINK * dt)
        .addScaledVector(_side, swing * dt);

      // Face the camera with the quill upright, then rock and turn.
      _toCamera.copy(camera).sub(feather.position).normalize();
      _y.copy(_up).projectOnPlane(_toCamera);
      if (_y.lengthSq() < 1e-6) _y.set(0, 1, 0).projectOnPlane(_toCamera);
      _y.normalize();
      _x.crossVectors(_y, _toCamera);
      _basis.makeBasis(_x, _y, _toCamera);
      _quat.setFromRotationMatrix(_basis);
      const sway = feather.age * feather.swayRate + feather.swayPhase;
      _rock.setFromAxisAngle(_zAxis, Math.sin(sway) * 0.85 + 0.35);
      _turn.setFromAxisAngle(_yAxis, Math.sin(feather.tumblePhase + feather.age * feather.tumbleRate * 0.5) * 0.9);
      _quat.multiply(_rock).multiply(_turn);
      const grow = Math.min(1, feather.age / 0.15);
      const shrink = Math.min(1, (feather.life - feather.age) / 0.45);
      _scale.setScalar(feather.size * grow * shrink);
      _matrix.compose(feather.position, _quat, _scale);
      this.mesh.setMatrixAt(i, _matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear(): void {
    _matrix.makeScale(0, 0, 0);
    for (let i = 0; i < this.capacity; i++) {
      this.feathers[i]!.alive = false;
      this.mesh.setMatrixAt(i, _matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
