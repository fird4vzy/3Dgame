import * as THREE from 'three';

/**
 * The day: what hour it is, how fast the hours go, and where the sun and the
 * moon stand at each of them.
 *
 * A day is about sixteen minutes of play. The hours are not all the same
 * length: the afternoon is long, the evening longer still so the golden hour
 * has time to be looked at, and the small hours go quickly, so the night is
 * about five minutes of lamplight and stars and never a chore.
 *
 * Directions here are in the sky's own frame, the one `Environment` carries
 * with her (docs/30): x along the ground toward the mountain, y up, z to the
 * mountain's right as she faces it.
 */

/** The sun is on the horizon at these hours. */
export const SUNRISE = 6;
export const SUNSET = 18;

/**
 * A run begins mid-morning, with the sun behind her left shoulder as she
 * faces the mountain: the postmaster, his office and Fuji all in the light.
 */
export const START_HOUR = 9;

/** Held here when the day is told not to turn (Settings), during the day. */
export const STILL_HOUR = 10.5;

/**
 * The festival's evening: the sun a hand's width above the horizon, beside
 * the mountain, at the height of the golden hour. The last delivery hurries
 * the day on to it.
 */
export const FESTIVAL_HOUR = 17.3;

/**
 * Real seconds an hour takes, from the hour each pace begins. The evening is
 * slowest, so the golden hour lasts; the small hours fastest.
 */
const PACE: ReadonlyArray<readonly [from: number, secondsPerHour: number]> = [
  [0, 28],
  [4, 40],
  [7, 42],
  [16, 66],
  [19.5, 28],
];

/** How high the sun climbs, and where it stands at noon: well round to the mountain's left. */
const NOON_ELEVATION = THREE.MathUtils.degToRad(56);
const NOON_AZIMUTH = -1.2;

/**
 * The moon keeps a lower arc of its own, up from half past six until half
 * past five and highest at midnight up and to the left of the mountain:
 * the old picture of the two of them.
 */
const MOONRISE = 18.5;
const MOON_HOURS_UP = 11;
const MOON_ELEVATION = THREE.MathUtils.degToRad(27);
const MOON_AZIMUTH = -0.42;

/**
 * Below this height (sine of the sun's elevation) the light that casts
 * shadows is the moon's; above it, the sun's. Both are dark there, so the
 * light can change hands without a jump.
 */
export const LIGHT_HANDOVER = -0.04;

/**
 * Below this height the clouds and the mountain take their light from the
 * moon. The sky is flat there (blue hour), and `skyLightStrength` flattens
 * the shading to nothing at the handover, so nothing turns over.
 */
export const SKY_HANDOVER = -0.1;

/** Hours from `from` forward to `to`, 0 to 24. */
export function hoursAhead(from: number, to: number): number {
  return (((to - from) % 24) + 24) % 24;
}

function wrap(hour: number): number {
  return ((hour % 24) + 24) % 24;
}

/** Real seconds the hour that contains `hour` lasts. */
export function secondsPerHour(hour: number): number {
  const h = wrap(hour);
  let pace = PACE[0]![1];
  for (const [from, seconds] of PACE) if (h >= from) pace = seconds;
  return pace;
}

/** Real seconds a whole day lasts. */
export function dayLength(): number {
  let total = 0;
  for (let i = 0; i < PACE.length; i++) {
    const [from, seconds] = PACE[i]!;
    const to = PACE[i + 1]?.[0] ?? 24;
    total += (to - from) * seconds;
  }
  return total;
}

/**
 * A point on a great circle through the sky: on the horizon at `phi` = 0
 * (rising) and π (setting), highest at π/2, standing at `azimuth` there.
 */
function onArc(phi: number, azimuth: number, elevation: number, out: THREE.Vector3): THREE.Vector3 {
  const rise = azimuth - Math.PI / 2;
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const flat = Math.cos(elevation);
  return out
    .set(
      c * Math.cos(rise) + s * flat * Math.cos(azimuth),
      s * Math.sin(elevation),
      c * Math.sin(rise) + s * flat * Math.sin(azimuth),
    )
    .normalize();
}

/** Toward the sun at `hour`, in the sky's frame. Below the horizon at night. */
export function sunDirection(hour: number, out = new THREE.Vector3()): THREE.Vector3 {
  const sinceRise = hoursAhead(SUNRISE, hour);
  return onArc((sinceRise / (SUNSET - SUNRISE)) * Math.PI, NOON_AZIMUTH, NOON_ELEVATION, out);
}

/** Toward the moon at `hour`, in the sky's frame. */
export function moonDirection(hour: number, out = new THREE.Vector3()): THREE.Vector3 {
  const sinceRise = hoursAhead(MOONRISE, hour);
  const phi =
    sinceRise < MOON_HOURS_UP
      ? (sinceRise / MOON_HOURS_UP) * Math.PI
      : Math.PI + ((sinceRise - MOON_HOURS_UP) / (24 - MOON_HOURS_UP)) * Math.PI;
  return onArc(phi, MOON_AZIMUTH, MOON_ELEVATION, out);
}

/** How much of the sun's full light reaches the ground, by the sine of its elevation. */
export function sunlight(sunHeight: number): number {
  return THREE.MathUtils.smoothstep(sunHeight, -0.035, 0.06);
}

