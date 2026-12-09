import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '../../src/core/events/EventBus';
import { Entity } from '../../src/engine/entity/Entity';
import { BvhWorld } from '../../src/engine/physics/BvhWorld';
import type { InputManager } from '../../src/engine/input/InputManager';
import { InputManager as RealInput } from '../../src/engine/input/InputManager';
import {
  SphericalCharacterController,
  type Lightness,
} from '../../src/game/components/SphericalCharacterController';
import { SpellSystem } from '../../src/game/systems/SpellSystem';
import { threadPath } from '../../src/game/world/spells/LanternThread';
import { Meadow, flowerGeometry } from '../../src/game/world/spells/Meadow';
import { Feathers } from '../../src/game/world/spells/Feathers';
import { FireflyCall, nearestFinds } from '../../src/game/world/spells/FireflyCall';
import { SkyLanterns } from '../../src/game/world/spells/SkyLanterns';
import { PlanetTerrain } from '../../src/game/world/PlanetTerrain';
import { SEA_LEVEL_RADIUS } from '../../src/config/constants';
import { FEATHER, FIREFLIES, LANTERN, MEADOW, SPELLS } from '../../src/data/spells';
import { CONTRACTS } from '../../src/data/content';

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('the spells', () => {
  const make = (): { spells: SpellSystem; events: string[] } => {
    const bus = new EventBus();
    const events: string[] = [];
    bus.on('spell:learned', ({ id }) => events.push(`learned:${id}`));
    bus.on('spell:cast', ({ id }) => events.push(`cast:${id}`));
    bus.on('spell:ended', ({ id }) => events.push(`ended:${id}`));
    bus.on('spell:fizzled', ({ id, reason }) => events.push(`fizzled:${id}:${reason}`));
    return { spells: new SpellSystem(bus), events };
  };

  it('are learned one more with each of the first deliveries, and the last with the last parcel', () => {
    const { spells, events } = make();
    expect(spells.knows('thread')).toBe(true);
    expect(spells.knows('feather')).toBe(false);
    spells.setDeliveries(1);
    expect(spells.knows('feather')).toBe(true);
    expect(spells.knows('meadow')).toBe(false);
    spells.setDeliveries(2);
    expect(spells.knows('meadow')).toBe(true);
    spells.setDeliveries(3);
    expect(spells.knows('fireflies')).toBe(true);
    spells.setDeliveries(CONTRACTS.length - 1);
    expect(spells.knows('lantern')).toBe(false);
    spells.setDeliveries(CONTRACTS.length);
    expect(spells.knows('lantern')).toBe(true);
    expect(events).toEqual(['learned:feather', 'learned:meadow', 'learned:fireflies', 'learned:lantern']);
    // Every spell can be had in one play-through, and the sky lantern is the festival's.
    for (const spell of SPELLS) expect(spell.learnedAfter).toBeLessThanOrEqual(CONTRACTS.length);
    expect(SPELLS.find((spell) => spell.id === 'lantern')!.learnedAfter).toBe(CONTRACTS.length);
  });

  it('are restored from a save without announcing themselves', () => {
    const { spells, events } = make();
    spells.setDeliveries(CONTRACTS.length, false);
    expect(SPELLS.every((spell) => spells.knows(spell.id))).toBe(true);
    expect(events).toEqual([]);
  });

  it('cannot be cast before they are learned, or again while cooling', () => {
    const { spells, events } = make();
    expect(spells.cast('meadow')).toBe('unknown');
    expect(spells.cast('thread')).toBeNull();
    expect(spells.cast('thread')).toBe('cooling');
    spells.tick(2);
    expect(spells.cast('thread')).toBeNull();
    // Mashing a key while it cools is not worth a sound or a word.
    expect(events).toEqual(['fizzled:meadow:unknown', 'cast:thread', 'cast:thread']);
  });

  it('let the world refuse, and cost nothing when it does', () => {
    const { spells } = make();
    spells.setDeliveries(1, false);
    expect(spells.cast('feather', () => 'heavy')).toBe('heavy');
    expect(spells.slots.find((slot) => slot.id === 'feather')!.cooling).toBe(0);
    expect(spells.cast('feather')).toBeNull();
  });

  it('hold for their duration, then end once', () => {
    const { spells, events } = make();
    spells.setDeliveries(1, false);
    spells.cast('feather');
    const duration = SPELLS.find((spell) => spell.id === 'feather')!.duration;
    spells.tick(duration - 0.5);
    expect(spells.isActive('feather')).toBe(true);
    expect(spells.slots.find((slot) => slot.id === 'feather')!.active).toBeCloseTo(0.5 / duration, 5);
    spells.tick(1);
    spells.tick(1);
    expect(spells.isActive('feather')).toBe(false);
    expect(events.filter((e) => e === 'ended:feather')).toHaveLength(1);
  });

  it('forget all but the first on a new run', () => {
    const { spells } = make();
    spells.setDeliveries(5, false);
    spells.cast('feather');
    spells.reset();
    expect(spells.knows('thread')).toBe(true);
    expect(spells.knows('feather')).toBe(false);
    expect(spells.isActive('feather')).toBe(false);
  });

  it('are on 1 to 5', () => {
    const input = new RealInput({} as unknown as HTMLElement, { emit: () => undefined } as unknown as EventBus);
    const press = (code: string): void =>
      (input as unknown as { onKeyDown: (e: Partial<KeyboardEvent>) => void }).onKeyDown({
        code,
        repeat: false,
        preventDefault: () => {},
      });
    press('Digit2');
    press('Digit5');
    expect(input.wasPressed('spell2')).toBe(true);
    expect(input.wasPressed('spell5')).toBe(true);
    expect(input.wasPressed('spell1')).toBe(false);
  });
});

