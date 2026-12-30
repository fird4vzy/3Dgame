import * as THREE from 'three';
import { SEA_LEVEL_RADIUS } from '@config/constants';
import { PlanetTerrain } from './PlanetTerrain';
import { surfacePoint } from './placement';
import { landPoint } from './Activities';
import { opening } from './opening';
import type { WorldLayout } from './layout';
import { NPCS, npcById, type DistrictId } from '../../data/content';
import { COURSES, SOUVENIRS, STAMPS } from '../../data/activities';

/**
 * Where the festival's strings of paper lanterns hang (docs/43).
 *
 * The story is a lantern festival whose every lantern is dark, and there was
 * not a festival lantern on the planet: street lamps, stone lanterns, windows,
 * and nothing anyone had put up for the day. These are what the residents put
 * up: a mast by whoever is waiting for the parcel, strings running down from
 * it to bamboo poles in a ring, so the light a delivery brings runs out over
 * her head. The shrine has them across its approach, the way up to the
 * lighthouse along its path, and the tower wears them from its gallery down.
 *
 * Decided as data, like the rest of the layout, from the finished layout: it
 * only fills space nothing else has taken. Deterministic, and drawn by
 * {@link Garlands}.
 */
export interface GarlandPole {
  district: DistrictId;
  /** Where it stands on the ground. */
  position: THREE.Vector3;
  height: number;
}

export interface GarlandCord {
  district: DistrictId;
  /** The cord, from end to end: straight between the lanterns it carries. */
  points: THREE.Vector3[];
  /** Where on it each lantern hangs. */
  lanterns: THREE.Vector3[];
}

export interface GarlandPlan {
  poles: GarlandPole[];
  cords: GarlandCord[];
  /**
   * Where the strings light the ground from: under each mast, and over the
   * middle of the shrine's approach. The lanterns themselves light nothing;
   * there are hundreds, and a dozen lamps already share five lights.
   */
  pools: Array<{ district: DistrictId; position: THREE.Vector3 }>;
}

/** Metres between two lanterns on a cord. */
export const LANTERN_SPACING = 0.82;
/** From the cord to the bottom of a lantern hung on it. */
export const LANTERN_DROP = 0.42;
/** The lowest a lantern may hang over ground she can walk on: over her head, and the camera's. */
export const HEAD_ROOM = 2.5;

/** Something standing: how far out it reaches, and how high. */
interface Standing {
  at: THREE.Vector3;
  reach: number;
  height: number;
  /** Straight up from it, and how nearly a point can be over it before it is in the way (`hang`). */
  up: THREE.Vector3;
  over: number;
}

/** Clear air between a lantern and anything beside it. */
const BESIDE = 0.2;

function stand(at: THREE.Vector3, reach: number, height: number): Standing {
  return { at, reach, height, up: at.clone().normalize(), over: Math.cos((reach + BESIDE) / at.length()) };
}

const _d = new THREE.Vector3();

/** A point on the ground under `p`. */
function grounded(p: THREE.Vector3): THREE.Vector3 {
  const d = p.clone().normalize();
  return d.multiplyScalar(PlanetTerrain.heightAt(d));
}

function raised(p: THREE.Vector3, metres: number): THREE.Vector3 {
  return p.clone().addScaledVector(_d.copy(p).normalize(), metres);
}

function heightOver(p: THREE.Vector3): number {
  return p.length() - PlanetTerrain.heightAt(_d.copy(p).normalize());
}

/** How far apart two points are along the ground, whatever their heights. */
function apart(a: THREE.Vector3, b: THREE.Vector3): number {
  return a.angleTo(b) * Math.min(a.length(), b.length());
}

/** The ground's frame at a point, turned so bearing 0 is `along`. */
function bearings(at: THREE.Vector3): (angle: number, metres: number) => THREE.Vector3 {
  const up = at.clone().normalize();
  const along = new THREE.Vector3(0, 1, 0).projectOnPlane(up);
  if (along.lengthSq() < 1e-6) along.set(1, 0, 0).projectOnPlane(up);
  along.normalize();
  const side = up.clone().cross(along).normalize();
  return (angle, metres) =>
    grounded(
      at
        .clone()
        .addScaledVector(along, Math.cos(angle) * metres)
        .addScaledVector(side, Math.sin(angle) * metres),
    );
}

