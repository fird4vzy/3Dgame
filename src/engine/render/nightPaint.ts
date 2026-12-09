/**
 * Night, as a painter does it rather than as light does it (docs/33).
 *
 * Green grass under blue moonlight is still green, only darker, and reads as
 * afternoon. Painted nights are blue: what the moon lights goes most of the
 * way to a blue of the same brightness. What a lamp lights keeps its warmth —
 * it is brighter than moonlight, or redder and not dim — and what is blue
 * already, the sky and moonlit snow, is left alone.
 *
 * One function, used twice: by the grade pass, and by every material's fog
 * chunk on the tier that has no grade pass (Atmosphere). Both take linear,
 * display-range colour.
 */
export const NIGHT_PAINT_GLSL = /* glsl */ `
  vec3 lumenPaintNight( vec3 c, float night ) {
    float luma = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    float warm = smoothstep( 0.01, 0.06, c.r - max( c.g, c.b * 1.2 ) ) * smoothstep( 0.05, 0.14, luma );
    float lamplit = max( warm, smoothstep( 0.12, 0.3, luma ) );
    float blue = smoothstep( 0.0, 0.04, c.b - max( c.r, c.g ) );
    vec3 moonlit = luma * vec3( 0.55, 0.85, 1.6 );
    return mix( c, moonlit, night * 0.6 * ( 1.0 - lamplit ) * ( 1.0 - blue ) );
  }
`;
