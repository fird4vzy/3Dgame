import * as THREE from 'three';
import type { QualityTier } from '@engine/platform/Viewport';

/** Streaks at full rain, by tier. */
const COUNT: Record<QualityTier, number> = { low: 700, medium: 1500, high: 2400 };
/** The box of rain round the camera: across and tall, metres. */
const BOX = 26;
const HEIGHT = 16;
/** Metres a second, and the drift of the wind along the ground. */
const FALL = 9.5;
const WIND = new THREE.Vector2(1.4, 0.6);
/** Roofs the shader knows about at once: the nearest to the camera. */
const SHELTERS = 8;

/** Somewhere the rain does not fall: a roof, as a disc over a house's footprint. */
export interface Shelter {
  /** The house's base, on the ground. */
  position: THREE.Vector3;
  /** Metres from its centre the roof reaches. */
  radius: number;
  /** Metres from the ground up to the eaves. */
  top: number;
}

const VERTEX = /* glsl */ `
  attribute vec4 aDrop;
  uniform vec3 uCamera;
  uniform vec3 uUp;
  uniform vec3 uTanA;
  uniform vec3 uTanB;
  uniform vec2 uWind;
  uniform float uTime;
  uniform float uFall;
  uniform float uBox;
  uniform float uHeight;
  uniform float uLength;
  uniform float uWidth;
  uniform float uPixel;
  uniform float uAmount;
  uniform vec4 uShelter[${SHELTERS}];
  uniform float uShelterTop[${SHELTERS}];
  varying vec2 vUv;
  varying float vFade;

  void main() {
    vUv = uv;
    // Fewer streaks in a lighter rain: the rest fold away to nothing.
    if (aDrop.w > uAmount) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
      vFade = 0.0;
      return;
    }
    float speed = uFall * (0.85 + aDrop.w * 0.3);
    // Wrapped round the camera but fixed in the world: as she walks, the box
    // moves with her and the rain does not.
    vec3 here = vec3(dot(uCamera, uTanA), dot(uCamera, uUp), dot(uCamera, uTanB));
    float x = mod(aDrop.x * uBox - here.x - uWind.x * uTime, uBox) - uBox * 0.5;
    float z = mod(aDrop.z * uBox - here.z - uWind.y * uTime, uBox) - uBox * 0.5;
    float y = mod(aDrop.y * uHeight - uTime * speed - here.y, uHeight) - uHeight * 0.3;
    vec3 centre = uCamera + uTanA * x + uUp * y + uTanB * z;

    // Not under a roof: a streak inside a house's disc, below its eaves, folds away.
    for (int i = 0; i < ${SHELTERS}; i++) {
      vec4 shelter = uShelter[i];
      if (shelter.w <= 0.0) continue;
      vec3 shelterUp = normalize(shelter.xyz);
      vec3 offset = centre - shelter.xyz;
      float above = dot(offset, shelterUp);
      if (above > -0.5 && above < uShelterTop[i] && length(offset - shelterUp * above) < shelter.w) {
        gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        vFade = 0.0;
        return;
      }
    }

    // A streak along the way it falls, turned to face the camera.
    vec3 fall = normalize(-uUp * speed + uTanA * uWind.x + uTanB * uWind.y);
    vec3 toEye = cameraPosition - centre;
    float distance = length(toEye);
    vec3 side = normalize(cross(fall, toEye / max(distance, 1e-3)));
    // Never thinner than about a pixel; a widened streak is fainter to match.
    float width = max(uWidth, uPixel * distance * 1.2);
    vec3 world = centre + side * (uv.x - 0.5) * width + fall * (uv.y - 0.5) * uLength;

    float across = length(vec2(x, z));
    vFade = smoothstep(0.6, 2.2, distance) * (1.0 - smoothstep(uBox * 0.32, uBox * 0.5, across)) * (uWidth / width);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColour;
  uniform float uOpacity;
  varying vec2 vUv;
  varying float vFade;

  void main() {
    float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float along = smoothstep(0.0, 0.4, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
    float alpha = across * along * vFade * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uColour, alpha);
  }
`;

/**
 * Rain: thin streaks falling through a box round the camera.
 *
 * All on the GPU. Each streak is a quad with four random numbers; the vertex
 * shader works out where it is now from the time, wraps it round the camera
 * and turns it to face the eye, so the CPU writes nothing per frame and the
 * whole shower is one draw. A light shower draws the first part of the list
 * and folds the rest away.
 *
 * Blended over the picture without touching its alpha: grass marks itself
 * there for the ink (docs/32), and rain over grass must not outline it.
 * The mesh is in the scene from the first frame with nothing to draw, so its
 * program compiles with the rest and the first shower does not stall.
 */
