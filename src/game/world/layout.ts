import * as THREE from 'three';
import { PLANET_RADIUS, SEA_LEVEL_RADIUS } from '@config/constants';
import { PlanetTerrain, type TerrainPad, type TerrainPath } from './PlanetTerrain';
import { scatterAround, surfacePoint } from './placement';
import { DISTRICTS, NPCS, type DistrictId } from '../../data/content';

/**
 * Where everything in the world goes — decided before the ground is built.
 *
 * Placement used to happen while the districts were being assembled, which
 * was after the terrain mesh existed, which meant the terrain could not know
 * where the buildings would be. So it did not level the ground for them, and a
 * farmhouse on a hillside stood with one wall buried and the other in the air.
 *
 * Deciding the layout first, as plain data, lets the terrain cut a pad under
 * every footprint *before* it is displaced, and lets every later pass — the
 * scatter of trees, the lanterns, the cats — see the same list of what is
 * already taken. It is also the one place to look when something is in the
 * wrong place, rather than five.
 *
 * Everything here is deterministic: the same seeds, in the same order, every
 * time. A layout that differs between two runs is a bug report nobody can
 * reproduce.
 */
export interface DistrictLayout {
  lamps: THREE.Vector3[];
  /** Landmark props — houses in the Landing, trees in the wood, and so on. */
  props: THREE.Vector3[];
  /** Village fittings, scattered wider than the landmarks. */
  village: THREE.Vector3[];
  cover: THREE.Vector3[];
}

/** A placed object with a facing. */
export interface Placed {
  position: THREE.Vector3;
  /** Rotation about the surface normal, so the object faces `yaw`. */
  yaw: number;
}

/**
 * The shrine precinct in Bramblewood.
 *
 * One place, laid out as a real approach is: a straight sandō from the
 * outermost gate to the hall, the gates in a line and all facing the same way,
 * lanterns in pairs between them, maples flanking the path and blossom behind
 * the hall. It replaces a scatter of gates at random headings, which read as
 * exactly that.
 */
export interface ShrinePrecinct {
  /** Outermost first, so the largest gate is the one you enter through. */
  gates: Array<Placed & { height: number }>;
  lanterns: THREE.Vector3[];
  hall: Placed;
  momiji: THREE.Vector3[];
  sakura: THREE.Vector3[];
  /** The sandō, as a surface segment for the terrain to paint. */
  path: { from: THREE.Vector3; to: THREE.Vector3 };
}

/**
 * The way up to the lighthouse (docs/38): a stone path from the side the
 * courier arrives from to the tower's door, past the keeper's cottage, with
 * the Spire's lamps along it and a pair of stone lanterns where it begins and
 * where it reaches the tower.
 */
export interface SpireApproach {
  /** Which way the tower's door faces, about the surface normal. */
  doorYaw: number;
  /** Its corners, from where it leaves the open ground to the tower's door. */
  path: THREE.Vector3[];
  /** From the path to the keeper's door. */
  branch: { from: THREE.Vector3; to: THREE.Vector3 };
  /** Stone lanterns, in pairs. */
  lanterns: THREE.Vector3[];
  /** Bea at home: at her door, looking down the path the way visitors come. */
  beaHome: Placed;
  /** Bea waiting for the last lumen: at the tower's door, facing down the path. */
  beaTower: Placed;
}

export interface WorldLayout {
  districts: Map<DistrictId, DistrictLayout>;
  shrine: ShrinePrecinct;
  lighthouse: THREE.Vector3;
  /** The lighthouse keeper's cottage, beside the path up to the tower, its door turned to it. */
  keeper: Placed;
  /** The way up to the lighthouse, and where Bea stands at either end of it (docs/38). */
  approach: SpireApproach;
  /**
   * Tidebreak's landmark: a torii standing in the shallows off its shore,
   * facing the land. Null only if the district has no water within reach.
   */
  seaTorii: Placed | null;
  /** Where the Coil's springs vent steam — the tops of its standpipes. */
  vents: THREE.Vector3[];
  /** Trees and rocks across the whole planet, outside the settlements. */
  wilderness: { trees: THREE.Vector3[][]; rocks: THREE.Vector3[]; cover: THREE.Vector3[] };
}

/** A unit direction, on the un-padded terrain. */
function onGround(direction: THREE.Vector3): THREE.Vector3 {
  const d = direction.clone().normalize();
  return d.multiplyScalar(PlanetTerrain.heightAt(d));
}

