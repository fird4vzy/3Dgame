import type { EventBus } from '@core/events/EventBus';
import { SPELLS, spellById, type SpellId } from '../../data/spells';

/** Why a spell did not go off. */
export type SpellRefusal = 'unknown' | 'cooling' | 'busy' | 'heavy' | 'nowhere' | 'nothing';

/** One slot of the spell bar. */
export interface SpellSlot {
  id: SpellId;
  known: boolean;
  /** 1 just cast, 0 ready. */
  cooling: number;
  /** 1 just cast, 0 over. Always 0 for a spell with no duration. */
  active: number;
}

/**
 * Which spells she knows, which are cooling and which are holding.
 *
 * Rules only, like the journal: the scene asks whether a cast may happen —
 * the world has the last word on whether there is anywhere for a thread to
 * go or a parcel too heavy to float with — and draws what follows. Spells are
 * learned from the number of deliveries made, so nothing new is saved.
 */
export class SpellSystem {
  private readonly known = new Set<SpellId>();
  private readonly cooldowns = new Map<SpellId, number>();
  private readonly remaining = new Map<SpellId, number>();

  constructor(private readonly bus: EventBus) {
    this.learnFor(0, false);
  }

  knows(id: SpellId): boolean {
    return this.known.has(id);
  }

  /** True while a lasting spell holds. */
  isActive(id: SpellId): boolean {
    return (this.remaining.get(id) ?? 0) > 0;
  }

  /** Seconds left of a lasting spell. */
  timeLeft(id: SpellId): number {
    return this.remaining.get(id) ?? 0;
  }

  /**
   * The deliveries made so far; spells come with them. `announce` is false
   * when restoring a save, so an old game does not open on three cards.
   */
  setDeliveries(count: number, announce = true): void {
    this.learnFor(count, announce);
  }

  /**
   * Try to cast. `refuse` is the world's say: a reason the spell cannot go off
   * here and now, or null. Returns null on success, or why not.
   */
  cast(id: SpellId, refuse: (id: SpellId) => SpellRefusal | null = () => null): SpellRefusal | null {
    if (!this.known.has(id)) return this.fizzle(id, 'unknown');
    if ((this.cooldowns.get(id) ?? 0) > 0) return 'cooling';
    const reason = refuse(id);
    if (reason) return this.fizzle(id, reason);

    const spell = spellById(id);
    this.cooldowns.set(id, spell.cooldown);
    if (spell.duration > 0) this.remaining.set(id, spell.duration);
    this.bus.emit('spell:cast', { id });
    return null;
  }

  /** End a lasting spell early. */
  end(id: SpellId): void {
    if (!this.isActive(id)) return;
    this.remaining.set(id, 0);
    this.bus.emit('spell:ended', { id });
  }

  tick(dt: number): void {
    for (const [id, left] of this.cooldowns) {
      if (left > 0) this.cooldowns.set(id, Math.max(0, left - dt));
    }
    for (const [id, left] of this.remaining) {
      if (left <= 0) continue;
      const next = Math.max(0, left - dt);
      this.remaining.set(id, next);
      if (next === 0) this.bus.emit('spell:ended', { id });
    }
  }

  /** The spell bar, in order. */
  get slots(): SpellSlot[] {
    return SPELLS.map((spell) => ({
      id: spell.id,
      known: this.known.has(spell.id),
      cooling: spell.cooldown > 0 ? (this.cooldowns.get(spell.id) ?? 0) / spell.cooldown : 0,
      active: spell.duration > 0 ? (this.remaining.get(spell.id) ?? 0) / spell.duration : 0,
    }));
  }

  /** Back to the start of a run: only what every courier knows. */
  reset(): void {
    for (const id of this.remaining.keys()) this.end(id);
    this.known.clear();
    this.cooldowns.clear();
    this.remaining.clear();
    this.learnFor(0, false);
  }

  private learnFor(deliveries: number, announce: boolean): void {
    for (const spell of SPELLS) {
      if (spell.learnedAfter > deliveries || this.known.has(spell.id)) continue;
      this.known.add(spell.id);
      if (announce) {
        this.bus.emit('spell:learned', { id: spell.id, name: spell.name, note: spell.note, seal: spell.seal });
      }
    }
  }

  private fizzle(id: SpellId, reason: SpellRefusal): SpellRefusal {
    this.bus.emit('spell:fizzled', { id, reason });
    return reason;
  }
}
