import * as THREE from 'three';

/**
 * The lighthouse's beam: two shafts of light back to back, turning.
 *
 * A lamp at the top of a tower lit the tower. What makes a lighthouse is the
 * light going *out* — a shaft you see from the far side of the planet before
 * you see what it comes from — and the last delivery of the story lights this
 * one, so it had better be seen to be lit (docs/43).
 *
 * Each shaft is an open cone drawn as light in the air: brightest where the
 * eye looks through the most of it, which for a cone is where its wall is
 * seen face on, and nothing at its edges, so it has no outline. It thins with
 * distance from the lamp. The air decides how much of it shows: a little on a
 * clear night, a solid bar in mist or rain.
 *
 * It is added to the frame, so it must leave the frame's alpha alone: that is
 * where the ink line keeps its mask (`InkEffect`).
 */

/** How far a shaft reaches, metres, and how wide it is at the lamp and there. */
const LENGTH = 62;
const NEAR_RADIUS = 0.5;
const FAR_RADIUS = 6.5;
/** Tilted up a touch from level, so it clears the roofs near the tower. */
const TILT = 0.05;
/** Seconds a full turn takes. Two shafts, so one passes every half of it. */
const TURN_SECONDS = 26;
/** Warm, like the lamp. Linear. */
const COLOUR = new THREE.Color(1.0, 0.82, 0.52);

/**
 * Everything is worked out in the fragment, from the place on the shaft: the
 * triangles are sixty metres long and a hand wide at one end, and a normal or
 * a view direction interpolated across one of those came out as stripes.
 */
const vertexShader = /* glsl */ `
varying vec3 vPlace;
varying vec3 vEye;
void main() {
  vPlace = position;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Every power here is of a clamped value: the power of a negative is not a
// number, and one such pixel is enough for the bloom to black out the frame.
const fragmentShader = /* glsl */ `
uniform vec3 uColour;
uniform float uStrength;
varying vec3 vPlace;
varying vec3 vEye;
void main() {
  float along = clamp(vPlace.y / ${LENGTH.toFixed(1)}, 0.0, 1.0);
  vec2 around = vPlace.xz / max(length(vPlace.xz), 1e-4);
  vec3 wall = normalize(vec3(around.x, ${(-(FAR_RADIUS - NEAR_RADIUS) / LENGTH).toFixed(5)}, around.y));
  float through = pow(clamp(abs(dot(wall, normalize(vEye - vPlace))), 0.0, 1.0), 2.0);
  float thin = pow(1.0 - along, 1.8) * (0.55 + 0.45 * smoothstep(0.0, 0.05, along));
  gl_FragColor = vec4(uColour * (through * thin * uStrength), 0.0);
}
`;

/** How much of a shaft of light the air shows: a little when it is clear, far more in mist or rain. */
export function beamInAir(weather: { mist: number; rain: number }): number {
  return 0.36 + 0.4 * weather.mist + 0.3 * weather.rain;
}

const _axis = new THREE.Vector3();
const _toEye = new THREE.Vector3();
const _lamp = new THREE.Vector3();
const _quaternion = new THREE.Quaternion();

export class LighthouseBeam {
  /** Stands on the tower's axis, +Y up it; put it at the lamp. */
  readonly group = new THREE.Group();
  private readonly turning = new THREE.Group();
  private readonly material: THREE.ShaderMaterial;
  private angle = 0;

  constructor() {
    this.material = new THREE.ShaderMaterial({
      name: 'lighthouse_beam',
      uniforms: { uColour: { value: COLOUR.clone() }, uStrength: { value: 0 } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });

    const cone = new THREE.CylinderGeometry(FAR_RADIUS, NEAR_RADIUS, LENGTH, 48, 1, true);
    cone.translate(0, LENGTH / 2, 0);
    for (const way of [1, -1]) {
      const shaft = new THREE.Mesh(cone, this.material);
      shaft.name = 'beam';
      shaft.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, TILT, way).normalize(),
      );
      // It reaches over the horizon in both directions: there is nowhere to
      // stand on the lit side of the planet where testing it would save it.
      shaft.frustumCulled = false;
      this.turning.add(shaft);
    }
    this.group.name = 'lighthouse-beam';
    this.group.add(this.turning);
    this.group.visible = false;
  }

  /**
   * Turn, and burn at `level` (0–1: lit, and dark enough to need it) in this air.
   * Returns how squarely a shaft points at `eye`, 0–1: the moment it swings
   * past, the lamp itself flares.
   */
  update(dt: number, level: number, air: number, eye: THREE.Vector3): number {
    const strength = level * air;
    this.material.uniforms.uStrength!.value = strength;
    this.group.visible = strength > 0.004;
    if (!this.group.visible) return 0;

    this.angle = (this.angle + (dt / TURN_SECONDS) * Math.PI * 2) % (Math.PI * 2);
    this.turning.rotation.y = this.angle;

    this.group.updateWorldMatrix(true, false);
    _lamp.setFromMatrixPosition(this.group.matrixWorld);
    _quaternion.setFromRotationMatrix(this.group.matrixWorld);
    _axis.set(Math.sin(this.angle), 0, Math.cos(this.angle)).applyQuaternion(_quaternion);
    _toEye.subVectors(eye, _lamp).normalize();
    // Two shafts, so either end will do.
    return Math.pow(Math.min(1, Math.abs(_axis.dot(_toEye))), 24);
  }

  dispose(): void {
    this.material.dispose();
    for (const shaft of this.turning.children) (shaft as THREE.Mesh).geometry.dispose();
  }
}
