import * as THREE from 'three';
import { hoursAhead } from './DayCycle';

/**
 * Weather: fair days, clouding over, a shower now and then, and mist that
 * lies in the valley before dawn.
 *
 * It is a forecast laid out in game hours, so it keeps to the day: a shower
 * lasts an hour or two of the clock, mist forms in the small hours and lifts
 * in the morning. Kinds blend into each other over half an hour, so the sky
 * clouds over rather than switching. Nothing here draws anything: the sky,
 * the rain and the sound each read the state.
 *
 * Kept gentle on purpose. Rain is perhaps a tenth of the time, the first
 * morning of a run is always fair, and once every district is lit the
 * evenings are kept clear for the festival.
 */
export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'mist';

/** What the sky is doing, each 0..1, blended between kinds. */
export interface WeatherState {
  /** How overcast: the cloud deck, the light gone grey. */
  cloud: number;
  /** How hard it is raining. */
  rain: number;
  /** Low mist and haze. */
  mist: number;
  /** How wet the ground is: follows the rain up quickly and dries slowly. */
  wet: number;
}

export const WEATHER: Readonly<Record<WeatherKind, Readonly<Omit<WeatherState, 'wet'>>>> = {
  clear: { cloud: 0, rain: 0, mist: 0 },
  cloudy: { cloud: 0.72, rain: 0, mist: 0.12 },
  rain: { cloud: 1, rain: 1, mist: 0.3 },
  mist: { cloud: 0.3, rain: 0, mist: 1 },
};

/** How long each kind lasts, in game hours, and what may come next (weights). */
const SPELLS: Readonly<
  Record<WeatherKind, { hours: readonly [number, number]; next: ReadonlyArray<readonly [WeatherKind, number]> }>
> = {
  clear: { hours: [3, 7], next: [['cloudy', 0.6], ['clear', 0.4]] },
  cloudy: { hours: [1, 2.5], next: [['rain', 0.5], ['clear', 0.5]] },
  rain: { hours: [0.8, 2], next: [['cloudy', 0.6], ['clear', 0.4]] },
  mist: { hours: [2.5, 4], next: [['clear', 1]] },
};

/** Game hours a change of weather takes. */
export const TRANSITION_HOURS = 0.5;
/** Mist only forms in these hours, before dawn. */
const MIST_HOURS: readonly [number, number] = [1, 5];
/** The first fair spell of a run lasts at least until this hour. */
const FIRST_FAIR_UNTIL = 13;

/** A small seeded generator, so a forecast can be replayed in a test. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `value` moved toward `target` by at most `step`. */
function toward(value: number, target: number, step: number): number {
  return value < target ? Math.min(target, value + step) : Math.max(target, value - step);
}

function inHours(hour: number, [from, to]: readonly [number, number]): boolean {
  return hoursAhead(from, hour) < hoursAhead(from, to);
}

export class Weather {
  /** The blended state, read by the sky, the rain and the sound. */
  readonly state: WeatherState = { cloud: 0, rain: 0, mist: 0, wet: 0 };

  private kind: WeatherKind = 'clear';
  /** Game hours left in the current spell. */
  private left = 0;
  private lastHour: number | null = null;
  private enabled = true;
  private held = false;
  /** Once every district is lit, the evenings are kept clear. */
  private festival = false;
  private random: () => number;

  constructor(seed = Math.floor(Math.random() * 2 ** 31)) {
    this.random = seeded(seed);
  }

  get current(): WeatherKind {
    return this.kind;
  }

  /** Begin a run: fair, and fair until early afternoon at least. */
  reset(hour: number, seed?: number): void {
    if (seed !== undefined) this.random = seeded(seed);
    this.kind = 'clear';
    this.left = Math.max(this.span('clear'), hoursAhead(hour, FIRST_FAIR_UNTIL));
    this.lastHour = hour;
    this.held = false;
    this.festival = false;
    this.settle();
  }

  /** Weather on or off (Settings). Off, it clears and stays clear. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /** Every district lit: from now on the evenings are kept for the festival. */
  setFestival(on: boolean): void {
    this.festival = on;
  }

  /** Clear the sky now, as the last delivery does; the change still takes its half hour. */
  clearUp(hours = 6): void {
    this.kind = 'clear';
    this.left = hours;
  }

  /** Stop at a kind of weather, fully set, whatever the forecast says. For tools and tests. */
  hold(kind: WeatherKind): void {
    this.held = true;
    this.kind = kind;
    this.settle();
    this.state.wet = kind === 'rain' ? 1 : 0;
  }

  /** Back to the forecast after `hold`. */
  release(): void {
    this.held = false;
  }

  /**
   * Bring a kind of weather in over the usual half hour and keep it for
   * `hours`, then let the forecast go on from there. For tools: a film.
   */
  forecast(kind: WeatherKind, hours = 2): void {
    this.held = false;
    this.kind = kind;
    this.left = hours;
  }

  /** Advance to the clock's hour. Hours, not seconds: the weather keeps to the day. */
  update(hour: number): void {
    const last = this.lastHour ?? hour;
    this.lastHour = hour;
    // A jump back (a new run, a load) is not weather passing.
    const passed = Math.min(hoursAhead(last, hour), 12);
    if (passed <= 0) return;
    if (this.held) return;

    if (this.enabled) {
      this.left -= passed;
      if (this.left <= 0) this.next(hour);
    }
    // A whole change takes exactly the half hour, at an even pace.
    const target = this.enabled ? WEATHER[this.kind] : WEATHER.clear;
    const step = passed / TRANSITION_HOURS;
    const s = this.state;
    s.cloud = toward(s.cloud, target.cloud, step);
    s.rain = toward(s.rain, target.rain, step);
    s.mist = toward(s.mist, target.mist, step);
    // Wet in a third of an hour of rain; dry over two and a half.
    if (s.rain > s.wet) s.wet = Math.min(s.rain, s.wet + passed / 0.35);
    else s.wet = Math.max(s.rain, s.wet - passed / 2.5);
  }

  private next(hour: number): void {
    const evening = inHours(hour, [16, 4]);
    let options = SPELLS[this.kind].next;
    if (this.kind === 'clear' && inHours(hour, MIST_HOURS) && this.random() < 0.5) {
      this.kind = 'mist';
      this.left = this.span('mist');
      return;
    }
    if (this.festival && evening) options = [['clear', 1]];
    const total = options.reduce((sum, [, weight]) => sum + weight, 0);
    let pick = this.random() * total;
    let chosen: WeatherKind = 'clear';
    for (const [kind, weight] of options) {
      pick -= weight;
      if (pick <= 0) {
        chosen = kind;
        break;
      }
    }
    this.kind = chosen;
    this.left = this.span(chosen);
  }

  private span(kind: WeatherKind): number {
    const [lo, hi] = SPELLS[kind].hours;
    return THREE.MathUtils.lerp(lo, hi, this.random());
  }

  /** Jump the blend to the current kind. */
  private settle(): void {
    const target = WEATHER[this.kind];
    this.state.cloud = target.cloud;
    this.state.rain = target.rain;
    this.state.mist = target.mist;
  }
}
