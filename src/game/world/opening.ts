import * as THREE from 'three';
import { PlanetTerrain } from './PlanetTerrain';
import { surfacePoint } from './placement';
import { npcById } from '../../data/content';

/** Where a run opens, which way she faces, and which way the camera does. */
export interface Opening {
  position: THREE.Vector3;
  forward: THREE.Vector3;
  /** The camera's first heading. */
  view: THREE.Vector3;
}

/**
 * Where a run begins: a few steps from the postmaster, facing him, so the
 * first thing on screen is the person with the first thing to say.
 *
 * The camera's heading is off her shoulder, not straight behind her, so she
 * does not stand in front of the man she is about to talk to. The mountain
 * stands a little to the right of it (`PlanetScene.composeSky`), and nothing
 * is put up in between (`garlands.ts`).
 */
export function opening(): Opening {
  const odd = npcById('odd');
  const position = odd
    ? surfacePoint({ lat: odd.at.lat - 2.2, lon: odd.at.lon + 1.4 }, 0.2)
    : PlanetTerrain.findSpawn();
  const up = position.clone().normalize();
  const forward = odd
    ? surfacePoint(odd.at, 0).sub(position).projectOnPlane(up)
    : new THREE.Vector3(0, 1, 0).projectOnPlane(up);
  if (forward.lengthSq() < 1e-6) forward.set(1, 0, 0).projectOnPlane(up);
  forward.normalize();
  return { position, forward, view: overTheShoulder(position, forward) };
}

/** The heading a camera behind someone opens on: off her shoulder. */
export function overTheShoulder(position: THREE.Vector3, forward: THREE.Vector3): THREE.Vector3 {
  return forward.clone().applyAxisAngle(position.clone().normalize(), 0.5);
}

/** Radians the mountain stands to the left of the way she first faces. */
export const MOUNTAIN_TURN = 0.12;