/** Everything on the planet a pole or a cord has to keep out of. */
function everythingStanding(layout: WorldLayout): Standing[] {
  const all: Standing[] = [];
  const put = (points: readonly THREE.Vector3[], reach: number, height: number): void => {
    for (const at of points) all.push(stand(at, reach, height));
  };
  for (const [id, district] of layout.districts) {
    put(district.lamps, 0.4, 3);
    // Stone lanterns and stalls, one spot in three a stall.
    put(district.village.filter((_, i) => i % 3 !== 0), 0.6, 1.8);
    put(district.village.filter((_, i) => i % 3 === 0), 1.5, 2.6);
    if (id === 'landing') put(district.props, 2.9, 4.8);
    else if (id === 'bramblewood') {
      // Blossom, bamboo, maple, in turn; the blossom spreads widest.
      put(district.props.filter((_, i) => i % 3 === 0), 3.3, 7);
      put(district.props.filter((_, i) => i % 3 === 1), 1.4, 5);
      put(district.props.filter((_, i) => i % 3 === 2), 2.5, 6);
    } else if (id === 'coil') put(district.props, 0.8, 3.8);
    else if (id === 'tidebreak') put(district.props, 1.5, 1.6);
    else put(district.props, 1.8, 5);
  }
  put(layout.wilderness.trees.flat(), 3, 7);
  put(layout.wilderness.rocks, 0.9, 1.2);
  put(layout.shrine.gates.map((gate) => gate.position), 2.6, 4.6);
  put([layout.shrine.hall.position], 2.8, 4.6);
  put(layout.shrine.lanterns, 0.5, 1.8);
  put(layout.shrine.momiji, 2.3, 6);
  put(layout.shrine.sakura, 3, 7);
  put([layout.keeper.position], 2.8, 4.2);
  put(layout.approach.lanterns, 0.5, 1.8);
  // People, and the things she stops at.
  put(NPCS.filter((npc) => npc.id !== 'bea').map((npc) => surfacePoint(npc.at, 0)), 0.9, 1.8);
  put([layout.approach.beaHome.position, layout.approach.beaTower.position], 0.9, 1.8);
  put(STAMPS.map((stamp) => landPoint(stamp.at)), 0.9, 2.2);
  put(SOUVENIRS.map((souvenir) => landPoint(souvenir.at)), 0.7, 1);
  put(COURSES.flatMap((course) => [course.start, ...course.gates].map((at) => landPoint(at))), 0.9, 1.5);
  return all;
}

/** Metres of open ground between a point and the nearest thing standing. */
function openGround(point: THREE.Vector3, standing: readonly Standing[]): number {
  const up = _d.copy(point).normalize();
  let nearest = Infinity;
  // Between two directions, as good as along the ground at these distances.
  for (const thing of standing) {
    nearest = Math.min(nearest, up.distanceTo(thing.up) * point.length() - thing.reach);
  }
  return nearest;
}

/** Off the stones of any path. */
function offPaths(point: THREE.Vector3, layout: WorldLayout, metres: number): boolean {
  const { approach, shrine } = layout;
  const segments: Array<readonly [THREE.Vector3, THREE.Vector3, number]> = [
    [approach.branch.from, approach.branch.to, 0.65],
    [shrine.path.from, shrine.path.to, 1.3],
  ];
  for (let i = 0; i < approach.path.length - 1; i++) segments.push([approach.path[i]!, approach.path[i + 1]!, 0.85]);
  const nearest = new THREE.Vector3();
  return segments.every(
    ([from, to, half]) =>
      new THREE.Line3(from, to).closestPointToPoint(point, true, nearest).distanceTo(point) >= half + metres,
  );
}

const dry = (point: THREE.Vector3): boolean =>
  PlanetTerrain.heightAt(_d.copy(point).normalize()) > SEA_LEVEL_RADIUS + 0.35;

/**
 * A cord between two points in the air, sagging as a cord with weights on it
 * does, or null if it cannot hang there: a lantern would be under
 * {@link HEAD_ROOM}, or in something. `bare` metres at each end carry none.
 */