describe('Featherstep', () => {
  /** A flat patch at the north pole, and the height of one held jump on it. */
  function jumpHeight(light: Lightness | null): { height: number; landingSpeed: number } {
    const ground = new THREE.Mesh(new THREE.BoxGeometry(200, 2, 200));
    ground.geometry.translate(0, 59, 0);
    const world = new BvhWorld();
    world.build(ground);
    let frame = 0;
    const input = {
      getAxis2D: () => ({ x: 0, y: 0 }),
      isDown: (action: string) => action === 'jump',
      wasPressedWithin: () => frame === 30,
      consume: () => {},
    } as unknown as InputManager;
    let landingSpeed = 0;
    const bus = {
      emit: (name: string, payload: { impactSpeed?: number }) => {
        if (name === 'player:landed' && frame > 30) landingSpeed = payload.impactSpeed ?? 0;
      },
    } as unknown as EventBus;
    const player = new Entity('player', new THREE.Group());
    player.object3D.position.set(0, 60, 0);
    const controller = player.addComponent(
      new SphericalCharacterController({
        world,
        input,
        bus,
        camera: new THREE.PerspectiveCamera(),
        heading: (out) => out.set(1, 0, 0),
        lightness: () => light,
      }),
    );
    let top = 0;
    for (frame = 0; frame < 400; frame++) {
      controller.fixedUpdate(1 / 60);
      top = Math.max(top, player.object3D.position.length() - 60);
    }
    return { height: top, landingSpeed };
  }

  it('lifts a jump to a roof and lets her down gently', () => {
    const foot = jumpHeight(null);
    const feather = jumpHeight(FEATHER);
    expect(foot.height).toBeGreaterThan(1);
    expect(foot.height).toBeLessThan(1.5);
    // Three times a jump on foot: onto a wall or a low roof, not into the sky.
    expect(feather.height).toBeGreaterThan(3.4);
    expect(feather.height).toBeLessThan(4.5);
    expect(feather.landingSpeed).toBeLessThanOrEqual(FEATHER.maxFall + 0.05);
  });
});

describe('the lantern thread', () => {
  const at = (x: number, y: number, z: number, lift: number): THREE.Vector3 => {
    const direction = new THREE.Vector3(x, y, z).normalize();
    return direction.multiplyScalar(PlanetTerrain.heightAt(direction) + lift);
  };

  it('climbs out of sight of the horizon on a long run, and stays low on a short one', () => {
    const from = at(0, 1, 0, 1.05);
    const near = threadPath(from, at(0, 1, -0.1, 1.25));
    const far = threadPath(from, at(0.6, 0.3, -0.7, 1.25));
    const top = (path: THREE.Vector3[]) => Math.max(...path.map((p) => p.length() - Math.max(PlanetTerrain.heightAt(p), SEA_LEVEL_RADIUS)));
    expect(top(near)).toBeLessThan(2);
    expect(top(far)).toBeGreaterThan(5);
    // Ten metres out it is already well above her head.
    const tenMetres = far.find((p) => p.distanceTo(from) > 10)!;
    expect(tenMetres.length() - PlanetTerrain.heightAt(tenMetres)).toBeGreaterThan(4);
  });

  it('starts at the lantern, ends at the person, and keeps off the ground between', () => {
    const from = at(0.2, 0.9, 0.35, 1.05);
    const to = at(0.45, 0.8, 0.2, 1.25);
    const path = threadPath(from, to);
    expect(path[0]!.distanceTo(from)).toBeLessThan(1e-6);
    expect(path[path.length - 1]!.distanceTo(to)).toBeLessThan(1e-6);
    for (const point of path) {
      const ground = Math.max(PlanetTerrain.heightAt(point), SEA_LEVEL_RADIUS);
      expect(point.length() - ground).toBeGreaterThan(0.3);
    }
  });

  it('climbs over a roof in its way', () => {
    const from = at(0, 1, 0.05, 1.05);
    const to = at(0, 1, -0.4, 1.25);
    const flat = threadPath(from, to);
    // A box four metres high halfway along.
    const middle = flat[Math.floor(flat.length / 2)]!.clone().normalize();
    const ground = PlanetTerrain.heightAt(middle);
    const house = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 5));
    house.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), middle);
    house.position.copy(middle).multiplyScalar(ground + 2);
    house.updateMatrixWorld(true);
    house.geometry.applyMatrix4(house.matrixWorld);
    const world = new BvhWorld();
    world.build(new THREE.Mesh(house.geometry));

    const over = threadPath(from, to, world);
    const atRoof = (path: THREE.Vector3[]) => path[Math.floor(path.length / 2)]!.length() - ground;
    expect(atRoof(over)).toBeGreaterThan(4.5);
    expect(atRoof(over) - atRoof(flat)).toBeGreaterThan(1.5);
  });
});