/** Tangent frame at a direction: `along` is what `yaw = 0` faces. */
function frameAt(direction: THREE.Vector3): { up: THREE.Vector3; along: THREE.Vector3; side: THREE.Vector3 } {
  const up = direction.clone().normalize();
  const along = new THREE.Vector3(0, 1, 0).projectOnPlane(up);
  if (along.lengthSq() < 1e-6) along.set(1, 0, 0).projectOnPlane(up);
  along.normalize();
  const side = up.clone().cross(along).normalize();
  return { up, along, side };
}

function districtCentre(id: DistrictId): THREE.Vector3 {
  const def = DISTRICTS.find((d) => d.id === id)!;
  return surfacePoint(def.centre, 0);
}

function planShrine(taken: THREE.Vector3[]): ShrinePrecinct {
  const centre = districtCentre('bramblewood');
  const { along, side } = frameAt(centre);

  // Metres along the path from the district centre. The hall sits near the
  // heart of the wood and the gates run outward, so you pass through the
  // largest one first and the hall is what you arrive at.
  const at = (distance: number, offset = 0): THREE.Vector3 =>
    onGround(centre.clone().addScaledVector(along, distance).addScaledVector(side, offset));

  const gates = [18, 13, 8].map((distance, i) => ({
    position: at(distance),
    // The gate model spans X and you walk through it along Z, and `yaw = 0`
    // points local Z along `along` — so no rotation at all lines the passage
    // up with the path.
    yaw: 0,
    height: 4.4 - i * 0.3,
  }));

  const lanterns: THREE.Vector3[] = [];
  for (const distance of [15.5, 10.5, 5.5]) {
    lanterns.push(at(distance, 2.3), at(distance, -2.3));
  }

  // The hall's front is its local +Z, and yaw 0 points that along the path
  // — towards the gates, which is where you arrive from.
  const hall = { position: at(1.5), yaw: 0 };

  const momiji = [7, 12, 17].flatMap((d) => [at(d, 4.8), at(d, -4.8)]);
  const sakura = [at(-3.5, 3.2), at(-3.5, -3.2), at(-1, 6), at(-1, -6)];

  taken.push(
    ...gates.map((g) => g.position),
    ...lanterns,
    hall.position,
    ...momiji,
    ...sakura,
    // The path itself, so nothing is scattered across it.
    ...[3.5, 6, 9.5, 11.5, 14.5, 16.5].map((d) => at(d)),
  );

  return { gates, lanterns, hall, momiji, sakura, path: { from: at(20), to: at(0) } };
}

/** A point `metres` along a polyline, and which way the line runs there. */
function alongPolyline(points: readonly THREE.Vector3[], metres: number): { at: THREE.Vector3; ahead: THREE.Vector3 } {
  let left = metres;
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!;
    const to = points[i + 1]!;
    const length = from.distanceTo(to);
    if (left <= length || i === points.length - 2) {
      const t = Math.min(1, left / Math.max(length, 1e-6));
      return { at: from.clone().lerp(to, t), ahead: to.clone().sub(from).normalize() };
    }
    left -= length;
  }
  return { at: points[0]!.clone(), ahead: new THREE.Vector3(1, 0, 0) };
}

function facing(from: THREE.Vector3, toward: THREE.Vector3): Placed {
  const here = frameAt(from);
  const direction = toward.clone().sub(from).projectOnPlane(here.up).normalize();
  return { position: from, yaw: Math.atan2(direction.dot(here.side), direction.dot(here.along)) };
}

/** How far `point` is from the segment `from`–`to`. */
function offSegment(point: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3): number {
  return new THREE.Line3(from, to).closestPointToPoint(point, true, new THREE.Vector3()).distanceTo(point);
}

