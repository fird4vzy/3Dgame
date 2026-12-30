import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '../../src/core/events/EventBus';
import { planWorld, type WorldLayout } from '../../src/game/world/layout';
import { PlanetTerrain } from '../../src/game/world/PlanetTerrain';
import { surfacePoint } from '../../src/game/world/placement';
import { DistrictRegistry } from '../../src/game/world/DistrictRegistry';
import { FESTIVAL_HOUR, START_HOUR, sunDirection } from '../../src/game/world/DayCycle';
import { WEATHER } from '../../src/game/world/Weather';
import { IlluminationSystem, lampsBurn } from '../../src/game/systems/IlluminationSystem';
import { HEAD_ROOM, LANTERN_DROP, planGarlands, type GarlandPlan } from '../../src/game/world/garlands';
import { LanternStrings } from '../../src/game/world/LanternStrings';
import { LighthouseBeam } from '../../src/game/world/LighthouseBeam';
import { opening } from '../../src/game/world/opening';
import { softDot } from '../../src/game/world/spells/FireflyCall';
import { DISTRICTS, NPCS } from '../../src/data/content';

const at = (hour: number): number => sunDirection(hour).y;
const overGround = (p: THREE.Vector3): number => p.length() - PlanetTerrain.heightAt(p.clone().normalize());
const along = (a: THREE.Vector3, b: THREE.Vector3): number => a.angleTo(b) * Math.min(a.length(), b.length());

describe('lamps by the hour (docs/43)', () => {
  it('are out through the day and at full strength all night', () => {
    for (const hour of [START_HOUR, 11, 13, 15]) expect(lampsBurn(at(hour), WEATHER.clear)).toBe(0);
    for (const hour of [18.5, 21, 0, 3, 5.5]) expect(lampsBurn(at(hour), WEATHER.clear)).toBe(1);
  });

  it('are up already at the festival’s hour, while the sun still is', () => {
    expect(at(FESTIVAL_HOUR)).toBeGreaterThan(0);
    expect(lampsBurn(at(FESTIVAL_HOUR), WEATHER.clear)).toBeGreaterThan(0.5);
  });

  it('are lit again at noon under a downpour or in thick mist, and not for a few clouds', () => {
    expect(lampsBurn(at(12), WEATHER.rain)).toBeGreaterThan(0.5);
    expect(lampsBurn(at(12), WEATHER.mist)).toBeGreaterThan(0.3);
    expect(lampsBurn(at(12), WEATHER.cloudy)).toBe(0);
  });
});

describe('bringing a district its light', () => {
  function oneLamp(): { system: IlluminationSystem; light: THREE.PointLight; paper: THREE.MeshToonMaterial } {
    const system = new IlluminationSystem(new EventBus(), new DistrictRegistry(), null);
    const light = new THREE.PointLight(0xffffff, 0);
    const paper = new THREE.MeshToonMaterial();
    system.registerLamps({
      district: 'landing',
      lights: [light],
      bulbs: [new THREE.Mesh(new THREE.BoxGeometry(), paper)],
      delays: [0],
    });
    return { system, light, paper };
  }

  it('is seen at noon: the lamps burn at full strength, then settle to the day', () => {
    const { system, light, paper } = oneLamp();
    system.setBurning(0);
    system.ignite('landing');
    for (let i = 0; i < 60 * 3; i++) system.update(1 / 60);
    expect(light.intensity).toBeGreaterThan(10);
    expect(system.burningIn('landing')).toBeGreaterThan(0.99);

    for (let i = 0; i < 60 * 8; i++) system.update(1 / 60);
    expect(system.burningIn('landing')).toBe(0);
    expect(light.intensity).toBeLessThan(0.01);
    // Lit, and outshone: not the same as a lamp that is out.
    expect(paper.emissiveIntensity).toBeGreaterThan(0.2);
  });

  it('follows the hour from then on, and a district still dark stays dark', () => {
    const { system, light } = oneLamp();
    system.setBurning(1);
    expect(light.intensity).toBe(0);
    system.restore(['landing']);
    const night = light.intensity;
    system.setBurning(0.5);
    expect(light.intensity).toBeCloseTo(night / 2, 5);
    system.reset();
    system.setBurning(1);
    expect(light.intensity).toBe(0);
  });
});