export class Rain {
  readonly mesh: THREE.InstancedMesh;
  private readonly uniforms = {
    uCamera: { value: new THREE.Vector3() },
    uUp: { value: new THREE.Vector3(0, 1, 0) },
    uTanA: { value: new THREE.Vector3(1, 0, 0) },
    uTanB: { value: new THREE.Vector3(0, 0, 1) },
    uWind: { value: WIND.clone() },
    uTime: { value: 0 },
    uFall: { value: FALL },
    uBox: { value: BOX },
    uHeight: { value: HEIGHT },
    uLength: { value: 0.85 },
    uWidth: { value: 0.014 },
    uPixel: { value: 0.0012 },
    uAmount: { value: 0 },
    uColour: { value: new THREE.Color('#d2dcea') },
    uOpacity: { value: 0.32 },
    uShelter: { value: Array.from({ length: SHELTERS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uShelterTop: { value: new Array<number>(SHELTERS).fill(0) },
  };
  private shelters: readonly Shelter[] = [];
  private readonly nearest: Shelter[] = [];
  private readonly count: number;
  private time = 0;

  constructor(tier: QualityTier, random: () => number = Math.random) {
    this.count = COUNT[tier];
    const geometry = new THREE.PlaneGeometry(1, 1, 1, 1);
    // The quad's corners as 0..1 across and along; the shader places them.
    const drops = new Float32Array(this.count * 4);
    for (let i = 0; i < this.count; i++) {
      drops.set([random(), random(), random(), (i + random()) / this.count], i * 4);
    }
    geometry.setAttribute('aDrop', new THREE.InstancedBufferAttribute(drops, 4));

    const material = new THREE.ShaderMaterial({
      name: 'rain',
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, this.count);
    this.mesh.name = 'rain';
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    // After the world and the sky: rain is in front of everything it falls past.
    this.mesh.renderOrder = 1001;
  }

  /**
   * @param amount     0..1 how hard it is raining.
   * @param camera     The camera the box is wrapped round.
   * @param up         Local up at the camera.
   * @param tangent    A ground direction that does not turn with the camera (the sky's frame).
   * @param brightness 0..1 how lit the air is: streaks are pale by day and dim at night.
   * @param viewHeight The drawing buffer's height in pixels, for the narrowest a streak may be.
   */
  update(
    dt: number,
    amount: number,
    camera: THREE.PerspectiveCamera,
    up: THREE.Vector3,
    tangent: THREE.Vector3,
    brightness: number,
    viewHeight: number,
  ): void {
    this.time += dt;
    const u = this.uniforms;
    // Drawn only while it rains; every streak whose number is past the amount folds away.
    this.mesh.count = amount > 0.01 ? Math.ceil(this.count * Math.min(1, amount + 0.02)) : 0;
    if (this.mesh.count === 0) return;
    u.uAmount.value = amount;
    u.uTime.value = this.time;
    u.uCamera.value.copy(camera.position);
    this.placeShelters(camera.position);
    u.uUp.value.copy(up).normalize();
    u.uTanA.value.copy(tangent).projectOnPlane(u.uUp.value).normalize();
    u.uTanB.value.crossVectors(u.uTanA.value, u.uUp.value).normalize();
    u.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(1, viewHeight);
    u.uColour.value.setRGB(0.36, 0.42, 0.55).lerp(_day.setRGB(0.82, 0.86, 0.92), brightness);
    u.uOpacity.value = 0.24 + 0.16 * brightness;
  }

  /** The roofs it does not fall under. */
  setShelters(shelters: readonly Shelter[]): void {
    this.shelters = shelters;
  }

  /** The nearest roofs to the camera into the shader's few slots. */
  private placeShelters(camera: THREE.Vector3): void {
    const nearest = this.nearest;
    nearest.length = 0;
    for (const shelter of this.shelters) {
      if (shelter.position.distanceToSquared(camera) < (BOX * 0.75) ** 2) nearest.push(shelter);
    }
    nearest.sort((a, b) => a.position.distanceToSquared(camera) - b.position.distanceToSquared(camera));
    const u = this.uniforms;
    for (let i = 0; i < SHELTERS; i++) {
      const shelter = nearest[i];
      if (shelter) {
        u.uShelter.value[i]!.set(shelter.position.x, shelter.position.y, shelter.position.z, shelter.radius);
        u.uShelterTop.value[i] = shelter.top;
      } else {
        u.uShelter.value[i]!.w = 0;
      }
    }
  }

  get drawn(): number {
    return this.mesh.count;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

const _day = new THREE.Color();
