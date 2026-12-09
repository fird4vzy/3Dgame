import * as THREE from 'three';
import type { EventBus } from '@core/events/EventBus';
import type { BvhWorld } from '@engine/physics/BvhWorld';
import type { ParticleSystem } from '@engine/vfx/ParticleSystem';
import type { SpellRefusal, SpellSystem } from '@game/systems/SpellSystem';
import { FEATHER, MEADOW, SPELLS, type SpellId } from '../../../data/spells';
import type { Lightness } from '@game/components/SphericalCharacterController';
import { LanternThread } from './LanternThread';
import { Meadow } from './Meadow';
import { Feathers } from './Feathers';
import { FireflyCall, nearestFinds } from './FireflyCall';
import { SkyLanterns } from './SkyLanterns';
import { PlanetTerrain } from '../PlanetTerrain';

export interface SpellEffectsDeps {
  scene: THREE.Scene;
  bus: EventBus;
  collision: BvhWorld;
  particles: ParticleSystem;
  spells: SpellSystem;
  /** Where the lantern is, or her hand would be. */
  hand(out: THREE.Vector3): THREE.Vector3;
  /** Her feet, as drawn. */
  feet(): THREE.Vector3;
  /** Whether she is on the ground. */
  grounded(): boolean;
  /** Where the thread should go, or null when there is nowhere. */
  threadTarget(out: THREE.Vector3): THREE.Vector3 | null;
  /** A heavy parcel keeps her feet on the ground. */
  carryingHeavy(): boolean;
  /** Talking, or behind the postcard camera. */
  busy(): boolean;
  /** Raise a hand, if she is standing still. */
  gesture(): void;
  /** The camera, for things that turn to face it. */
  camera(): THREE.Camera;
  /** Everything still lost: shards, keepsakes, stamps not yet taken. */
  hiddenFinds(): THREE.Vector3[];
  /** Along the ground toward the mountain, where the sky lanterns drift. */
  mountain(): THREE.Vector3;
}

const THREAD_GOLD = new THREE.Color('#ffc45c');
const FEATHER_WHITE = new THREE.Color('#fff4dc');
const FEATHER_BLUE = new THREE.Color('#cfe3ff');
const MEADOW_GLINT = new THREE.Color('#fff1b8');

const _hand = new THREE.Vector3();
const _target = new THREE.Vector3();
const _point = new THREE.Vector3();
const _up = new THREE.Vector3();
const _side = new THREE.Vector3();
const _pos = new THREE.Vector3();

/**
 * What the spells look like in the world, and what they ask of it.
 *
 * {@link SpellSystem} keeps the rules; this asks the world whether a cast can
 * happen, draws it when it does, and keeps the lasting ones going: the thread
 * follows her and stays tied to whoever is waiting, Featherstep trails light
 * from her feet, and the meadows stay where they were sown.
 */
export class SpellEffects {
  readonly thread: LanternThread;
  readonly meadow: Meadow;
  readonly feathers = new Feathers();
  readonly fireflies = new FireflyCall();
  readonly lanterns = new SkyLanterns();
  /** Seconds since the fireflies last checked their finds are still lost. */
  private fireflyCheck = 0;

  private threadMotes = 0;
  private featherMotes = 0;
  private featherShed = 0;
  /** The light running out over the ground ahead of a meadow's flowers. */
  private readonly waves: Array<{ centre: THREE.Vector3; age: number }> = [];

  constructor(private readonly deps: SpellEffectsDeps) {
    this.thread = new LanternThread(deps.collision);
    this.meadow = new Meadow(deps.collision, (position) => this.glint(position));
    deps.scene.add(this.thread.group, this.meadow.mesh, this.feathers.mesh, this.fireflies.group, this.lanterns.group);

    deps.bus.on('spell:ended', ({ id }) => {
      if (id === 'thread') this.thread.stop();
      if (id === 'feather') this.featherPuff(0.6);
      if (id === 'fireflies') this.fireflies.release();
    });
  }

  /** How light she is now: Featherstep's say over the body, or null. */
  lightness(): Lightness | null {
    return this.deps.spells.isActive('feather') ? FEATHER : null;
  }

