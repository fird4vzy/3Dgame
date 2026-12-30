import * as THREE from 'three';
import { BlendFunction, Effect } from 'postprocessing';
import { NIGHT_PAINT_GLSL } from './nightPaint';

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
 * - **Night**, the way a painter does it rather than the way light does it
 *   (`nightPaint`): what the moon lights goes blue, lamplight and blue things
 *   keep their colour.
 *
 * Runs after tone mapping, on display-range values.
 */
const fragmentShader = /* glsl */ `
uniform vec3 lift;
uniform vec3 gain;
uniform float contrast;
uniform float saturation;
uniform float night;
uniform float lamps;
${NIGHT_PAINT_GLSL}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, 0.0);

  vec3 p = sqrt(c);
  p = clamp((p - 0.5) * contrast + 0.5, 0.0, 1.0);
  c = p * p;

  c = c * gain + lift * (1.0 - c);

  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, saturation);

  if (night + lamps > 0.001) c = lumenPaintNight(c, night, lamps);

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
  private readonly baseContrast: number;
  private readonly baseSaturation: number;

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
        ['lamps', new THREE.Uniform(0)],
      ]),
    });
    this.baseContrast = options.contrast ?? 1.06;
    this.baseSaturation = options.saturation ?? 1.06;
  }

  /**
   * 0 fair, 1 a full overcast: an overcast day is softer and duller than a
   * sunny one — less colour, less contrast — which the light alone, falling
   * on the same painted greens, does not do.
   */
  setOvercast(amount: number): void {
    this.uniforms.get('saturation')!.value = this.baseSaturation * (1 - 0.24 * amount);
    this.uniforms.get('contrast')!.value = this.baseContrast * (1 - 0.06 * amount);
  }

  /** 0 by day, 1 at night: how far the picture is painted as night, and how much lamps are what lights it. */
  setNight(amount: number, lamps: number): void {
    this.uniforms.get('night')!.value = amount;
    this.uniforms.get('lamps')!.value = lamps;
  }
}