function polylineLength(points: readonly THREE.Vector3[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += points[i]!.distanceTo(points[i - 1]!);
  return length;
}

/** Points along a polyline every `step` metres, both ends included. */
function samplePolyline(points: readonly THREE.Vector3[], step: number): THREE.Vector3[] {
  const length = polylineLength(points);
  const samples: THREE.Vector3[] = [];
  for (let d = 0; d < length; d += step) samples.push(alongPolyline(points, d).at);
  samples.push(points[points.length - 1]!.clone());
  return samples;
}

/** Something already standing, and how far out from its middle it reaches. */
interface Footprint {
  at: THREE.Vector3;
  reach: number;
}

/** The path's middle to the edge of any house, stall or lamp: half the path and a pace. */
const PATH_CLEAR = 1.8;
/** The cottage's middle to the edge of any of them: half the cottage and a lane. */
const COTTAGE_CLEAR = 4;
/** The cottage's middle from the path's: its front wall a pace off the stones. */
const COTTAGE_OFF = 4.6;
/** The cottage's middle to its door step. */
const COTTAGE_DEPTH = 2.9;

/**
 * Lay out the lighthouse's grounds (docs/37, docs/38): which way the tower's
 * door faces, the stone path from it toward the Landing, where the courier
 * arrives from, and the keeper's cottage beside that path, its door to the
 * stones.
 *
 * The Landing's houses reach to within ten metres of the tower, on the very
 * side the path has to leave by, so the three are chosen together. Every
 * door bearing is tried against every way in within a quarter turn of the
 * Landing's line, the path running out of the door, bending once and away; a
 * way counts if it stays out of the sea, passes every house, stall and lamp
 * with a pace to spare, and leaves room beside it for the cottage. Of those,
 * the one that comes most nearly from the Landing and bends least.
 *
 * The Spire's lamps stand along the path on alternate sides, and one by the
 * keeper's door.
 */
function planSpire(
  lighthouse: THREE.Vector3,
  lampCount: number,
  standing: readonly Footprint[],
): { keeper: Placed; approach: SpireApproach; lamps: THREE.Vector3[]; taken: THREE.Vector3[] } {
  const { up, along, side } = frameAt(lighthouse);
  const heading = (yaw: number): THREE.Vector3 =>
    along.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(side, Math.sin(yaw));
  const out = (yaw: number, metres: number): THREE.Vector3 =>
    onGround(lighthouse.clone().addScaledVector(heading(yaw), metres));
  const wrap = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
  const dry = (point: THREE.Vector3): boolean => PlanetTerrain.heightAt(point) > SEA_LEVEL_RADIUS + 0.5;

  const near = standing.filter((thing) => thing.at.distanceTo(lighthouse) < 50);
  /** From `point` to the edge of whatever stands nearest it. */
  const clearance = (point: THREE.Vector3): number => {
    let nearest = Infinity;
    for (const thing of near) nearest = Math.min(nearest, thing.at.distanceTo(point) - thing.reach);
    return nearest;
  };

  const toLanding = districtCentre('landing').sub(lighthouse).projectOnPlane(up);
  const landingYaw = Math.atan2(toLanding.dot(side), toLanding.dot(along));

  // Out of the door, a bend halfway round to the way in, and away.
  const route = (doorYaw: number, wayYaw: number): THREE.Vector3[] => {
    const bendYaw = doorYaw + wrap(wayYaw - doorYaw) / 2;
    return [out(wayYaw, 20), out(bendYaw, 11), out(doorYaw, 6.5), out(doorYaw, 3.4)];
  };

  // The cottage a little way down the path from the tower, on whichever side
  // has more room.
  interface Cottage {
    position: THREE.Vector3;
    /** The point on the path its door looks at. */
    gate: THREE.Vector3;
    metres: number;
    clear: number;
  }
  const cottageBeside = (path: THREE.Vector3[], samples: THREE.Vector3[]): Cottage | null => {
    const outward = [...path].reverse();
    let best: Cottage | null = null;
    for (const metres of [5, 7, 9, 11]) {
      const { at, ahead } = alongPolyline(outward, metres);
      const aside = at.clone().normalize().cross(ahead).normalize();
      for (const sign of [1, -1]) {
        const position = onGround(at.clone().addScaledVector(aside, sign * COTTAGE_OFF));
        if (!dry(position) || position.distanceTo(lighthouse) < 8) continue;
        // Not on the inside of the bend, where another stretch of the path runs.
        if (samples.some((point) => point.distanceTo(position) < COTTAGE_OFF - 0.2)) continue;
        const clear = clearance(position);
        if (!best || clear > best.clear) best = { position, gate: at, metres, clear };
      }
    }
    return best;
  };

  let chosen: { doorYaw: number; path: THREE.Vector3[]; cottage: Cottage; good: boolean; cost: number; score: number } | null =
    null;
  for (let i = 0; i < 24; i++) {
    const doorYaw = (i / 24) * Math.PI * 2;
    for (let turn = -9; turn <= 9; turn++) {
      const wayYaw = landingYaw + turn * 0.17;
      const bend = Math.abs(wrap(wayYaw - doorYaw));
      // A way in that doubles back round the tower is not a way in.
      if (bend > 1.9) continue;
      const cost = Math.abs(turn * 0.17) + 0.5 * bend;
      if (chosen?.good && cost >= chosen.cost) continue;
      const path = route(doorYaw, wayYaw);
      const samples = samplePolyline(path, 1);
      let clear = Infinity;
      for (const point of samples) clear = Math.min(clear, clearance(point));
      // No better than the way in hand: not worth looking for the sea or the cottage.
      if (chosen && clear < PATH_CLEAR && (chosen.good || clear / PATH_CLEAR <= chosen.score)) continue;
      if (!samples.every(dry)) continue;
      const cottage = cottageBeside(path, samples);
      if (!cottage) continue;
      const good = clear >= PATH_CLEAR && cottage.clear >= COTTAGE_CLEAR;
      const score = Math.min(clear / PATH_CLEAR, cottage.clear / COTTAGE_CLEAR);
      if (!chosen || (good ? !chosen.good || cost < chosen.cost : !chosen.good && score > chosen.score)) {
        chosen = { doorYaw, path, cottage, good, cost, score };
      }
    }
  }
  if (!chosen) {
    // Nowhere dry: keep the old straight way out of a door facing `along`.
    const path = route(0, landingYaw);
    const position = out(Math.PI / 2, 8.5);
    chosen = { doorYaw: 0, path, cottage: { position, gate: path[2]!, metres: 3, clear: 0 }, good: false, cost: 0, score: 0 };
  }
  const { doorYaw, path, cottage } = chosen;
  const outward = [...path].reverse();
  const length = polylineLength(path);

  // The cottage faces the stones; its door step is half its depth out.
  const keeper = facing(cottage.position, cottage.gate);
  const keeperUp = cottage.position.clone().normalize();
  const toPath = cottage.gate.clone().sub(cottage.position).projectOnPlane(keeperUp).normalize();
  const keeperStep = onGround(cottage.position.clone().addScaledVector(toPath, COTTAGE_DEPTH));
  const branch = { from: cottage.gate.clone(), to: keeperStep };

  // Stone lanterns: a pair where the path leaves the open ground, and a pair
  // either side of the tower's door.
  const lanterns: THREE.Vector3[] = [];
  const pair = (at: THREE.Vector3, ahead: THREE.Vector3, apart: number): void => {
    const aside = at.clone().normalize().cross(ahead).normalize();
    lanterns.push(onGround(at.clone().addScaledVector(aside, apart)), onGround(at.clone().addScaledVector(aside, -apart)));
  };
  pair(path[0]!, path[1]!.clone().sub(path[0]!).normalize(), 1.7);
  pair(out(doorYaw, 4.5), heading(doorYaw), 1.9);

  // A lamp by the keeper's door, and the rest from the tower outward, evenly,
  // on alternate sides; one that would stand in the keeper's branch or crowd
  // the lamp at her door goes to the other side.
  const besideStep = keeperUp.clone().cross(toPath).normalize();
  const doorLamp = onGround(keeperStep.clone().addScaledVector(besideStep, 1.6).addScaledVector(toPath, -0.3));
  const fits = (lamp: THREE.Vector3): boolean =>
    offSegment(lamp, branch.from, branch.to) >= 1.3 && lamp.distanceTo(doorLamp) >= 2.2;
  const lamps: THREE.Vector3[] = [];
  const count = Math.max(1, lampCount - 1);
  const first = 3.5;
  const last = Math.max(first, length - 3);
  for (let i = 0; i < count; i++) {
    const metres = count === 1 ? first : first + ((last - first) * i) / (count - 1);
    const { at, ahead } = alongPolyline(outward, metres);
    const aside = at.clone().normalize().cross(ahead).normalize();
    const side = i % 2 === 0 ? 1.4 : -1.4;
    let lamp = at.clone().addScaledVector(aside, side);
    if (!fits(lamp)) lamp = at.clone().addScaledVector(aside, -side);
    lamps.push(onGround(lamp));
  }
  lamps.push(doorLamp);

  // Bea at her door, looking down the path toward whoever is coming; at the
  // tower, in front of its door, looking the same way.
  const beaHome = facing(
    onGround(keeperStep.clone().addScaledVector(toPath, 0.7)),
    alongPolyline(outward, cottage.metres + 6).at,
  );
  const beaTower = facing(out(doorYaw, 4.6), out(doorYaw, 9));

  // Nothing scattered across the path, the lamps, the lanterns, the cottage
  // or where Bea stands.
  const taken: THREE.Vector3[] = [...lamps, ...lanterns, beaHome.position, beaTower.position, keeperStep];
  for (const corner of [along, side, along.clone().negate(), side.clone().negate()]) {
    taken.push(onGround(cottage.position.clone().addScaledVector(corner, 2.2)));
  }
  taken.push(...samplePolyline(path, 1.5));
  for (let t = 0; t <= 1; t += 0.25) taken.push(branch.from.clone().lerp(branch.to, t));

  return {
    keeper,
    approach: { doorYaw, path, branch, lanterns, beaHome, beaTower },
    lamps,
    taken,
  };
}

/**
 * The nearest stretch of open water to a point, for something that stands
 * *in* the sea rather than beside it.
 *
 * A spiral outward from the centre, taking the first direction where the
 * ground is comfortably under the waterline — deep enough that the swell does
 * not expose the seabed around it — and returning the point at the surface.
 */
function planSeaTorii(centre: THREE.Vector3): Placed | null {
  const { up, along, side } = frameAt(centre);
  // Deep enough to be *in* the water, not at its edge: the lagoon's shelf is
  // 0.62 under, so this lands a few metres past the waterline.
  const DEPTH = 0.58;
  let best: { direction: THREE.Vector3; distance: number } | null = null;

  for (let ring = 4; ring <= 40 && !best; ring += 2) {
    const steps = Math.max(8, Math.round(ring * 1.5));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const direction = centre
        .clone()
        .addScaledVector(along, Math.cos(a) * ring)
        .addScaledVector(side, Math.sin(a) * ring)
        .normalize();
      if (PlanetTerrain.heightAt(direction) < SEA_LEVEL_RADIUS - DEPTH) {
        best = { direction, distance: ring };
        break;
      }
    }
  }
  if (!best) return null;

  // Face the shore: the passage (local Z) points back at the district centre,
  // so from the beach you look out through the gate to the sea.
  const position = best.direction.clone().multiplyScalar(SEA_LEVEL_RADIUS + 0.08);
  const toCentre = centre.clone().sub(position).projectOnPlane(up).normalize();
  const yaw = Math.atan2(toCentre.dot(side), toCentre.dot(along));
  return { position, yaw };
}