describe('the festival’s strings', () => {
  let layout: WorldLayout;
  let plan: GarlandPlan;
  beforeAll(() => {
    layout = planWorld();
    plan = planGarlands(layout);
  });

  it('hang in every district', () => {
    for (const { id } of DISTRICTS) {
      const lanterns = plan.cords.filter((cord) => cord.district === id).flatMap((cord) => cord.lanterns);
      expect(lanterns.length, id).toBeGreaterThanOrEqual(20);
    }
  });

  it('hang over her head everywhere, and over the camera’s', () => {
    for (const cord of plan.cords) {
      for (const lantern of cord.lanterns) {
        expect(overGround(lantern) - LANTERN_DROP).toBeGreaterThanOrEqual(HEAD_ROOM - 1e-6);
      }
    }
  });

  it('are clear of the houses and of the trees between districts', () => {
    const houses = layout.districts.get('landing')!.props;
    const trees = layout.wilderness.trees.flat();
    for (const cord of plan.cords) {
      for (const lantern of cord.lanterns) {
        for (const house of houses) if (overGround(lantern) < 4.8) expect(along(house, lantern)).toBeGreaterThan(2.9);
        for (const tree of trees) if (overGround(lantern) < 7) expect(along(tree, lantern)).toBeGreaterThan(2.9);
      }
    }
  });

  it('have their poles off the paths and out of everyone’s way', () => {
    const { path, branch } = layout.approach;
    const segments = [...path.slice(1).map((to, i) => [path[i]!, to] as const), [branch.from, branch.to] as const];
    const people = NPCS.filter((npc) => npc.id !== 'bea').map((npc) => surfacePoint(npc.at, 0));
    for (const { position } of plan.poles) {
      for (const [from, to] of segments) {
        const nearest = new THREE.Line3(from, to).closestPointToPoint(position, true, new THREE.Vector3());
        expect(nearest.distanceTo(position)).toBeGreaterThan(0.85);
      }
      for (const person of [...people, layout.approach.beaHome.position, layout.approach.beaTower.position]) {
        expect(person.distanceTo(position)).toBeGreaterThan(1);
      }
    }
  });

  it('put a string across the first picture of the game, and no pole in the middle of it', () => {
    const { position, view } = opening();
    const up = position.clone().normalize();
    const eye = position.clone().addScaledVector(view, -4.96).addScaledVector(up, 2.1);
    const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 400);
    camera.position.copy(eye);
    camera.up.copy(up);
    camera.lookAt(eye.clone().addScaledVector(view, Math.cos(0.12)).addScaledVector(up, -Math.sin(0.12)));
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const onScreen = (point: THREE.Vector3): THREE.Vector3 | null => {
      const p = point.clone().project(camera);
      return p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 ? p : null;
    };

    const top = plan.cords.map((cord) => cord.lanterns.map(onScreen).filter((p) => p !== null && p.y > 0.6));
    const across = top.sort((a, b) => b.length - a.length)[0]!;
    expect(across.length).toBeGreaterThanOrEqual(8);
    const xs = across.map((p) => p!.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1.5);

    for (const pole of plan.poles) {
      // Beyond the crest of the hill they are part of the view.
      if (pole.position.distanceTo(eye) > 16) continue;
      const foot = onScreen(pole.position);
      if (foot) expect(Math.abs(foot.x)).toBeGreaterThan(0.7);
    }
  });

  it('are the same every time', () => {
    const again = planGarlands(planWorld());
    expect(again.poles.map((p) => p.position.toArray())).toEqual(plan.poles.map((p) => p.position.toArray()));
  });

  it('are drawn in a handful of meshes that are culled at the horizon', () => {
    const strings = new LanternStrings(plan, new Map());
    expect(strings.count).toBe(plan.cords.reduce((sum, cord) => sum + cord.lanterns.length, 0));
    expect(strings.group.children.length).toBeLessThanOrEqual(DISTRICTS.length + 3);
    for (const child of strings.group.children) {
      expect((child as THREE.InstancedMesh).isInstancedMesh).toBe(true);
      expect(child.userData.horizonCull).toBe(true);
    }
    strings.dispose();
  });
});

describe('the lighthouse’s beam', () => {
  it('is there only while the lamp burns', () => {
    const beam = new LighthouseBeam();
    const eye = new THREE.Vector3(0, 0, 30);
    beam.update(1 / 60, 0, 0.4, eye);
    expect(beam.group.visible).toBe(false);
    beam.update(1 / 60, 1, 0.4, eye);
    expect(beam.group.visible).toBe(true);
    beam.dispose();
  });

  it('goes round, and both its shafts pass whoever is watching', () => {
    const beam = new LighthouseBeam();
    const eye = new THREE.Vector3(20, 0, 20);
    let passes = 0;
    let last = 0;
    let peak = 0;
    for (let t = 0; t < 26; t += 0.1) {
      const facing = beam.update(0.1, 1, 0.4, eye);
      if (last < 0.9 && facing >= 0.9) passes++;
      peak = Math.max(peak, facing);
      last = facing;
    }
    expect(passes).toBe(2);
    expect(peak).toBeGreaterThan(0.99);
    beam.dispose();
  });
});

describe('a soft glow', () => {
  it('is drawn smooth, not as the squares of its texture', () => {
    expect(softDot().magFilter).toBe(THREE.LinearFilter);
  });
});
