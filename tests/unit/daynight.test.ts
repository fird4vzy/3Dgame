import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  DayClock,
  FESTIVAL_HOUR,
  LIGHT_HANDOVER,
  SKY_HANDOVER,
  START_HOUR,
  STILL_HOUR,
  dayLength,
  isFestivalNight,
  isLanternHour,
  moonDirection,
  moonlight,
  secondsPerHour,
  skyLightStrength,
  starlight,
  sunDirection,
  sunlight,
} from '../../src/game/world/DayCycle';

const deg = (radians: number): number => THREE.MathUtils.radToDeg(radians);
/** Elevation in degrees of a direction in the sky's frame (y up). */
const elevation = (v: THREE.Vector3): number => deg(Math.asin(v.y));
/** Bearing in degrees from the mountain (x), positive to its right (z). */
const bearing = (v: THREE.Vector3): number => deg(Math.atan2(v.z, v.x));

/** Real seconds from one hour to the next, at the day's pace. */
function realSeconds(from: number, to: number): number {
  let seconds = 0;
  const step = 1 / 600;
  for (let h = from; h < to; h += step) seconds += step * secondsPerHour(h);
  return seconds;
}

describe('the day', () => {
  it('lasts about sixteen minutes, with a night of about five', () => {
    expect(dayLength() / 60).toBeGreaterThan(14);
    expect(dayLength() / 60).toBeLessThan(18);

    let starry = 0;
    let golden = 0;
    const step = 1 / 120;
    for (let h = 0; h < 24; h += step) {
      const height = sunDirection(h).y;
      if (starlight(height) > 0.95) starry += step * secondsPerHour(h);
      if (h > 12 && height > 0 && height < 0.2) golden += step * secondsPerHour(h);
    }
    expect(starry / 60).toBeGreaterThan(3);
    expect(starry / 60).toBeLessThan(5.5);
    // The evening's golden hour, the sun under eleven degrees: a minute to look at it.
    expect(golden).toBeGreaterThan(55);
  });

  it('brings the first dusk five or six minutes into a run', () => {
    let hour = START_HOUR;
    let seconds = 0;
    while (sunDirection(hour).y > 0.2) {
      seconds += 1;
      hour += 1 / secondsPerHour(hour);
    }
    expect(seconds / 60).toBeGreaterThan(4.5);
    expect(seconds / 60).toBeLessThan(7.5);
  });

  it('gives the evening the slowest hours and the small hours the fastest', () => {
    const paces = Array.from({ length: 96 }, (_, i) => secondsPerHour(i / 4));
    expect(secondsPerHour(17.5)).toBe(Math.max(...paces));
    expect(secondsPerHour(1)).toBe(Math.min(...paces));
    // Four o'clock to dark: about four minutes of evening.
    expect(realSeconds(16, 20) / 60).toBeGreaterThan(3.5);
    expect(realSeconds(16, 20) / 60).toBeLessThan(4.5);
  });
});

describe('the sun', () => {
  it('rises at six and sets at six, on the horizon', () => {
    expect(elevation(sunDirection(6))).toBeCloseTo(0, 6);
    expect(elevation(sunDirection(18))).toBeCloseTo(0, 6);
    expect(elevation(sunDirection(0))).toBeLessThan(-40);
  });

  it('climbs to 56 degrees at noon, well round to the mountain’s left', () => {
    const noon = sunDirection(12);
    expect(elevation(noon)).toBeCloseTo(56, 4);
    expect(bearing(noon)).toBeLessThan(-55);
    expect(bearing(noon)).toBeGreaterThan(-80);
    for (let h = 6.5; h < 18; h += 0.5) expect(elevation(sunDirection(h))).toBeLessThanOrEqual(56.0001);
  });

  it('is behind her left shoulder when a run begins, facing the mountain', () => {
    const start = sunDirection(START_HOUR);
    expect(bearing(start)).toBeLessThan(-110);
    expect(elevation(start)).toBeGreaterThan(28);
    expect(elevation(start)).toBeLessThan(42);
  });

  it('goes down just to the right of the mountain, golden at the festival hour', () => {
    expect(bearing(sunDirection(18))).toBeGreaterThan(10);
    expect(bearing(sunDirection(18))).toBeLessThan(35);
    const festival = sunDirection(FESTIVAL_HOUR);
    expect(elevation(festival)).toBeGreaterThan(6);
    expect(elevation(festival)).toBeLessThan(11);
    expect(Math.abs(bearing(festival))).toBeLessThan(30);
  });
});

describe('the moon', () => {
  it('stands up and to the left of the mountain at midnight', () => {
    const midnight = moonDirection(0);
    expect(elevation(midnight)).toBeGreaterThan(20);
    expect(elevation(midnight)).toBeLessThan(30);
    expect(bearing(midnight)).toBeLessThan(-10);
    expect(bearing(midnight)).toBeGreaterThan(-40);
  });

  it('is up all night and down all day', () => {
    for (const h of [19, 21, 23, 1, 3, 5]) expect(moonDirection(h).y).toBeGreaterThan(0);
    for (const h of [7, 10, 13, 16]) expect(moonDirection(h).y).toBeLessThan(0);
  });
});