function hang(
  district: DistrictId,
  from: THREE.Vector3,
  to: THREE.Vector3,
  standing: readonly Standing[],
  bare: readonly [number, number] = [0.55, 0.55],
): GarlandCord | null {
  const span = from.distanceTo(to);
  const carrying = span - bare[0] - bare[1];
  if (carrying < LANTERN_SPACING) return null;
  const count = Math.floor(carrying / LANTERN_SPACING) + 1;
  const step = carrying / (count - 1 || 1);

  // As much sag as there is room for, from a slack cord to a taut one.
  for (const slack of [0.07, 0.05, 0.03]) {
    const at = (metres: number): THREE.Vector3 => {
      const t = metres / span;
      const p = from.clone().lerp(to, t);
      return p.addScaledVector(p.clone().normalize(), -slack * span * 4 * t * (1 - t));
    };
    const lanterns = Array.from({ length: count }, (_, i) => at(bare[0] + step * i));
    const clear = lanterns.every((lantern) => {
      const bottom = heightOver(lantern) - LANTERN_DROP;
      if (bottom < HEAD_ROOM) return false;
      const up = _d.copy(lantern).normalize();
      return standing.every((thing) => bottom > thing.height || up.dot(thing.up) < thing.over);
    });
    if (clear) return { district, points: [from.clone(), ...lanterns.map((p) => p.clone()), to.clone()], lanterns };
  }
  return null;
}

interface Tent {
  mast: THREE.Vector3;
  poles: THREE.Vector3[];
  cords: GarlandCord[];
}

/** Sectors round a mast, one string to each. */
const STRINGS = 6;

/**
 * Strings from the top of something tall down to poles in a ring round it:
 * for each sector the pole that leaves most open ground round it, if its
 * string can hang.
 */
function ringRound(
  district: DistrictId,
  middle: THREE.Vector3,
  topAt: (toward: THREE.Vector3) => THREE.Vector3,
  poleHeight: number,
  radii: readonly number[],
  standing: readonly Standing[],
  layout: WorldLayout,
  turn = 0,
  allowed: (pole: THREE.Vector3) => boolean = () => true,
): { poles: THREE.Vector3[]; cords: GarlandCord[] } {
  const out = bearings(middle);
  const poles: THREE.Vector3[] = [];
  const cords: GarlandCord[] = [];
  for (let sector = 0; sector < STRINGS; sector++) {
    let best: { pole: THREE.Vector3; cord: GarlandCord; score: number } | null = null;
    for (const swing of [0, 0.16, -0.16, 0.32, -0.32]) {
      for (const radius of radii) {
        const pole = out(turn + (sector / STRINGS) * Math.PI * 2 + swing, radius);
        if (!dry(pole) || !offPaths(pole, layout, 0.5) || !allowed(pole)) continue;
        const open = openGround(pole, standing);
        if (open < 0.35) continue;
        if (poles.some((other) => other.distanceTo(pole) < 3)) continue;
        const score = Math.min(open, 1.2) - Math.abs(swing) * 1.5;
        if (best && score <= best.score) continue;
        const cord = hang(district, topAt(pole), raised(pole, poleHeight - 0.06), standing);
        if (cord) best = { pole, cord, score };
      }
    }
    if (!best) continue;
    poles.push(best.pole);
    cords.push(best.cord);
  }
  return { poles, cords };
}

/** The mast's height, and the ring's. */
const MAST = 5.4;
const POLE = 3.5;

/**
 * A mast within a few steps of where people meet, and a ring of poles round
 * it: wherever nearby gives the most strings room to hang.
 */
function tent(
  district: DistrictId,
  focus: THREE.Vector3,
  standing: readonly Standing[],
  layout: WorldLayout,
  allowed: (place: THREE.Vector3) => boolean = () => true,
): Tent | null {
  const out = bearings(focus);
  // Everything a string from here could reach, and none of the other thousand.
  const near = standing.filter((thing) => apart(thing.at, focus) < 20);
  let best: (Tent & { score: number }) | null = null;
  for (const metres of [2.6, 3.4, 4.2, 5]) {
    // Every string hung, and nowhere further off can do better than that.
    if (best && best.score >= STRINGS - metres * 0.12) break;
    for (let i = 0; i < 12; i++) {
      if (best && best.score >= STRINGS - metres * 0.12) break;
      const mast = out((i / 12) * Math.PI * 2, metres);
      if (!dry(mast) || !offPaths(mast, layout, 0.6) || openGround(mast, near) < 0.7) continue;
      if (!allowed(mast)) continue;
      const top = raised(mast, MAST - 0.12);
      const ring = ringRound(district, mast, () => top, POLE, [6.2, 7, 5.4], near, layout, i * 0.2, allowed);
      const score = ring.cords.length - metres * 0.12;
      if (!best || score > best.score) best = { mast, ...ring, score };
    }
  }
  return best && best.cords.length >= 3 ? best : null;
}

