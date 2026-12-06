import * as THREE from 'three';
import { BlendFunction, Effect } from 'postprocessing';

/**
 * The final colour grade.
 *
 * Tone mapping decides how light becomes a picture; this decides the
 * picture's *mood*. Three moves, each small, all standard in film grading:
 *
 * - **Lifted, tinted blacks.** Real air and real lenses never deliver true
 *   black; a shadow full of warm haze is most of what makes a frame feel like
 *   an afternoon rather than a render.
 * - **Gentle S-curve contrast**, applied in a perceptual (square-root) space
 *   so it bites on mid-tones rather than crushing shadows.
 * - **Saturation** back up after AgX, which desaturates on its way through.
 * - **Night**, the way a painter does it rather than the way light does it.
 *   Green grass under blue moonlight is still green, only darker, and read
 *   as afternoon. Painted nights are blue: what the moon lights goes blue and
 *   loses most of its colour. What a lamp lights keeps its warmth — it is
 *   brighter than moonlight, or redder than anything the moon lights — and
 *   what is blue already, the sky and moonlit snow, is left alone.
 *
 * Runs after tone mapping, on display-range values.
 */
const fragmentShader = /* glsl */ `
uniform vec3 lift;
uniform vec3 gain;
uniform float contrast;
uniform float saturation;
uniform float night;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);

  vec3 p = sqrt(c);
  p = clamp((p - 0.5) * contrast + 0.5, 0.0, 1.0);
  c = p * p;

  c = c * gain + lift * (1.0 - c);

  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, saturation);

  if (night > 0.001) {
    luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // Lamplight is brighter than moonlight, or at least redder and not dim:
    // a red gate under the moon is still a moonlit thing.
    float warm = smoothstep(0.01, 0.06, c.r - max(c.g, c.b * 1.2)) * smoothstep(0.05, 0.14, luma);
    float lamplit = max(warm, smoothstep(0.12, 0.3, luma));
    float blue = smoothstep(0.0, 0.04, c.b - max(c.r, c.g));
    vec3 moonlit = luma * vec3(0.55, 0.85, 1.6);
    c = mix(c, moonlit, night * 0.6 * (1.0 - lamplit) * (1.0 - blue));
  }

  outputColor = vec4(max(c, 0.0), inputColor.a);
}
`;

export interface GradeOptions {
  lift?: THREE.Color;
  gain?: THREE.Color;
  contrast?: number;
  saturation?: number;
}

export class GradeEffect extends Effect {
  constructor(options: GradeOptions = {}) {
    super('GradeEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        // Linear values: 0.005 is a black of about 14/255 once encoded.
        // This was 0.018 — 36/255, a fifth of the way to mid-grey — and it
        // flattened every dark fabric in the game to one warm brown: the
        // player's navy denim lost its blue and read as a black cut-out.
        ['lift', new THREE.Uniform(options.lift ?? new THREE.Color(0.0052, 0.0044, 0.0034))],
        ['gain', new THREE.Uniform(options.gain ?? new THREE.Color(1.0, 0.985, 0.95))],
        ['contrast', new THREE.Uniform(options.contrast ?? 1.06)],
        ['saturation', new THREE.Uniform(options.saturation ?? 1.06)],
        ['night', new THREE.Uniform(0)],
      ]),
    });
  }

  /** 0 by day, 1 at night: how far the picture is painted as night. */
  setNight(amount: number): void {
    this.uniforms.get('night')!.value = amount;
  }
}
