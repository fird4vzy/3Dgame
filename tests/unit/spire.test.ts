import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { planWorld, type WorldLayout } from '../../src/game/world/layout';
import { PlanetTerrain } from '../../src/game/world/PlanetTerrain';
import { surfaceQuaternion } from '../../src/game/world/placement';
import { landPoint } from '../../src/game/world/Activities';
import { SEA_LEVEL_RADIUS } from '../../src/config/constants';
import { SOUVENIRS } from '../../src/data/activities';

/** How far `point` is from the segment `from`–`to`. */
function offSegment(point: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3): number {
  return new THREE.Line3(from, to).closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point);
}

function offPath(point: THREE.Vector3, path: readonly THREE.Vector3[]): number {
  let nearest = Infinity;
  for (let i = 0; i < path.length - 1; i++) nearest = Math.min(nearest, offSegment(point, path[i]!, path[i + 1]!));
  return nearest;
}

function samples(path: readonly THREE.Vector3[], step: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const length = path[i]!.distanceTo(path[i + 1]!);
    for (let d = 0; d < length; d += step) out.push(path[i]!.clone().lerp(path[i + 1]!, d / length));
  }
  out.push(path[path.length - 1]!.clone());
  return out;
}

describe('the way up to the lighthouse (docs/38)', () => {
  let world: WorldLayout;
  beforeAll(() => {
    world = planWorld();
  });

  it('runs out of the tower by its door', () => {
    const { approach, lighthouse } = world;
    const up = lighthouse.clone().normalize();
    const door = new THREE.Vector3(0, 0, 1).applyQuaternion(surfaceQuaternion(lighthouse, approach.doorYaw));
    const toEnd = approach.path[approach.path.length - 1]!.clone().sub(lighthouse).projectOnPlane(up).normalize();
    expect(door.dot(toEnd)).toBeGreaterThan(0.99);
  });

  it('passes every other district’s houses, stalls and lamps with a pace to spare', () => {
    // Half the path (0.85) and most of a pace, from the edge of each thing.
    const spare = 1.6;
    let nearest = Infinity;
    for (const point of samples(world.approach.path, 0.5)) {
      for (const [id, district] of world.districts) {
        if (id === 'spire') continue;
        const reach: Array<[THREE.Vector3[], number]> = [
          [district.props, id === 'landing' ? 3.5 : 2.5],
          [district.village, 1.5],
          [district.lamps, 0.4],
        ];
        for (const [things, size] of reach) {
          for (const thing of things) nearest = Math.min(nearest, thing.distanceTo(point) - size);
        }
      }
    }
    expect(nearest).toBeGreaterThan(spare);
  });

  it('stays out of the sea', () => {
    for (const point of samples(world.approach.path, 0.5)) {
      expect(PlanetTerrain.heightAt(point)).toBeGreaterThan(SEA_LEVEL_RADIUS + 0.4);
    }
  });

  it('passes the keeper’s cottage at its door, and its branch never cuts through the tower', () => {
    const { approach, keeper, lighthouse } = world;
    expect(offPath(keeper.position, approach.path)).toBeGreaterThan(4.2);
    expect(offPath(keeper.position, approach.path)).toBeLessThan(5);
    expect(offSegment(lighthouse, approach.branch.from, approach.branch.to)).toBeGreaterThan(5);
    // The cottage's door, the model's +Z, looks at the stones.
    const up = keeper.position.clone().normalize();
    const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(surfaceQuaternion(keeper.position, keeper.yaw));
    const toBranch = approach.branch.from.clone().sub(keeper.position).projectOnPlane(up).normalize();
    expect(facing.dot(toBranch)).toBeGreaterThan(0.99);
  });

  it('lines it with lamps that stand clear of each other, the lanterns and the stones', () => {
    const { approach } = world;
    const lamps = world.districts.get('spire')!.lamps;
    expect(lamps.length).toBeGreaterThanOrEqual(5);
    for (const [i, lamp] of lamps.entries()) {
      for (const other of lamps.slice(i + 1)) expect(lamp.distanceTo(other)).toBeGreaterThan(2);
      for (const lantern of approach.lanterns) expect(lamp.distanceTo(lantern)).toBeGreaterThan(1);
      expect(offPath(lamp, approach.path)).toBeGreaterThan(1.2);
      expect(offSegment(lamp, approach.branch.from, approach.branch.to)).toBeGreaterThan(1.2);
    }
    expect(approach.lanterns).toHaveLength(4);
    for (const lantern of approach.lanterns) expect(offPath(lantern, approach.path)).toBeGreaterThan(1.2);
  });

  it('has Bea at her own door, or at the tower’s', () => {
    const { approach, lighthouse } = world;
    expect(approach.beaHome.position.distanceTo(approach.branch.to)).toBeLessThan(1.2);
    const door = approach.path[approach.path.length - 1]!;
    expect(approach.beaTower.position.distanceTo(door)).toBeLessThan(1.6);
    expect(approach.beaTower.position.distanceTo(lighthouse)).toBeGreaterThan(door.distanceTo(lighthouse));
  });

  it('keeps the spinning top where its hint says: beside the path, halfway up', () => {
    const top = SOUVENIRS.find((s) => s.id === 'omiyage_top')!;
    const at = landPoint(top.at, 0);
    const { path, lanterns } = world.approach;
    expect(offPath(at, path)).toBeGreaterThan(1);
    expect(offPath(at, path)).toBeLessThan(2.5);
    const fromDoor = at.distanceTo(path[path.length - 1]!);
    const fromEntrance = at.distanceTo(path[0]!);
    expect(Math.abs(fromDoor - fromEntrance)).toBeLessThan(6);
    for (const thing of [...world.districts.get('spire')!.lamps, ...lanterns]) {
      expect(thing.distanceTo(at)).toBeGreaterThan(1.2);
    }
  });
});
