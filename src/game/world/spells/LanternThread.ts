import * as THREE from 'three';
import { SEA_LEVEL_RADIUS } from '@config/constants';
import type { BvhWorld } from '@engine/physics/BvhWorld';
import { PlanetTerrain } from '../PlanetTerrain';

/** Metres between the points the thread is drawn through. */
const STEP = 0.6;
const MAX_POINTS = 220;
/** How far above whatever is underneath the thread rides, at the least. */
const CLEARANCE = 0.95;
/**
 * How high a long thread flies, metres over the ground, and the share of a
 * short span it rises by instead. On a planet sixty metres round the horizon
 * is fifteen metres off: a thread that hugged the ground would sink out of
 * sight a few strides ahead, and from behind her the rest is hidden by her own
 * back. So it climbs out of the lantern over the first few metres, flies,
 * and comes down to whoever is waiting — and is seen against the sky.
 */
const SOAR = 5;
const SOAR_SHARE = 0.12;
/** Metres over which it climbs at the start and comes down at the end. */
const CLIMB = 8;
/** Metres either side over which a roof under the line lifts it. */
const LOOKAHEAD = 2.4;
const REVEAL_SECONDS = 0.9;
const FADE_SECONDS = 0.6;
/** Seconds between rebuilding the line as she walks. */
const REBUILD = 0.12;

/** A fine bright core, and a wide faint halo that fades as it is widened. */
interface Tube {
  radius: number;
  intensity: number;
  minPixels: number;
  widenFade: number;
}
const CORE: Tube = { radius: 0.025, intensity: 1.15, minPixels: 0.9, widenFade: 0 };
const HALO: Tube = { radius: 0.09, intensity: 0.17, minPixels: 3.2, widenFade: 1 };

const _size = new THREE.Vector2();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _origin = new THREE.Vector3();
const _down = new THREE.Vector3();

/**
 * Points for a thread from `from` to `to` over the ground between them.
 *
 * It follows the great circle, riding a little above the terrain and above
 * anything solid standing on it (when `world` is given): a roof under the line
 * lifts it a couple of metres either side, so it climbs over a house instead
 * of stepping through the wall. At each end it comes down to the end points
 * themselves, the lantern and the person waiting.
 */
export function threadPath(
  from: THREE.Vector3,
  to: THREE.Vector3,
  world: Pick<BvhWorld, 'raycast'> | null = null,
): THREE.Vector3[] {
  _a.copy(from).normalize();
  _b.copy(to).normalize();
  const angle = _a.angleTo(_b);
  const span = angle * from.length();
  const count = Math.min(MAX_POINTS, Math.max(12, Math.ceil(span / STEP)));
  const sinAngle = Math.sin(angle);

  const directions: THREE.Vector3[] = [];
  const ground: number[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const direction = new THREE.Vector3();
    if (sinAngle < 1e-4) {
      direction.lerpVectors(_a, _b, t).normalize();
    } else {
      const wa = Math.sin((1 - t) * angle) / sinAngle;
      const wb = Math.sin(t * angle) / sinAngle;
      direction.copy(_a).multiplyScalar(wa).addScaledVector(_b, wb).normalize();
    }
    directions.push(direction);

    let surface = Math.max(PlanetTerrain.heightAt(direction), SEA_LEVEL_RADIUS);
    if (world) {
      _origin.copy(direction).multiplyScalar(surface + 14);
      _down.copy(direction).negate();
      const hit = world.raycast(_origin, _down, 16);
      // Roofs, walls and carts lift it. Anything over six metres is a tower
      // or a tree, and climbing that would throw the line into the sky.
      const top = hit ? hit.point.length() : surface;
      if (top - surface < 6) surface = Math.max(surface, top);
    }
    ground.push(surface);
  }

  // A roof lifts the line before it gets there and lets it down after: the
  // highest thing within reach either side, then softened.
  const reach = Math.max(1, Math.round(LOOKAHEAD / Math.max(1e-3, span / count)));
  const lifted = ground.map((_, i) => {
    let high = -Infinity;
    for (let j = Math.max(0, i - reach); j <= Math.min(count, i + reach); j++) high = Math.max(high, ground[j]!);
    return high;
  });
  const smooth = lifted.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = Math.max(0, i - reach); j <= Math.min(count, i + reach); j++) {
      sum += lifted[j]!;
      n++;
    }
    return Math.max(sum / n, ground[i]!);
  });

  const fromRadius = from.length();
  const toRadius = to.length();
  const soar = Math.min(SOAR, SOAR_SHARE * span);
  const climb = Math.min(CLIMB, span / 2);
  // The very ends meet the lantern and the person over a metre or two.
  const ends = Math.min(0.2, 1.5 / Math.max(span, 1e-3));

  return directions.map((direction, i) => {
    const t = i / count;
    const flight =
      soar *
      THREE.MathUtils.smoothstep(t * span, 0, climb) *
      THREE.MathUtils.smoothstep((1 - t) * span, 0, climb);
    let radius = smooth[i]! + CLEARANCE + flight;
    radius = THREE.MathUtils.lerp(fromRadius, radius, THREE.MathUtils.smoothstep(t, 0, ends));
    radius = THREE.MathUtils.lerp(toRadius, radius, THREE.MathUtils.smoothstep(1 - t, 0, ends));
    return direction.multiplyScalar(radius);
  });
}