/**
 * Trees and rocks everywhere the settlements are not.
 *
 * Half the planet was bare — the districts scatter within their own radius,
 * and the ground between them had nothing on it at all. A Fibonacci lattice
 * gives an even spread over the whole sphere; the rejection keeps it out of
 * the water, off the steepest faces, and clear of anything already placed.
 */
function planWilderness(taken: THREE.Vector3[]): WorldLayout['wilderness'] {
  const trees: THREE.Vector3[][] = [[], [], []];
  const rocks: THREE.Vector3[] = [];
  const cover: THREE.Vector3[] = [];

  // Deterministic, and independent of the district seeds.
  let state = 0x9e3779b9;
  const rng = (): number => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  const golden = Math.PI * (3 - Math.sqrt(5));
  const clearOf = (point: THREE.Vector3, metres: number): boolean =>
    !taken.some((other) => other.distanceToSquared(point) < metres * metres);

  const place = (count: number, jitter: number, minAltitude: number, into: (p: THREE.Vector3) => void, spacing: number) => {
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const direction = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r);
      // Break the lattice, or the trees stand in visible spirals.
      direction.x += (rng() - 0.5) * jitter;
      direction.y += (rng() - 0.5) * jitter;
      direction.z += (rng() - 0.5) * jitter;
      direction.normalize();

      const height = PlanetTerrain.heightAt(direction);
      if (height < minAltitude) continue;
      const point = direction.multiplyScalar(height);
      if (!clearOf(point, spacing)) continue;
      into(point);
      taken.push(point);
    }
  };

  const seaLevel = PLANET_RADIUS - 1.5;
  // Trees: three species round-robin, so no stand is one shape.
  let species = 0;
  place(640, 0.09, seaLevel + 0.7, (p) => trees[species++ % 3]!.push(p), 4.2);
  place(220, 0.11, seaLevel + 0.3, (p) => rocks.push(p), 2.5);
  // Ground cover does not need clearance from anything.
  const coverCount = 2600;
  for (let i = 0; i < coverCount; i++) {
    const y = 1 - (i / (coverCount - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i + rng() * 0.4;
    const direction = new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r).normalize();
    const height = PlanetTerrain.heightAt(direction);
    if (height < seaLevel + 0.5) continue;
    cover.push(direction.multiplyScalar(height));
  }

  return { trees, rocks, cover };
}