describe('Meadow Wake', () => {
  const centre = (() => {
    const direction = new THREE.Vector3(0.2, 0.9, 0.35).normalize();
    return direction.multiplyScalar(PlanetTerrain.heightAt(direction));
  })();

  it('opens flowers round her feet, on the ground, in a wave', () => {
    const meadow = new Meadow(null, null);
    const sown = meadow.sow(centre, rng(7), () => true);
    // Every spot planted when the ground takes them all: the clumps and the loose ones.
    expect(sown).toBeGreaterThanOrEqual(MEADOW.clumps * MEADOW.perClump[0] + MEADOW.scattered);
    expect(sown).toBeLessThanOrEqual(MEADOW.clumps * MEADOW.perClump[1] + MEADOW.scattered);
    meadow.update(0.01);
    // At first only the nearest have begun to open.
    const opened = (): number => {
      const matrix = new THREE.Matrix4();
      const scale = new THREE.Vector3();
      let n = 0;
      for (let i = 0; i < meadow.mesh.count; i++) {
        meadow.mesh.getMatrixAt(i, matrix);
        matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
        if (scale.x > 0.3) n++;
      }
      return n;
    };
    meadow.update(0.4);
    const early = opened();
    for (let i = 0; i < 60; i++) meadow.update(1 / 30);
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(sown / 2);
    expect(opened()).toBe(sown);

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    for (let i = 0; i < meadow.mesh.count; i++) {
      meadow.mesh.getMatrixAt(i, matrix);
      position.setFromMatrixPosition(matrix);
      expect(Math.abs(position.length() - PlanetTerrain.heightAt(position))).toBeLessThan(0.05);
      expect(position.distanceTo(centre)).toBeLessThan(MEADOW.radius + MEADOW.clumpRadius);
    }
  });

  it('closes the oldest flowers to make room, and never more than it holds', () => {
    const meadow = new Meadow(null, null, 1800);
    const random = rng(3);
    for (let cast = 0; cast < 6; cast++) {
      meadow.sow(centre, random, () => true);
      for (let i = 0; i < 90; i++) meadow.update(1 / 30);
    }
    expect(meadow.mesh.count).toBeLessThanOrEqual(1800);
    expect(meadow.count).toBeLessThanOrEqual(1800);
    // Room was made in time: at least the last two meadows are still standing.
    expect(meadow.count).toBeGreaterThan(2 * MEADOW.clumps * MEADOW.perClump[0]);
  });

  it('is sown only where the ground will take it', () => {
    const meadow = new Meadow(null, null);
    expect(meadow.sow(centre, rng(1), () => false)).toBe(0);
  });

  it('colours the petals and leaves the stem green', () => {
    const geometry = flowerGeometry();
    const tint = geometry.getAttribute('aTint');
    const colour = geometry.getAttribute('color');
    let petals = 0;
    for (let i = 0; i < tint.count; i++) {
      if (tint.getX(i) === 1) {
        petals++;
        expect(colour.getX(i)).toBe(1);
      } else {
        expect(colour.getY(i)).toBeGreaterThan(colour.getZ(i));
      }
    }
    expect(petals).toBeGreaterThan(0);
  });
});