/** A view the strings are hung for. */
interface Picture {
  /** Whether something on the ground here stays out of the middle of it. */
  clear(place: THREE.Vector3): boolean;
  /** The ground `metres` from the lens, `turned` radians to the left of the view's middle. */
  at(turned: number, metres: number): THREE.Vector3;
  /** Radians to the left of the view's middle, and above the level; null behind it. */
  seen(point: THREE.Vector3): { turned: number; above: number } | null;
}

/** The edges of the frame, radians either side of its middle, on a wide screen. */
const FRAME = 0.7;

/**
 * The first picture of the game. The camera opens on the postmaster, his
 * office and the mountain to the right of them, and a pole planted anywhere
 * in there stands in front of one of the three.
 */
function firstPicture(): Picture {
  const { position, view } = opening();
  const up = position.clone().normalize();
  const ground = position.clone().addScaledVector(view, -5);
  const eye = ground.clone().addScaledVector(up, 2.2);
  const left = up.clone().cross(view).normalize();
  const seen: Picture['seen'] = (point) => {
    const toward = point.clone().sub(eye);
    const ahead = toward.dot(view);
    if (ahead <= 0) return null;
    const height = toward.dot(up);
    return { turned: Math.atan2(toward.dot(left), ahead), above: Math.atan2(height, toward.projectOnPlane(up).length()) };
  };
  return {
    seen,
    clear: (place) => {
      const at = seen(place);
      return !at || Math.abs(at.turned) > FRAME * 0.92;
    },
    at: (turned, metres) =>
      grounded(
        ground
          .clone()
          .addScaledVector(view, Math.cos(turned) * metres)
          .addScaledVector(left, Math.sin(turned) * metres),
      ),
  };
}

/** The poles either side of the first picture: taller, so their string clears the mountain's head. */
const TALL_POLE = 4.6;

/**
 * One string across the top of the first picture, from a pole just out of
 * frame on the left to one just out of frame on the right: the festival, and
 * the mountain under it, before anyone has said a word.
 */
function overTheFirstPicture(
  picture: Picture,
  standing: readonly Standing[],
  layout: WorldLayout,
): { poles: Array<{ position: THREE.Vector3; height: number }>; cord: GarlandCord } | null {
  const near = standing.filter((thing) => apart(thing.at, picture.at(0, 6)) < 20);
  // There is a pond where the right of the frame is, so a pole may stand in
  // its shallows, as tall over the water as the other is over the grass.
  const depth = (pole: THREE.Vector3): number => Math.max(0, SEA_LEVEL_RADIUS - pole.length());
  const ends = (sign: 1 | -1): THREE.Vector3[] =>
    [0.98, 1.08, 1.2, 1.32]
      .flatMap((edge) => [6, 7, 8, 9, 10].map((metres) => picture.at(sign * FRAME * edge, metres)))
      .filter((pole) => depth(pole) < 0.9 && offPaths(pole, layout, 0.5) && openGround(pole, near) >= 0.35);
  const rights = ends(-1);
  let best: { poles: Array<{ position: THREE.Vector3; height: number }>; cord: GarlandCord; score: number } | null = null;
  for (const a of ends(1)) {
    for (const b of rights) {
      const poles = [a, b].map((position) => ({ position, height: TALL_POLE + depth(position) }));
      const [from, to] = poles.map(({ position, height }) => raised(position, height - 0.06));
      const cord = hang('landing', from!, to!, near);
      if (!cord) continue;
      // Near the top of the frame, clear of the summit, and all the way over.
      let score = -cord.points[0]!.distanceTo(cord.points[cord.points.length - 1]!) * 0.05;
      for (const lantern of cord.lanterns) {
        const at = picture.seen(lantern);
        if (at && Math.abs(at.turned) < FRAME) score += at.above > 0.25 && at.above < 0.36 ? 1 : -0.5;
      }
      if (!best || score > best.score) best = { poles, cord, score };
    }
  }
  return best;
}