  /** Try to cast a spell. Null when it went off; otherwise why it did not. */
  cast(id: SpellId): SpellRefusal | null {
    const refusal = this.deps.spells.cast(id, (spell) => this.refuse(spell));
    if (refusal) return refusal;

    this.deps.gesture();
    switch (id) {
      case 'thread': {
        const target = this.deps.threadTarget(_target);
        if (target) this.thread.start(this.deps.hand(_hand), target);
        this.sparkAtHand(THREAD_GOLD, 18);
        break;
      }
      case 'feather':
        this.featherPuff(1);
        break;
      case 'meadow': {
        const feet = this.deps.feet();
        this.meadow.sow(feet);
        this.waves.push({ centre: feet.clone(), age: 0 });
        this.sparkAtHand(MEADOW_GLINT, 14);
        break;
      }
      case 'fireflies': {
        const targets = nearestFinds(this.deps.feet(), this.deps.hiddenFinds());
        this.fireflies.send(this.deps.hand(_hand), targets);
        break;
      }
      case 'lantern':
        this.releaseLantern(this.deps.hand(_hand));
        break;
    }
    return null;
  }

  /** A sky lantern let go at `from`, as at the festival anyone may. */
  releaseLantern(from: THREE.Vector3): void {
    _up.copy(from).normalize();
    this.lanterns.release(_pos.copy(from).addScaledVector(_up, 0.25), this.deps.mountain());
  }

  /** The slot for a keyboard number or a d-pad direction. */
  static slot(index: number): SpellId | null {
    return SPELLS[index]?.id ?? null;
  }

  update(dt: number): void {
    const spells = this.deps.spells;

    // A heavy parcel picked up mid-float puts her back on her feet.
    if (spells.isActive('feather') && this.deps.carryingHeavy()) spells.end('feather');

    const target = spells.isActive('thread') ? this.deps.threadTarget(_target) : null;
    if (spells.isActive('thread') && !target) spells.end('thread');
    this.thread.update(dt, this.deps.hand(_hand), target);
    this.meadow.update(dt);
    const camera = this.deps.camera();
    this.feathers.update(dt, camera.position);
    this.updateWaves(dt);
    this.lanterns.update(dt, camera);

    // A firefly over something just found has nothing to wait for.
    this.fireflyCheck += dt;
    if (this.fireflyCheck > 0.4 && this.fireflies.live > 0) {
      this.fireflyCheck = 0;
      this.fireflies.keepOnly(this.deps.hiddenFinds());
    }
    this.fireflies.update(dt, camera);

    if (this.thread.isShowing && target) {
      this.threadMotes += dt;
      while (this.threadMotes > 0.05) {
        this.threadMotes -= 0.05;
        const point = this.thread.pointAt(Math.random(), _point);
        if (point) this.mote(point, THREAD_GOLD, 0.25);
      }
    }

    if (spells.isActive('feather')) {
      // Slower as the spell runs out, so the end is felt before it comes.
      const fading = spells.timeLeft('feather') < 1.5;
      const airborne = !this.deps.grounded();
      this.featherMotes += dt;
      const every = fading ? 0.16 : airborne ? 0.05 : 0.11;
      while (this.featherMotes > every) {
        this.featherMotes -= every;
        this.featherTrail();
      }
      // Feathers, shed from her as she goes: a few standing, a flurry in the air.
      this.featherShed += dt;
      const shedEvery = fading ? 0.5 : airborne ? 0.09 : 0.35;
      while (this.featherShed > shedEvery) {
        this.featherShed -= shedEvery;
        const feet = this.deps.feet();
        _up.copy(feet).normalize();
        this.feathers.emit(_pos.copy(feet).addScaledVector(_up, 0.6 + Math.random() * 0.7));
      }
    }
  }

  /** A new run: the thread let go, the meadows gone. */
  reset(): void {
    this.thread.stop();
    this.meadow.clear();
    this.feathers.clear();
    this.fireflies.clear();
    this.lanterns.clear();
    this.waves.length = 0;
  }

  dispose(): void {
    this.thread.dispose();
    this.meadow.dispose();
    this.feathers.dispose();
    this.fireflies.dispose();
    this.lanterns.dispose();
  }