describe('the feathers Featherstep sheds', () => {
  it('sink slower than she falls, turn to the camera, and are gone at the end of their lives', () => {
    const feathers = new Feathers(8);
    const at = new THREE.Vector3(0, 63, 0);
    const camera = new THREE.Vector3(0, 63, 6);
    const random = rng(11);
    for (let i = 0; i < 3; i++) feathers.emit(at, random);
    expect(feathers.live).toBe(3);

    for (let i = 0; i < 60; i++) feathers.update(1 / 60, camera);
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    feathers.mesh.getMatrixAt(0, matrix);
    matrix.decompose(position, rotation, scale);
    // A second in, it has sunk well under a metre, not the 9 m a body falls.
    expect(position.y).toBeGreaterThan(at.y - 0.8);
    expect(scale.x).toBeGreaterThan(0.1);
    // Its face is turned to the camera, more than edge-on.
    const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(rotation);
    expect(Math.abs(normal.dot(camera.clone().sub(position).normalize()))).toBeGreaterThan(0.25);

    for (let i = 0; i < 240; i++) feathers.update(1 / 60, camera);
    expect(feathers.live).toBe(0);
  });

  it('reuse the oldest when more are shed than they hold', () => {
    const feathers = new Feathers(4);
    for (let i = 0; i < 10; i++) feathers.emit(new THREE.Vector3(0, 61, 0));
    expect(feathers.live).toBe(4);
  });
});

describe('Firefly Call', () => {
  const ground = (x: number, y: number, z: number, lift = 0): THREE.Vector3 => {
    const d = new THREE.Vector3(x, y, z).normalize();
    return d.multiplyScalar(PlanetTerrain.heightAt(d) + lift);
  };

  it('goes to the nearest lost things within reach, and no farther', () => {
    const her = ground(0, 1, 0);
    const near = ground(0.05, 1, 0);
    const nearer = ground(0, 1, 0.03);
    const far = ground(1, 0.2, 0);
    expect(nearestFinds(her, [far, near, nearer])).toEqual([nearer, near]);
    const many = Array.from({ length: 12 }, (_, i) => ground(0.01 * (i + 1), 1, 0));
    expect(nearestFinds(her, many)).toHaveLength(FIREFLIES.targets);
    expect(nearestFinds(her, [far])).toEqual([]);
  });

  it('flies out, waits over each find, and leaves the ones that are found', () => {
    const call = new FireflyCall();
    const camera = new THREE.PerspectiveCamera();
    const her = ground(0, 1, 0, 1);
    const a = ground(0.15, 1, 0);
    const b = ground(0, 1, 0.2);
    camera.position.copy(her).multiplyScalar(1.05);
    call.send(her, [a, b], rng(5));
    expect(call.live).toBe(2 * FIREFLIES.perTarget);

    for (let i = 0; i < 6 * 60; i++) call.update(1 / 60, camera);
    const waiting = call.waitingOver();
    expect(waiting.filter((p) => p.equals(a))).toHaveLength(FIREFLIES.perTarget);
    expect(waiting.filter((p) => p.equals(b))).toHaveLength(FIREFLIES.perTarget);

    // b is picked up: its fireflies go out, a's stay.
    call.keepOnly([a]);
    for (let i = 0; i < 2 * 60; i++) call.update(1 / 60, camera);
    expect(call.live).toBe(FIREFLIES.perTarget);
    call.release();
    for (let i = 0; i < 2 * 60; i++) call.update(1 / 60, camera);
    expect(call.live).toBe(0);
  });
});

describe('Sky Lantern', () => {
  it('rises and drifts toward the mountain, and goes out at the end of its flight', () => {
    const lanterns = new SkyLanterns();
    const camera = new THREE.PerspectiveCamera();
    const start = new THREE.Vector3(0, 61.5, 0);
    const toward = new THREE.Vector3(1, 0, 0);
    lanterns.release(start, toward, rng(2));
    for (let i = 0; i < 10 * 60; i++) lanterns.update(1 / 60, camera);
    const [height] = lanterns.heights;
    // Half a metre a second once it is warm: it goes away more than it goes up.
    expect(height! - start.length()).toBeGreaterThan(4);
    expect(height! - start.length()).toBeLessThan(9);
    for (let i = 0; i < LANTERN.life * 1.2 * 60; i++) lanterns.update(1 / 60, camera);
    expect(lanterns.live).toBe(0);
  });

  it('keeps no more in the sky than it holds', () => {
    const lanterns = new SkyLanterns(6);
    for (let i = 0; i < 10; i++) lanterns.release(new THREE.Vector3(0, 61, 0), new THREE.Vector3(1, 0, 0));
    expect(lanterns.live).toBe(6);
  });

  it('drifts the way it is sent', () => {
    const lanterns = new SkyLanterns();
    const camera = new THREE.PerspectiveCamera();
    lanterns.release(new THREE.Vector3(0, 61, 0), new THREE.Vector3(1, 0, 0), rng(4));
    for (let i = 0; i < 20 * 60; i++) lanterns.update(1 / 60, camera);
    const position = (lanterns as unknown as { lanterns: Array<{ alive: boolean; position: THREE.Vector3 }> }).lanterns.find(
      (l) => l.alive,
    )!.position;
    expect(position.x).toBeGreaterThan(2);
  });
});
