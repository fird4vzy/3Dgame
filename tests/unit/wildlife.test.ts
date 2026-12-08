import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { planWorld, type WorldLayout } from '../../src/game/world/layout';
import { PlanetTerrain } from '../../src/game/world/PlanetTerrain';
import { surfacePoint } from '../../src/game/world/placement';
import { SEA_LEVEL_RADIUS } from '../../src/config/constants';
import { PONDS } from '../../src/data/wildlife';
import { DISTRICTS } from '../../src/data/content';
import {
  Wildlife,
  butterflyPresence,
  frogHop,
  frogsSing,
  groundDistance,
  planWildlife,
  type WildlifePlan,
} from '../../src/game/world/Wildlife';

const SEA = SEA_LEVEL_RADIUS;
const height = (p: THREE.Vector3): number => PlanetTerrain.heightAt(p.clone().normalize());

function ring(centre: THREE.Vector3, radius: number, steps: number): THREE.Vector3[] {
  const up = centre.clone().normalize();
  const along = new THREE.Vector3(0, 1, 0).projectOnPlane(up).normalize();
  const side = up.clone().cross(along).normalize();
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return centre.clone().addScaledVector(along, Math.cos(a) * radius).addScaledVector(side, Math.sin(a) * radius);
  });
}

describe('where the creatures live (docs/40)', () => {
  let layout: WorldLayout;
  let plan: WildlifePlan;
  beforeAll(() => {
    layout = planWorld();
    plan = planWildlife(layout);
  });

  it('puts every pond in shallow water with a bank near it', () => {
    for (const pond of PONDS) {
      const centre = surfacePoint(pond.at, 0).normalize().multiplyScalar(SEA);
      const depth = SEA - height(centre);
      expect(depth, pond.id).toBeGreaterThan(0.35);
      expect(depth, pond.id).toBeLessThan(2.5);
      for (const point of ring(centre, 2, 10)) expect(SEA - height(point), pond.id).toBeGreaterThan(0.25);
      const bank = [3, 4, 5].some((r) => ring(centre, r, 16).some((p) => height(p) > SEA + 0.05));
      expect(bank, pond.id).toBe(true);
    }
  });

  it('keeps the lagoon’s koi clear of the gate standing in it', () => {
    const torii = layout.seaTorii!.position;
    for (const pond of plan.ponds) expect(pond.swim.distanceTo(torii)).toBeGreaterThan(6);
  });

  it('circles the koi in water, a metre or so off a bank she can stand on', () => {
    for (const pond of plan.ponds) {
      // The middle of the circle is water; its edge comes within a stride of dry ground.
      expect(height(pond.swim)).toBeLessThan(SEA - 0.05);
      const edge = ring(pond.swim, pond.reach + 1.6, 32).some((p) => height(p) > SEA + 0.05);
      expect(edge).toBe(true);
    }
  });

  it('sits the frogs on the bank by the koi, at the water’s edge', () => {
    let frogs = 0;
    for (const pond of plan.ponds) {
      expect(pond.banks.length).toBeGreaterThanOrEqual(2);
      for (const bank of pond.banks) {
        expect(bank.length()).toBeGreaterThan(SEA + 0.05);
        expect(bank.length()).toBeLessThan(SEA + 1.05);
        expect(groundDistance(bank, pond.swim)).toBeLessThan(6.5);
        frogs++;
      }
    }
    expect(frogs).toBeGreaterThanOrEqual(8);
  });

  it('keeps the butterflies’ gardens on dry open ground in every district, off the houses', () => {
    expect(plan.gardens.length).toBe(DISTRICTS.length * 2);
    const standing = [...layout.districts.values()].flatMap((d) => [...d.props, ...d.village, ...d.lamps]);
    for (const garden of plan.gardens) {
      expect(garden.length()).toBeGreaterThan(SEA + 0.4);
      for (const thing of standing) expect(thing.distanceTo(garden)).toBeGreaterThan(3.1);
    }
  });
});

describe('what they do', () => {
  it('sends a frog away from her feet, into the water when that is where away is', () => {
    const plan = planWildlife(planWorld());
    let rng = 0.5;
    const steady = (): number => rng;
    for (const pond of plan.ponds) {
      for (const bank of pond.banks) {
        // She comes from the land side, so away is toward the water.
        const inland = bank.clone().sub(pond.swim).projectOnPlane(bank.clone().normalize()).normalize();
        const threat = bank.clone().addScaledVector(inland, 1);
        const { to, dive } = frogHop(bank, threat, steady);
        expect(groundDistance(to, threat)).toBeGreaterThan(groundDistance(bank, threat));
        expect(groundDistance(to, bank)).toBeGreaterThan(0.7);
        expect(groundDistance(to, bank)).toBeLessThan(1.4);
        if (dive) expect(to.length()).toBeCloseTo(SEA, 5);
      }
      rng = (rng + 0.37) % 1;
    }
  });

  it('has butterflies only in dry daylight, and frogs singing by night or in rain', () => {
    expect(butterflyPresence({ sunHeight: 0.8, night: 0, rain: 0 })).toBe(1);
    expect(butterflyPresence({ sunHeight: -0.2, night: 1, rain: 0 })).toBe(0);
    expect(butterflyPresence({ sunHeight: 0.8, night: 0, rain: 0.8 })).toBe(0);
    expect(frogsSing({ sunHeight: 0.8, night: 0, rain: 0 })).toBe(false);
    expect(frogsSing({ sunHeight: -0.2, night: 0.9, rain: 0 })).toBe(true);
    expect(frogsSing({ sunHeight: 0.8, night: 0, rain: 0.6 })).toBe(true);
  });

  it('scatters the koi, hops the frogs and lifts the butterflies as she comes up, with no models loaded', () => {
    const plan = planWildlife(planWorld());
    const wildlife = new Wildlife(plan);
    const day = { sunHeight: 0.8, night: 0, rain: 0 };
    const state = wildlife as unknown as {
      koi: Array<{ pond: number; dart: number; gather: number }>;
      frogs: Array<{ pond: number; state: string; at: THREE.Vector3; home: THREE.Vector3 }>;
      butterflies: Array<{ pos: THREE.Vector3; rest: number; visiting: number | null }>;
    };
    const pond = plan.ponds[0]!;
    const bank = pond.banks[0]!;
    // Running down to the bank, five metres a second.
    const up = bank.clone().normalize();
    const inland = bank.clone().sub(pond.swim).projectOnPlane(up).normalize();
    let darted = 0;
    for (let i = 0; i <= 24; i++) {
      const at = bank.clone().addScaledVector(inland, 6 - i * 0.25);
      wildlife.update(0.05, at, at, day);
      darted = Math.max(darted, state.koi.filter((k) => k.pond === 0 && k.dart > 0).length);
    }
    expect(darted).toBeGreaterThan(0);
    expect(state.frogs.some((f) => f.pond === 0 && (f.state !== 'sit' || f.at.distanceTo(f.home) > 0.5))).toBe(true);

    // Standing there: the koi stop scattering and come to the bank in front of her.
    for (let i = 0; i < 160; i++) wildlife.update(0.05, bank, bank, day);
    const koi = state.koi.filter((k) => k.pond === 0);
    expect(koi.every((k) => k.dart === 0)).toBe(true);
    expect(koi.filter((k) => k.gather > 0.9).length).toBe(koi.length);

    // A butterfly at rest takes off when she is beside it.
    const resting = state.butterflies.find((b) => b.visiting === null)!;
    resting.rest = 5;
    wildlife.update(0.05, resting.pos.clone(), resting.pos.clone(), day);
    expect(resting.rest).toBe(0);
  });
});
