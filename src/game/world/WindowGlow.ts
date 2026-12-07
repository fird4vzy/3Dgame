import * as THREE from 'three';
import { applyAtmosphere } from '@engine/render/Atmosphere';

/**
 * Lit windows, found in a house's own picture.
 *
 * The houses are generated models with one painted texture each and no idea
 * which part of it is a window. But the painter knew: the townhouse's windows
 * are painted as lit, small cells of warm yellow, and the shrine's walls are
 * paper. So a rule per model picks those colours out of the texture as it is
 * drawn — a hue, a saturation and a brightness — and at night they glow, in
 * a district that is lit. Nothing is added to the scene: the glow is the
 * material's own emissive light, and a uniform says how much.
 *
 * Measured on the textures: the townhouse is 1.8% window-yellow (hue 38–58°,
 * saturation over 0.6, value over 0.8); the shrine 3.2% pale paper. The shop
 * with the curtain has neither (0.03%), so it has no rule: its lamps light it.
 */
export interface WindowRule {
  /** Hue range in degrees of the painted colour; [-10, 370] for any. */
  hue: [number, number];
  /** Saturation range, 0–1. */
  saturation: [number, number];
  /** The painted colour's brightness (HSV value) must be over this. */
  value: number;
  /** The light behind the window, multiplied by what is painted there. */
  colour: string;
  /** Strength at full night. */
  strength: number;
}

export const WINDOWS: Readonly<Record<string, WindowRule>> = {
  machiya: { hue: [38, 58], saturation: [0.6, 1.1], value: 0.8, colour: '#ffb357', strength: 1.8 },
  // The keeper's cottage paints its lattice windows a warm cream (2.0% of
  // its texture); its plaster is grey and nearly unsaturated, and stays dark.
  keeper_cottage: { hue: [28, 56], saturation: [0.18, 0.62], value: 0.74, colour: '#ffbe6a', strength: 1.5 },
  shrine: { hue: [-10, 370], saturation: [-1, 0.25], value: 0.85, colour: '#ffd7a1', strength: 0.9 },
};

const GLOW_GLSL = /* glsl */ `
#ifdef USE_MAP
  {
    // The painted colour, back in the painter's (display) space.
    vec3 wPaint = pow( max( sampledDiffuseColor.rgb, 0.0 ), vec3( 1.0 / 2.2 ) );
    float wMax = max( wPaint.r, max( wPaint.g, wPaint.b ) );
    float wMin = min( wPaint.r, min( wPaint.g, wPaint.b ) );
    float wRange = max( wMax - wMin, 1e-4 );
    float wSat = ( wMax - wMin ) / max( wMax, 1e-4 );
    float wHue;
    if ( wMax == wPaint.r ) wHue = mod( ( wPaint.g - wPaint.b ) / wRange, 6.0 );
    else if ( wMax == wPaint.g ) wHue = ( wPaint.b - wPaint.r ) / wRange + 2.0;
    else wHue = ( wPaint.r - wPaint.g ) / wRange + 4.0;
    wHue *= 60.0;
    float wIn = smoothstep( uWinValue - 0.06, uWinValue, wMax )
      * smoothstep( uWinSat.x - 0.08, uWinSat.x, wSat ) * ( 1.0 - smoothstep( uWinSat.y, uWinSat.y + 0.08, wSat ) )
      * smoothstep( uWinHue.x - 6.0, uWinHue.x, wHue ) * ( 1.0 - smoothstep( uWinHue.y, uWinHue.y + 6.0, wHue ) );
    totalEmissiveRadiance += uWinColour * sampledDiffuseColor.rgb * wIn * uWinGlow;
  }
#endif
`;

/** A material's windows, and how brightly they are lit. */
export class WindowGlow {
  private readonly uniforms = {
    uWinGlow: { value: 0 },
    uWinColour: { value: new THREE.Color() },
    uWinHue: { value: new THREE.Vector2() },
    uWinSat: { value: new THREE.Vector2() },
    uWinValue: { value: 1 },
  };

  /** Must be called before the material is first drawn: it adds to its shader. */
  constructor(
    material: THREE.MeshToonMaterial,
    private readonly rule: WindowRule,
  ) {
    const u = this.uniforms;
    u.uWinColour.value.set(rule.colour);
    u.uWinHue.value.set(rule.hue[0], rule.hue[1]);
    u.uWinSat.value.set(rule.saturation[0], rule.saturation[1]);
    u.uWinValue.value = rule.value;
    material.onBeforeCompile = (shader) => {
      // Its own hook replaces the default one, which brings the air.
      applyAtmosphere(shader);
      Object.assign(shader.uniforms, u);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWinGlow;
uniform vec3 uWinColour;
uniform vec2 uWinHue;
uniform vec2 uWinSat;
uniform float uWinValue;`,
        )
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLOW_GLSL}`);
    };
    // Every house with windows shares one program; the rule is in uniforms.
    material.customProgramCacheKey = () => 'window-glow';
  }

  /** 0 dark, 1 every window lit. */
  set(level: number): void {
    this.uniforms.uWinGlow.value = level * this.rule.strength;
  }

  get level(): number {
    return this.uniforms.uWinGlow.value / this.rule.strength;
  }
}

/** How lit the windows are by the hour: on as the sun goes down, off as it comes up. */
export function windowsLit(sunHeight: number): number {
  return 1 - THREE.MathUtils.smoothstep(sunHeight, -0.08, 0.1);
}
