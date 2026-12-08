import { describe, it, expect } from 'vitest';
import { STORM_RAIN, Storm } from '../../src/game/world/Storm';

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

describe('thunder in heavy rain (docs/41)', () => {
  it('keeps a shower a shower', () => {
    const storm = new Storm(seeded(3));
    for (let t = 0; t < 300; t += 0.05) {
      const beat = storm.update(0.05, STORM_RAIN - 0.05);
      expect(beat.flash).toBe(0);
      expect(beat.thunder).toBeNull();
    }
  });

  it('flickers two or three times a strike, and the thunder follows after as long as it was far', () => {
    const storm = new Storm(seeded(11));
    const flashes: number[] = [];
    const thunder: Array<{ at: number; distance: number }> = [];
    let t = 0;
    for (; t < 400; t += 0.02) {
      const beat = storm.update(0.02, 1);
      if (beat.flash > 0) flashes.push(t);
      if (beat.thunder !== null) thunder.push({ at: t, distance: beat.thunder });
    }
    // Every 14 to 44 seconds, after a quiet first ten.
    expect(thunder.length).toBeGreaterThanOrEqual(8);
    expect(thunder.length).toBeLessThanOrEqual(30);
    expect(flashes[0]!).toBeGreaterThan(9.9);
    for (const { at, distance } of thunder) {
      // The strike's first flicker came before it, by the time sound takes.
      const strike = flashes.filter((f) => f <= at).pop()!;
      const first = flashes.filter((f) => f <= at && f > at - 4.2)[0]!;
      expect(at - first).toBeGreaterThanOrEqual(0.55 + distance * 3.2 - 0.3);
      expect(at - first).toBeLessThanOrEqual(0.6 + distance * 3.2 + 0.1);
      const burst = flashes.filter((f) => f >= first && f <= first + 0.3);
      expect(burst.length).toBeGreaterThanOrEqual(2);
      expect(burst.length).toBeLessThanOrEqual(3);
      expect(strike).toBeLessThanOrEqual(at);
    }
  });
});