const vertexShader = /* glsl */ `
uniform float uRadius;
uniform float uMinPixels;
uniform float uViewHeight;
varying vec2 vUv;
varying float vFacing;
varying float vWiden;
void main() {
  vUv = uv;
  // Never thinner than a pixel or two on screen: a three-centimetre thread
  // twenty metres off is a fraction of a pixel, and it would crawl.
  vec3 centre = position - normal * uRadius;
  vec4 mvCentre = modelViewMatrix * vec4(centre, 1.0);
  float pixel = 2.0 * max(-mvCentre.z, 0.01) / (projectionMatrix[1][1] * uViewHeight);
  float radius = max(uRadius, uMinPixels * pixel);
  vWiden = uRadius / radius;
  vec4 mv = modelViewMatrix * vec4(centre + normal * radius, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vFacing = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}
`;

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform float uReveal;
uniform float uFade;
uniform float uLength;
uniform float uIntensity;
uniform float uWidenFade;
uniform vec3 uColour;
varying vec2 vUv;
varying float vFacing;
varying float vWiden;
void main() {
  float along = vUv.x;
  if (along > uReveal) discard;
  float metres = along * uLength;
  // Beads of light running out along the line, toward whoever is waiting.
  float bead = pow(0.5 + 0.5 * sin(metres * 1.3 - uTime * 7.0), 8.0);
  // The growing tip, while the thread is being spun out.
  float tip = smoothstep(uReveal - 0.6 / max(uLength, 1.0), uReveal, along) * step(uReveal, 0.999);
  // Thin to nothing at the lantern, so it seems to come out of the flame.
  float root = smoothstep(0.0, 0.8, metres);
  float glow = (0.5 + 1.6 * bead + 2.5 * tip) * root * (0.35 + 0.65 * vFacing);
  // The halo, widened far off, spreads the same light thinner.
  glow *= pow(vWiden, uWidenFade);
  vec3 colour = mix(uColour, vec3(1.0, 0.97, 0.88), clamp(bead * 0.6 + tip, 0.0, 1.0));
  gl_FragColor = vec4(colour * glow * uIntensity * uFade, 1.0);
}
`;

/**
 * Lantern Thread: a line of light from her lantern to whoever is waiting.
 *
 * Two tubes on one path, a fine bright core and a wide faint halo, so it reads
 * up close as a thread and far off as a glow. It is spun out from the lantern
 * when cast, beads of light run along it, and it follows her as she walks.
 * Additive and depth-tested without writing depth: it shows where it is in
 * the open and is hidden by what stands in front of it, and the ink, which is
 * drawn from depth, leaves it alone.
 */
export class LanternThread {
  readonly group = new THREE.Group();

  private readonly uniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uFade: { value: 0 },
    uLength: { value: 1 },
    uColour: { value: new THREE.Color('#ffb547') },
  };
  private readonly core: THREE.Mesh;
  private readonly halo: THREE.Mesh;
  private path: THREE.Vector3[] = [];
  private curve: THREE.CatmullRomCurve3 | null = null;
  private age = 0;
  private fading = false;
  private rebuildClock = 0;

  constructor(private readonly world: Pick<BvhWorld, 'raycast'> | null) {
    this.group.name = 'lantern-thread';
    this.core = this.makeMesh(CORE);
    this.halo = this.makeMesh(HALO);
    this.group.add(this.halo, this.core);
    this.group.visible = false;
  }

  get isShowing(): boolean {
    return this.group.visible;
  }

  /** Spin a new thread out from the lantern. */
  start(from: THREE.Vector3, to: THREE.Vector3): void {
    this.age = 0;
    this.fading = false;
    this.uniforms.uReveal.value = 0;
    this.uniforms.uFade.value = 1;
    this.group.visible = true;
    this.rebuild(from, to);
  }

  /** Let it fade out. */
  stop(): void {
    if (this.group.visible) this.fading = true;
  }

  /** A point along the thread, `t` from 0 at the lantern to 1 at the far end; null when there is none. */
  pointAt(t: number, out: THREE.Vector3): THREE.Vector3 | null {
    if (!this.curve || !this.group.visible) return null;
    return this.curve.getPointAt(THREE.MathUtils.clamp(t, 0, 1) * this.uniforms.uReveal.value, out);
  }

  /** The thread's length in metres. */
  get length(): number {
    return this.uniforms.uLength.value;
  }

  /** Follow her. `to` null lets the thread go. */
  update(dt: number, from: THREE.Vector3, to: THREE.Vector3 | null): void {
    if (!this.group.visible) return;
    this.age += dt;
    this.uniforms.uTime.value += dt;
    this.uniforms.uReveal.value = Math.min(1, this.age / REVEAL_SECONDS);

    if (!to) this.fading = true;
    if (this.fading) {
      this.uniforms.uFade.value = Math.max(0, this.uniforms.uFade.value - dt / FADE_SECONDS);
      if (this.uniforms.uFade.value <= 0) {
        this.group.visible = false;
        return;
      }
    }

    this.rebuildClock += dt;
    if (to && this.rebuildClock >= REBUILD) this.rebuild(from, to);
  }

  dispose(): void {
    for (const mesh of [this.core, this.halo]) {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
  }

  private rebuild(from: THREE.Vector3, to: THREE.Vector3): void {
    this.rebuildClock = 0;
    this.path = threadPath(from, to, this.world);
    this.curve = new THREE.CatmullRomCurve3(this.path, false, 'centripetal');
    const length = this.curve.getLength();
    this.uniforms.uLength.value = length;
    const segments = Math.min(400, Math.max(24, Math.ceil(length * 3)));
    this.setGeometry(this.core, new THREE.TubeGeometry(this.curve, segments, CORE.radius, 5, false));
    this.setGeometry(this.halo, new THREE.TubeGeometry(this.curve, segments, HALO.radius, 6, false));
  }

  private setGeometry(mesh: THREE.Mesh, geometry: THREE.BufferGeometry): void {
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }

  private makeMesh(tube: Tube): THREE.Mesh {
    const viewHeight = { value: 900 };
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...this.uniforms,
        uIntensity: { value: tube.intensity },
        uRadius: { value: tube.radius },
        uMinPixels: { value: tube.minPixels },
        uWidenFade: { value: tube.widenFade },
        uViewHeight: viewHeight,
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      // Added light, and the frame's alpha left as it was: grass marks itself
      // there with a zero so the ink leaves it alone, and plain additive
      // blending wrote over the mark, so every blade behind the thread got
      // an outline — a scribble along the whole line.
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    // The height of whatever it is being drawn into: the frame is drawn below
    // the screen's resolution and scaled, so the canvas alone would be wrong.
    mesh.onBeforeRender = (renderer) => {
      const target = renderer.getRenderTarget();
      viewHeight.value = target ? target.height : renderer.getDrawingBufferSize(_size).y;
    };
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    return mesh;
  }
}