/**
 * Lay the whole world out, and level the ground under it.
 *
 * Registers the pads and paths with {@link PlanetTerrain} as a side effect —
 * the caller must rebuild the terrain mesh afterwards — and re-projects every
 * placed point onto the levelled ground, so that a lamp beside a house sits on
 * the same pad as the house.
 */
export function planWorld(): WorldLayout {
  // Everything below measures the *un*-levelled ground; stale pads from a
  // previous run would make the pads stack.
  PlanetTerrain.setPads([]);
  PlanetTerrain.setPaths([]);

  // Tidebreak's sea, first of all — because it has to exist before anything
  // is scattered, or the scatter puts a stall on what is about to be seabed.
  //
  // The noise makes a planet that is nine parts land, and the district whose
  // whole story is a pier over the water had no water within a hundred
  // metres. A pad cut below the waterline is a lagoon: the same mechanism
  // that levels the ground under a house, run the other way, and because it
  // lives in `heightAt` the beach, the collision and the water's edge all
  // agree about where it is. Placed on the far side of the centre from Sol,
  // who has to stay on dry land.
  const tidebreak = districtCentre('tidebreak');
  const sol = surfacePoint(NPCS.find((n) => n.id === 'sol')!.at, 0);
  const awayFromSol = tidebreak
    .clone()
    .sub(sol)
    .projectOnPlane(tidebreak.clone().normalize())
    .normalize();
  // Knee-deep, on purpose. Nothing stops the player walking into the sea,
  // and at a metre and a half the camera went under with her; at this depth
  // she wades, the gate still stands in water, and the bed is a sandy shelf.
  const lagoon: TerrainPad = {
    direction: tidebreak.clone().addScaledVector(awayFromSol, 30).normalize(),
    height: SEA_LEVEL_RADIUS - 0.62,
    flat: 14,
    blend: 26,
    merge: false,
  };
  PlanetTerrain.setPads([lagoon]);

  const pads: TerrainPad[] = [lagoon];
  const paths: TerrainPath[] = [];
  const districts = new Map<DistrictId, DistrictLayout>();
  const everything: THREE.Vector3[] = [];
  // The same, with how far each reaches: what the Spire's path threads between.
  const standing: Footprint[] = [];

  // The shrine first: it is authored, and the wood's trees have to keep out of
  // its way rather than the other way round.
  const shrineTaken: THREE.Vector3[] = [];
  const shrine = planShrine(shrineTaken);
  for (const gate of shrine.gates) pads.push(PlanetTerrain.padAt(gate.position, 2.6, 5.5));
  pads.push(PlanetTerrain.padAt(shrine.hall.position, 2.8, 6));
  paths.push({ from: shrine.path.from, to: shrine.path.to, width: 1.3 });

  const lighthouse = districtCentre('spire');
  let keeper: Placed = { position: lighthouse.clone(), yaw: 0 };
  let approach: SpireApproach | null = null;
  let approachLamps: THREE.Vector3[] = [];

  for (const def of DISTRICTS) {
    const centre = districtCentre(def.id);
    const taken: THREE.Vector3[] = def.id === 'bramblewood' ? [...shrineTaken] : [];
    // Kept clear of, but not this district's own.
    let avoid: THREE.Vector3[] = [];
    if (def.id === 'spire') {
      // The Spire is laid out last, round what the others put near it: the
      // path and the keeper's cottage threaded between the Landing's houses
      // (docs/38), and its rocks kept off every house, lamp and stall already
      // standing (docs/37).
      const planned = planSpire(lighthouse, def.lampCount + 1, standing);
      keeper = planned.keeper;
      pads.push(PlanetTerrain.padAt(keeper.position, 2.6, 5.5));
      approach = planned.approach;
      approachLamps = planned.lamps;
      taken.push(lighthouse, keeper.position, ...planned.taken);
      avoid = everything.slice();
      for (let i = 0; i < approach.path.length - 1; i++) {
        paths.push({ from: approach.path[i]!, to: approach.path[i + 1]!, width: 0.85 });
      }
      paths.push({ from: approach.branch.from, to: approach.branch.to, width: 0.65 });
    }

    // The Spire's lamps line its path (planSpire); everyone else's are scattered.
    const lamps =
      def.id === 'spire'
        ? approachLamps
        : scatterAround(centre, def.lampCount, def.radius * 0.55, def.id.length * 977, undefined, 3, [...taken, ...avoid]);
    taken.push(...lamps);

    // 4 m apart: a cottage is about 4 m across, so this states "do not
    // overlap" as a distance rather than as a hope.
    const props = scatterAround(
      centre,
      def.id === 'spire' ? 18 : 30,
      def.radius * 0.85,
      def.id.length * 613 + 7,
      undefined,
      4,
      [...taken, ...avoid],
    );
    taken.push(...props);

    const village = scatterAround(
      centre,
      def.id === 'spire' ? 8 : 14,
      def.radius * 1.15,
      def.id.length * 877 + 31,
      undefined,
      4.5,
      [...taken, ...avoid],
    );
    taken.push(...village);

    const cover = scatterAround(centre, 1000, def.radius * 0.8, def.id.length * 1231 + 3);

    districts.set(def.id, { lamps, props, village, cover });
    everything.push(...taken);
    // A Landing house is up to seven metres across at the eaves; a tree, a
    // pipe or a hut about five; a stall or a bench three; a lamp a post.
    standing.push(
      ...lamps.map((at) => ({ at, reach: 0.4 })),
      ...props.map((at) => ({ at, reach: def.id === 'landing' ? 3.5 : 2.5 })),
      ...village.map((at) => ({ at, reach: 1.5 })),
    );
    if (def.id === 'bramblewood') standing.push(...shrineTaken.map((at) => ({ at, reach: 2.5 })));

    // Level ground under anything with a footprint. The Landing's houses are
    // up to seven metres across; a stall is two.
    // The flat covers the walls, not the eaves: the largest house is seven
    // metres across at the roof and about five at the ground.
    if (def.id === 'landing') for (const p of props) pads.push(PlanetTerrain.padAt(p, 3.4, 7.5));
    for (const [i, p] of village.entries()) {
      if (i % 3 === 0) pads.push(PlanetTerrain.padAt(p, 1.5, 4));
    }
  }

  pads.push(PlanetTerrain.padAt(lighthouse, 3.5, 9));
  everything.push(lighthouse, keeper.position);

  const seaTorii = planSeaTorii(districtCentre('tidebreak'));
  if (seaTorii) everything.push(seaTorii.position);

  // Steam rises from the standpipe mouths, about three metres up. Every
  // other one — a district where every pipe vents is a fog bank.
  const vents = (districts.get('coil')?.props ?? [])
    .filter((_, i) => i % 2 === 0)
    .map((p) => p.clone().addScaledVector(p.clone().normalize(), 3.1));

  const wilderness = planWilderness(everything);

  PlanetTerrain.setPads(pads);
  PlanetTerrain.setPaths(paths);

  // Now that the ground has moved, put everything back on it.
  const settle = (p: THREE.Vector3): void => {
    const height = PlanetTerrain.heightAt(p);
    p.normalize().multiplyScalar(height);
  };
  for (const layout of districts.values()) {
    for (const list of [layout.lamps, layout.props, layout.village, layout.cover]) list.forEach(settle);
  }
  for (const gate of shrine.gates) settle(gate.position);
  shrine.lanterns.forEach(settle);
  settle(shrine.hall.position);
  shrine.momiji.forEach(settle);
  shrine.sakura.forEach(settle);
  settle(lighthouse);
  settle(keeper.position);
  if (!approach) throw new Error('[layout] the Spire has no approach');
  approach.path.forEach(settle);
  settle(approach.branch.from);
  settle(approach.branch.to);
  approach.lanterns.forEach(settle);
  settle(approach.beaHome.position);
  settle(approach.beaTower.position);
  wilderness.trees.forEach((list) => list.forEach(settle));
  wilderness.rocks.forEach(settle);
  wilderness.cover.forEach(settle);

  return { districts, shrine, lighthouse, keeper, approach, seaTorii, vents, wilderness };
}