/** Hang the whole planet's lanterns. */
export function planGarlands(layout: WorldLayout): GarlandPlan {
  const standing = everythingStanding(layout);
  const poles: GarlandPole[] = [];
  const cords: GarlandCord[] = [];
  const pools: GarlandPlan['pools'] = [];
  /** A pole goes up, and is in the way of the next. */
  const raise = (district: DistrictId, position: THREE.Vector3, height: number): void => {
    poles.push({ district, position, height });
    standing.push(stand(position, 0.15, 0));
  };
  const pitch = (district: DistrictId, focus: THREE.Vector3, allowed?: (place: THREE.Vector3) => boolean): void => {
    const found = tent(district, focus, standing, layout, allowed);
    if (!found) return;
    raise(district, found.mast, MAST);
    for (const pole of found.poles) raise(district, pole, POLE);
    cords.push(...found.cords);
    pools.push({ district, position: raised(found.mast, 4.6) });
  };

  // The plaza's between the postmaster and Mara, where the first is carried;
  // everyone else's beside them.
  const at = (id: string): THREE.Vector3 => surfacePoint(npcById(id)!.at, 0);
  const picture = firstPicture();
  const over = overTheFirstPicture(picture, standing, layout);
  if (over) {
    for (const { position, height } of over.poles) raise('landing', position, height);
    cords.push(over.cord);
  }
  pitch('landing', grounded(at('odd').lerp(at('mara'), 0.5)), picture.clear);
  pitch('bramblewood', at('wren'));
  pitch('coil', at('finn'));
  pitch('tidebreak', at('sol'));

  // Across the shrine's approach, between the gates, beside its stone lanterns.
  const { shrine, approach, lighthouse } = layout;
  for (let i = 0; i + 1 < shrine.lanterns.length; i += 2) {
    const middle = shrine.lanterns[i]!.clone().lerp(shrine.lanterns[i + 1]!, 0.5);
    const ends = [shrine.lanterns[i]!, shrine.lanterns[i + 1]!].map((stone) => {
      const away = stone.clone().sub(middle);
      return grounded(stone.clone().addScaledVector(away.normalize(), 0.75));
    });
    // The maples lean over the path here: their leaves are not in the way.
    const cord = hang('bramblewood', raised(ends[0]!, POLE - 0.06), raised(ends[1]!, POLE - 0.06), []);
    if (!cord) continue;
    for (const end of ends) raise('bramblewood', end, POLE);
    cords.push(cord);
    if (i === 2) pools.push({ district: 'bramblewood', position: raised(middle, 2.8) });
  }

  // Up the path to the lighthouse, from side to side, a pole behind each lamp.
  const lamps = layout.districts.get('spire')!.lamps.slice(0, -1);
  const beside = lamps.map((lamp) => {
    const nearest = new THREE.Vector3();
    let off: THREE.Vector3 | null = null;
    for (let i = 0; i < approach.path.length - 1; i++) {
      const foot = new THREE.Line3(approach.path[i]!, approach.path[i + 1]!).closestPointToPoint(lamp, true, nearest).clone();
      const away = lamp.clone().sub(foot);
      if (!off || away.length() < off.length()) off = away;
    }
    return grounded(lamp.clone().addScaledVector(off!.normalize(), 0.5));
  });
  // Bare at the ends, or the first lantern sits on the roof of the lamp.
  const hung = beside
    .slice(1)
    .map((pole, i) => hang('spire', raised(beside[i]!, POLE - 0.06), raised(pole, POLE - 0.06), [], [1.05, 1.05]));
  beside.forEach((pole, i) => {
    if (hung[i - 1] || hung[i]) raise('spire', pole, POLE);
  });
  for (const cord of hung) if (cord) cords.push(cord);

  // And from the tower's gallery down to a ring of poles round its foot.
  const gallery = (toward: THREE.Vector3): THREE.Vector3 => {
    const up = lighthouse.clone().normalize();
    const out = toward.clone().sub(lighthouse).projectOnPlane(up).normalize();
    return lighthouse.clone().addScaledVector(up, GALLERY.height).addScaledVector(out, GALLERY.reach);
  };
  const dressed = ringRound(
    'spire',
    lighthouse,
    gallery,
    POLE,
    [8.5, 9.5, 7.6],
    standing.filter((thing) => apart(thing.at, lighthouse) < 20),
    layout,
    approach.doorYaw + Math.PI / STRINGS,
  );
  for (const pole of dressed.poles) raise('spire', pole, POLE);
  cords.push(...dressed.cords);

  return { poles, cords, pools };
}

/** The lighthouse's gallery: how high its rail is, and how far out from the tower's axis. */
const GALLERY = { height: 11.1, reach: 1.45 } as const;