/** How much of the moon's: it waits for the dark, and for the moon to be up. */
export function moonlight(sunHeight: number, moonHeight: number): number {
  return (
    (1 - THREE.MathUtils.smoothstep(sunHeight, -0.2, -0.05)) * THREE.MathUtils.smoothstep(moonHeight, -0.02, 0.15)
  );
}

/**
 * How strongly the clouds and the mountain are lit from one side: full by
 * day and by moonlight, nothing at the blue-hour handover between them.
 */
export function skyLightStrength(sunHeight: number, moonHeight: number): number {
  if (sunHeight > SKY_HANDOVER) return THREE.MathUtils.smoothstep(sunHeight, SKY_HANDOVER, 0);
  return (
    THREE.MathUtils.smoothstep(-sunHeight, -SKY_HANDOVER, 0.22) * THREE.MathUtils.smoothstep(moonHeight, -0.05, 0.1)
  );
}

/** 0 by day, 1 once it is dark enough for stars. */
export function starlight(sunHeight: number): number {
  return 1 - THREE.MathUtils.smoothstep(sunHeight, -0.25, -0.05);
}

/** From noon round to half past three in the morning: the half of the day a festival can have. */
function eveningSide(hour: number): boolean {
  const h = wrap(hour);
  return h >= 12 || h < 3.5;
}

/**
 * Whether it is evening enough for the festival's fireworks: from the height
 * of the golden hour until the small hours. The dawn is left quiet.
 */
export function isFestivalNight(sunHeight: number, hour: number): boolean {
  return sunHeight < 0.17 && eveningSide(hour);
}

/** The residents start letting lanterns go a little earlier, while it is still gold. */
export function isLanternHour(sunHeight: number, hour: number): boolean {
  return sunHeight < 0.25 && eveningSide(hour);
}

interface Hurry {
  from: number;
  /** Unwrapped: always ahead of `from`. */
  to: number;
  elapsed: number;
  seconds: number;
}

/**
 * The hour, and how it moves.
 *
 * It turns at the day's pace; it can be hurried forward to an hour (the
 * festival's evening, which the last delivery runs the day on to); and it can
 * be told to stand still, at whatever hour the scene says the world should
 * keep when it does not turn.
 */
export class DayClock {
  /** How many times faster than the day's pace the hours go. For tools: a time-lapse. */
  speed = 1;
  private value = START_HOUR;
  private turning = true;
  private still = STILL_HOUR;
  private hurry: Hurry | null = null;

  get hour(): number {
    return this.value;
  }

  get isTurning(): boolean {
    return this.turning;
  }

  get isHurrying(): boolean {
    return this.hurry !== null;
  }

  /** Jump to an hour, no transition. For a new run, a load, and tools. */
  set(hour: number): void {
    this.value = wrap(hour);
    this.hurry = null;
  }

  /**
   * Let the day turn, or hold it. Held during the day, it stays where it is;
   * held at night, it hurries on to the morning and stays there.
   */
  setTurning(turning: boolean, instant = false): void {
    if (turning === this.turning) return;
    this.turning = turning;
    if (turning) return;
    const daylight = this.value >= 7 && this.value < 16;
    if (daylight && this.still === STILL_HOUR) this.still = this.value;
    if (instant) this.set(this.still);
  }

  /**
   * The hour a held day keeps. Defaults to mid-morning; the scene asks for
   * the festival's evening once every district is lit.
   */
  setStill(hour: number, instant = false): void {
    this.still = wrap(hour);
    if (!this.turning && instant) this.set(this.still);
  }

  /**
   * Run the hours forward to `hour`, quickly, the way a film shows a day
   * passing: a few seconds for a few hours, eased in and out.
   */
  hurryTo(hour: number, seconds?: number): void {
    const ahead = hoursAhead(this.value, hour);
    if (ahead < 1e-3) return;
    this.hurry = {
      from: this.value,
      to: this.value + ahead,
      elapsed: 0,
      seconds: seconds ?? THREE.MathUtils.clamp(2.5 + ahead * 0.8, 3, 11),
    };
  }

  update(dt: number): void {
    const hurry = this.hurry;
    if (hurry) {
      hurry.elapsed += dt;
      const t = Math.min(1, hurry.elapsed / hurry.seconds);
      this.value = wrap(hurry.from + (hurry.to - hurry.from) * t * t * (3 - 2 * t));
      if (t >= 1) this.hurry = null;
      return;
    }
    if (this.turning) {
      this.value = wrap(this.value + (dt * this.speed) / secondsPerHour(this.value));
    } else if (hoursAhead(this.value, this.still) > 1e-3 && hoursAhead(this.still, this.value) > 1e-3) {
      this.hurryTo(this.still);
    }
  }

  /** Stop at `hour` and stay there, whatever the settings say. For tools and tests. */
  hold(hour: number): void {
    this.turning = false;
    this.still = wrap(hour);
    this.set(hour);
  }

  /** Back to the morning of a new run. */
  reset(): void {
    this.hurry = null;
    this.still = STILL_HOUR;
    this.value = this.turning ? START_HOUR : STILL_HOUR;
  }
}