describe('the light changes hands without a jump', () => {
  it('has the sun and the moon both dark at the handover', () => {
    expect(sunlight(LIGHT_HANDOVER)).toBe(0);
    for (const moon of [-0.2, 0, 0.3, 0.8]) expect(moonlight(LIGHT_HANDOVER, moon)).toBe(0);
  });

  it('never steps the shadow-casting light, only ramps it', () => {
    const SUN = 2.4;
    const MOON = 0.8;
    const key = (hour: number): number => {
      const sun = sunDirection(hour).y;
      const moon = moonDirection(hour).y;
      return sun > LIGHT_HANDOVER ? SUN * sunlight(sun) : MOON * moonlight(sun, moon);
    };
    // A game-second apart is a sixtieth of a real second or less: a jump
    // would show here as a step, a ramp as a sliver.
    let worst = 0;
    const step = 1 / 3600;
    for (let h = 0; h < 24; h += step) worst = Math.max(worst, Math.abs(key(h + step) - key(h)));
    expect(worst).toBeLessThan(0.005);
  });

  it('turns nothing over in the sky where the clouds change their light', () => {
    for (const moon of [-0.1, 0.2, 0.6]) {
      expect(skyLightStrength(SKY_HANDOVER + 1e-6, moon)).toBeLessThan(1e-3);
      expect(skyLightStrength(SKY_HANDOVER - 1e-6, moon)).toBeLessThan(1e-3);
    }
    expect(skyLightStrength(0.5, -1)).toBe(1);
  });

  it('lets the stars out only once the sun is well down', () => {
    expect(starlight(sunDirection(12).y)).toBe(0);
    expect(starlight(sunDirection(18).y)).toBe(0);
    expect(starlight(sunDirection(23).y)).toBe(1);
  });
});

describe('the festival keeps the evenings', () => {
  const at = (hour: number): [number, number] => [sunDirection(hour).y, hour];
  it('fires from the golden hour into the small hours, and leaves the dawn quiet', () => {
    expect(isFestivalNight(...at(FESTIVAL_HOUR))).toBe(true);
    expect(isFestivalNight(...at(23))).toBe(true);
    expect(isFestivalNight(...at(2))).toBe(true);
    expect(isFestivalNight(...at(12))).toBe(false);
    expect(isFestivalNight(...at(15))).toBe(false);
    expect(isFestivalNight(...at(5.5))).toBe(false);
    expect(isLanternHour(...at(16.9))).toBe(true);
    expect(isLanternHour(...at(14))).toBe(false);
  });
});

describe('the clock', () => {
  it('turns at the day’s pace and through midnight', () => {
    const clock = new DayClock();
    expect(clock.hour).toBe(START_HOUR);
    for (let i = 0; i < secondsPerHour(START_HOUR) * 60; i++) clock.update(1 / 60);
    expect(clock.hour).toBeCloseTo(START_HOUR + 1, 2);
    clock.set(23.9);
    for (let i = 0; i < 60 * 10; i++) clock.update(1 / 60);
    expect(clock.hour).toBeGreaterThan(0.2);
    expect(clock.hour).toBeLessThan(1);
  });

  it('hurries forward to an hour, only forward, eased, and then turns on', () => {
    const clock = new DayClock();
    clock.set(12);
    clock.hurryTo(FESTIVAL_HOUR);
    expect(clock.isHurrying).toBe(true);
    let last = clock.hour;
    let seconds = 0;
    while (clock.isHurrying) {
      clock.update(1 / 60);
      seconds += 1 / 60;
      expect(clock.hour).toBeGreaterThanOrEqual(last - 1e-9);
      last = clock.hour;
    }
    expect(clock.hour).toBeCloseTo(FESTIVAL_HOUR, 6);
    expect(seconds).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(9);
    clock.update(1);
    expect(clock.hour).toBeGreaterThan(FESTIVAL_HOUR);
  });

  it('held by day stays put; held at night runs on to the morning and stays', () => {
    const day = new DayClock();
    day.set(11);
    day.setTurning(false);
    for (let i = 0; i < 600; i++) day.update(1 / 60);
    expect(day.hour).toBe(11);

    const night = new DayClock();
    night.set(23);
    night.setTurning(false);
    for (let i = 0; i < 60 * 15; i++) night.update(1 / 60);
    expect(night.hour).toBeCloseTo(STILL_HOUR, 6);
    for (let i = 0; i < 600; i++) night.update(1 / 60);
    expect(night.hour).toBeCloseTo(STILL_HOUR, 6);
  });

  it('held through the festival keeps the festival’s evening', () => {
    const clock = new DayClock();
    clock.setTurning(false, true);
    clock.setStill(FESTIVAL_HOUR);
    for (let i = 0; i < 60 * 15; i++) clock.update(1 / 60);
    expect(clock.hour).toBeCloseTo(FESTIVAL_HOUR, 6);
    clock.setTurning(true);
    clock.update(1);
    expect(clock.hour).toBeGreaterThan(FESTIVAL_HOUR);
  });

  it('starts a new run in the morning', () => {
    const clock = new DayClock();
    clock.set(22);
    clock.hurryTo(4);
    clock.reset();
    expect(clock.hour).toBe(START_HOUR);
    expect(clock.isHurrying).toBe(false);
  });
});
