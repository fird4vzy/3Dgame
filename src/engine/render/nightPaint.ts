/**
 * Night, as a painter does it rather than as light does it (docs/33).
 *
 * Green grass under blue moonlight is still green, only darker, and reads as
 * afternoon. Painted nights are blue: what the moon lights goes most of the
 * way to a blue of the same brightness. What a lamp lights keeps its warmth —
 * it is brighter than moonlight, or redder and not dim — and what is blue
 * already, the sky and moonlit snow, is left alone.
 *
 * Grass under a lamp is the one thing that rule got wrong. Amber light on a
 * spring green leaves red and green and no blue whatever, which is not a dim
 * green but the yellow of a highlighter pen, and it was the brightest colour
 * in the night (docs/43). A painter mixes it with the lamp: an olive, warm
 * and a little grey. That holds from sunset, before the night itself, so it
 * has an amount of its own: how much the lamps are what lights the ground.
 *
 * One function, used twice: by the grade pass, and by every material's fog
 * chunk on the tier that has no grade pass (Atmosphere). Both take linear,
 * display-range colour.
 */
export const NIGHT_PAINT_GLSL = /* glsl */ `
  vec3 lumenPaintNight( vec3 c, float night, float lamps ) {
    float luma = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    float warm = smoothstep( 0.01, 0.06, c.r - max( c.g, c.b * 1.2 ) ) * smoothstep( 0.05, 0.14, luma );
    // Lamplight on something green: as much red as green, and hardly any blue.
    // Under the moon the same grass has a third as much red as it has green.
    float amber = smoothstep( 0.6, 0.85, c.r / max( c.g, 1e-3 ) ) * smoothstep( 1.6, 3.2, c.r / max( c.b, 1e-3 ) )
      * smoothstep( 0.025, 0.08, luma );
    float lamplit = max( max( warm, amber ), smoothstep( 0.12, 0.3, luma ) );
    float blue = smoothstep( 0.0, 0.04, c.b - max( c.r, c.g ) );
    vec3 moonlit = luma * vec3( 0.55, 0.85, 1.6 );
    float leaf = smoothstep( 0.5, 0.62, c.g / max( c.r, 1e-3 ) ) * smoothstep( 3.0, 6.0, c.g / max( c.b, 1e-3 ) );
    c = mix( c, luma * vec3( 1.14, 1.0, 0.48 ), lamps * 0.8 * leaf * amber );
    return mix( c, moonlit, night * 0.6 * ( 1.0 - lamplit ) * ( 1.0 - blue ) );
  }
`;