  /**
   * A ring of light running out over the ground from her feet, just ahead of
   * the flowers it wakes.
   */
  private updateWaves(dt: number): void {
    const reach = MEADOW.radius + MEADOW.clumpRadius;
    for (let w = this.waves.length - 1; w >= 0; w--) {
      const wave = this.waves[w]!;
      wave.age += dt;
      const radius = wave.age * MEADOW.waveSpeed;
      if (radius > reach) {
        this.waves.splice(w, 1);
        continue;
      }
      _up.copy(wave.centre).normalize();
      _side.set(0, 1, 0).projectOnPlane(_up);
      if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0).projectOnPlane(_up);
      _side.normalize();
      const motes = Math.max(2, Math.round(radius * 1.6));
      for (let i = 0; i < motes; i++) {
        const angle = Math.random() * Math.PI * 2;
        _pos
          .copy(_side)
          .applyAxisAngle(_up, angle)
          .multiplyScalar(radius)
          .add(wave.centre)
          .normalize();
        _pos.multiplyScalar(PlanetTerrain.heightAt(_pos) + 0.12);
        this.mote(_pos, i % 2 === 0 ? MEADOW_GLINT : THREAD_GOLD, 0.9);
      }
    }
  }

  private refuse(id: SpellId): SpellRefusal | null {
    if (this.deps.busy()) return 'busy';
    if (id === 'thread' && !this.deps.threadTarget(_target)) return 'nowhere';
    if (id === 'feather' && this.deps.carryingHeavy()) return 'heavy';
    if (id === 'fireflies' && nearestFinds(this.deps.feet(), this.deps.hiddenFinds()).length === 0) return 'nothing';
    return null;
  }

  private sparkAtHand(colour: THREE.Color, count: number): void {
    const hand = this.deps.hand(_hand);
    _up.copy(hand).normalize();
    this.deps.particles.emit({
      position: hand,
      count,
      colour,
      speed: [0.6, 2.2],
      life: [0.5, 1.1],
      size: [0.05, 0.12],
      direction: _up,
      spread: 0.9,
      gravity: _up.clone().multiplyScalar(-0.8),
      drag: 1.2,
    });
  }

  /** A ring of light round her feet, as she goes light (or comes back down). */
  private featherPuff(strength: number): void {
    const feet = this.deps.feet();
    _up.copy(feet).normalize();
    _side.set(0, 1, 0).projectOnPlane(_up);
    if (_side.lengthSq() < 1e-6) _side.set(1, 0, 0).projectOnPlane(_up);
    _side.normalize();
    const ring = Math.round(22 * strength);
    for (let i = 0; i < ring; i++) {
      const direction = _side.clone().applyAxisAngle(_up, (i / ring) * Math.PI * 2).addScaledVector(_up, 0.35);
      this.deps.particles.emit({
        position: _pos.copy(feet).addScaledVector(_up, 0.1),
        count: 1,
        colour: i % 3 === 0 ? FEATHER_BLUE : FEATHER_WHITE,
        speed: [2.2 * strength, 3 * strength],
        life: [0.6, 1.0],
        size: [0.06, 0.11],
        direction,
        spread: 0.05,
        gravity: _up.clone().multiplyScalar(0.6),
        drag: 2.6,
      });
    }
  }

  /** Light shed from her feet while she is light, drifting down slower than she does. */
  private featherTrail(): void {
    const feet = this.deps.feet();
    _up.copy(feet).normalize();
    this.deps.particles.emit({
      position: _pos.copy(feet).addScaledVector(_up, 0.15),
      count: 1,
      colour: Math.random() < 0.3 ? FEATHER_BLUE : FEATHER_WHITE,
      speed: [0.2, 0.7],
      life: [0.9, 1.6],
      size: [0.05, 0.1],
      direction: _up.clone().negate(),
      spread: 1,
      gravity: _up.clone().multiplyScalar(-0.25),
      drag: 1.8,
    });
  }

  private mote(at: THREE.Vector3, colour: THREE.Color, rise: number): void {
    _up.copy(at).normalize();
    this.deps.particles.emit({
      position: at,
      count: 1,
      colour,
      speed: [0.05, 0.25],
      life: [0.6, 1.2],
      size: [0.05, 0.1],
      direction: _up,
      spread: 1,
      gravity: _up.clone().multiplyScalar(rise),
      drag: 1,
    });
  }

  private glint(at: THREE.Vector3): void {
    _up.copy(at).normalize();
    _pos.copy(at).addScaledVector(_up, 0.3);
    this.mote(_pos, MEADOW_GLINT, 0.5);
  }
}

/** Seconds a meadow takes to finish opening, edge to edge. For tests and screenshots. */
export const MEADOW_OPEN_SECONDS = MEADOW.radius / MEADOW.waveSpeed + MEADOW.growTime + 0.15;
