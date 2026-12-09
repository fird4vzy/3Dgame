import type { GeoPoint } from './content';

/**
 * Where the planet's small lives are (docs/40). Data, like the stamps: a new
 * pond is an entry here.
 */

/** A stretch of shallow water with koi in it and frogs on its bank. */
export interface PondDef {
  id: string;
  /**
   * The middle of the water. Found by scanning the planet for water at least
   * 0.4 m deep with two metres of it all round and a bank within five, which
   * is rarer than it sounds: the shores mostly shelve straight into the deep.
   * `tests/unit/wildlife.test.ts` checks each is still such a place.
   */
  at: GeoPoint;
  koi: number;
  frogs: number;
}

export const PONDS: PondDef[] = [
  // Tidebreak's lagoon, along the shore from the gate in the sea: eight
  // metres clear of its legs, which the koi would otherwise swim through.
  { id: 'pond_tidebreak', at: { lat: -59.16, lon: -94.2 }, koi: 5, frogs: 3 },
  // Below the Coil's springs.
  { id: 'pond_coil', at: { lat: -3.83, lon: 157.27 }, koi: 4, frogs: 3 },
  // On the far side of Bramblewood from the shrine.
  { id: 'pond_bramblewood', at: { lat: 3.45, lon: 120.33 }, koi: 4, frogs: 3 },
  // Out in the wild ground south of the Landing, the nearest water to it.
  { id: 'pond_south', at: { lat: 6.5, lon: 15.98 }, koi: 4, frogs: 2 },
];

/**
 * Gulls wheeling over the sea off Tidebreak, round the gate in the water
 * (docs/42). Centred just beyond it, so the circle crosses the shore and they
 * pass over whoever is standing there: further out, from the beach they were
 * specks.
 */
export const GULLS = { count: 4, beyondGate: 3 } as const;

/** Places in each district where butterflies keep, and how many at each. */
export const BUTTERFLY_GARDENS_PER_DISTRICT = 2;
export const BUTTERFLIES_PER_GARDEN = 3;
