/**
 * The courier's spells.
 *
 * Small, kind magic: none of it hurts anything. One shows the way, one makes
 * her light enough to reach a roof, and one does nothing useful at all, which
 * is the point of it. They are learned along the round, one more with each of
 * the first deliveries, so the count of finished contracts already in the save
 * is all that has to be stored.
 */
export type SpellId = 'thread' | 'feather' | 'meadow';

export interface SpellDef {
  id: SpellId;
  name: string;
  /** The seal on the card that announces it, and on its slot. */
  seal: string;
  /** What the card says when she learns it. */
  note: string;
  /** Who taught it, for the card. */
  from: string;
  /** Deliveries finished before she knows it. */
  learnedAfter: number;
  /** Seconds before it can be cast again. */
  cooldown: number;
  /** Seconds it lasts. Zero for a spell that is over once cast. */
  duration: number;
}

export const SPELLS: readonly SpellDef[] = [
  {
    id: 'thread',
    name: 'Lantern Thread',
    seal: '導',
    note: 'A line of light from the lantern to whoever is waiting.',
    from: 'Every courier knows this one.',
    learnedAfter: 0,
    cooldown: 1.5,
    duration: 7,
  },
  {
    id: 'feather',
    name: 'Featherstep',
    seal: '羽',
    note: 'For a little while she weighs what a feather does. Roofs are within reach.',
    from: 'Taught at the first door.',
    learnedAfter: 1,
    cooldown: 1,
    duration: 9,
  },
  {
    id: 'meadow',
    name: 'Meadow Wake',
    seal: '花',
    note: 'Flowers open wherever she stands. It is no use at all, and everyone loves it.',
    from: 'Taught at the second door.',
    learnedAfter: 2,
    cooldown: 2.5,
    duration: 0,
  },
];

export function spellById(id: SpellId): SpellDef {
  const spell = SPELLS.find((s) => s.id === id);
  if (!spell) throw new Error(`Unknown spell ${id}`);
  return spell;
}

/** What she weighs, and how she jumps, while Featherstep holds. */
export const FEATHER = {
  /** Share of gravity left. */
  gravity: 0.42,
  /** Jump speed multiplier. About 3.8 m against 1.2 m on foot. */
  jump: 1.15,
  /** The fastest she can fall, metres a second. */
  maxFall: 3.2,
  /** Air steering multiplier: a feather drifts where it is pushed. */
  airControl: 1.8,
} as const;

/** How a meadow is sown. */
export const MEADOW = {
  /** Metres from her feet to the edge of the bloom. */
  radius: 6,
  /**
   * Clumps per cast, and flowers in each. Flowers grow in clumps, not evenly
   * like pepper; a clump is what reads as a meadow from a few metres off.
   */
  clumps: 44,
  perClump: [7, 15] as const,
  /** Radius of a clump, metres. */
  clumpRadius: 0.8,
  /** Loose flowers between the clumps. */
  scattered: 80,
  /** Speed of the wave the flowers open in, metres a second. */
  waveSpeed: 7,
  /** Seconds a flower takes to open. */
  growTime: 0.5,
  /** Flowers kept on the planet; the oldest close to make room. */
  capacity: 3000,
} as const;
