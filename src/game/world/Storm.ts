/**
 * Thunder in heavy rain (docs/41).
 *
 * Only in a real downpour: a shower stays a shower. Every half a minute or
 * so a strike somewhere: the sky flickers two or three times in a quarter of
 * a second, and the thunder follows after as many seconds as the strike was
 * far, louder and sharper the nearer it was. No bolt is drawn; the light is
 * the strike, which is what is seen of most of them.
 */

/** Rain this heavy, and harder, has thunder in it. */
export const STORM_RAIN = 0.75;

export interface StormBeat {
  /** How bright a flash to start this frame, 0 for none. */
  flash: number;
  /** Set on the frame the thunder arrives: how far the strike was, 0 near to 1 far. */
  thunder: number | null;
}

export class Storm {
  private clock: number;
  private elapsed = 0;
  private flicker: Array<{ at: number; strength: number }> = [];
  private thunderAt = -1;
  private distance = 0;

  constructor(private readonly rng: () => number = Math.random) {
    // Not the moment the rain gets heavy: the first strike takes a while.
    this.clock = 10 + rng() * 12;
  }

  update(dt: number, rain: number): StormBeat {
    this.elapsed += dt;
    const beat: StormBeat = { flash: 0, thunder: null };

    if (rain >= STORM_RAIN) {
      this.clock -= dt;
      if (this.clock <= 0) {
        this.clock = 14 + this.rng() * 30;
        this.strike();
      }
    } else {
      // Rain easing off puts the next strike well away again.
      this.clock = Math.max(this.clock, 8);
    }

    // The flickers whose moment has come.
    while (this.flicker.length > 0 && this.flicker[0]!.at <= this.elapsed) {
      beat.flash = Math.max(beat.flash, this.flicker.shift()!.strength);
    }
    if (this.thunderAt >= 0 && this.elapsed >= this.thunderAt) {
      beat.thunder = this.distance;
      this.thunderAt = -1;
    }
    return beat;
  }

  private strike(): void {
    const far = this.rng();
    const near = 1 - far * 0.55;
    const t = this.elapsed;
    // Two or three flickers, the second the weakest: a strike is not one flash.
    this.flicker = [
      { at: t, strength: near },
      { at: t + 0.1, strength: near * 0.45 },
      ...(this.rng() < 0.6 ? [{ at: t + 0.23, strength: near * 0.8 }] : []),
    ];
    this.distance = far;
    // Sound is slow: about a second for every third of a kilometre.
    this.thunderAt = t + 0.6 + far * 3.2;
  }
}
