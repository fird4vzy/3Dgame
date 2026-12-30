import * as THREE from 'three';

/**
 * The look back over the planet, once the last lantern is lit (docs/44).
 *
 * "Look at what you did on the way here", says the keeper; and on a world you
 * can walk round, the one place it can all be seen from is above. The camera
 * starts low behind the lighthouse with the mountain past it, and draws back
 * and up until the ground is a ball with lights on it, while the evening goes
 * by underneath.
 *
 * It is cut to and cut away from, behind the iris: a swoop there from over
 * her shoulder would have to go through the tower.
 */

/** Seconds it takes. */
export const FLYOVER_SECONDS = 14;

/** Metres back from the tower, up from its foot and to its side; and what is looked at, likewise. */
const PATH: ReadonlyArray<readonly [back: number, up: number, aside: number]> = [
  [23, 10, 8.5],
  [26, 12, 6],
  [32, 19, 2],
  [42, 32, -3],
];
const LOOK: ReadonlyArray<readonly [back: number, up: number, aside: number]> = [
  [0, 11.5, 0],
  [0, 10.5, 0],
  [2, 6, 0],
  [6, -1, 0],
];

const _look = new THREE.Vector3();
const _up = new THREE.Vector3();

export class Flyover {
  private elapsed = 0;
  private readonly path: THREE.CatmullRomCurve3;
  private readonly look: THREE.CatmullRomCurve3;
  private readonly up: THREE.Vector3;

  /**
   * @param tower Where the lighthouse stands.
   * @param mountain Toward the mountain, which is kept behind it.
   */
  constructor(tower: THREE.Vector3, mountain: THREE.Vector3) {
    this.up = tower.clone().normalize();
    const toward = mountain.clone().projectOnPlane(this.up).normalize();
    const side = toward.clone().cross(this.up).normalize();
    const at = ([back, up, aside]: readonly [number, number, number]): THREE.Vector3 =>
      tower.clone().addScaledVector(toward, -back).addScaledVector(this.up, up).addScaledVector(side, aside);
    this.path = new THREE.CatmullRomCurve3(PATH.map(at));
    this.look = new THREE.CatmullRomCurve3(LOOK.map(at));
  }

  get done(): boolean {
    return this.elapsed >= FLYOVER_SECONDS;
  }

  /** 0 at the tower's side, 1 up where the planet is a ball: how much air there is no longer in the way. */
  get height(): number {
    return THREE.MathUtils.smoothstep(this.elapsed / FLYOVER_SECONDS, 0.1, 0.8);
  }

  update(dt: number, camera: THREE.PerspectiveCamera): void {
    this.elapsed = Math.min(FLYOVER_SECONDS, this.elapsed + dt);
    // Slowly past the tower while the sun goes down by the mountain, then up.
    const t = this.elapsed / FLYOVER_SECONDS;
    const eased = 0.12 * t + 0.88 * t * t * t * (t * (6 * t - 15) + 10);
    this.path.getPointAt(eased, camera.position);
    this.look.getPoint(eased, _look);
    // Upright by the ground under the tower, not under the camera, or the
    // horizon rolls as it goes.
    camera.up.copy(_up.copy(this.up));
    camera.lookAt(_look);
    camera.updateMatrixWorld();
  }
}
