import { describe, it, expect } from 'vitest';
import { TRANSITION_HOURS, WEATHER, Weather, type WeatherKind } from '../../src/game/world/Weather';
import { secondsPerHour } from '../../src/game/world/DayCycle';
import { migrate } from '../../src/engine/save/migrations';
import { SAVE_VERSION, createDefaultSave } from '../../src/engine/save/schema';
import { clockLabel } from '../../src/ui/hud/DayDial';

/** Walk a forecast through `days` days in game-hour steps, noting the kind at each. */
function forecast(seed: number, days: number, step = 0.05): Array<{ time: number; hour: number; kind: WeatherKind }> {
  const weather = new Weather(seed);
  weather.reset(9, seed);
  const log: Array<{ time: number; hour: number; kind: WeatherKind }> = [];
  for (let t = 9; t < 9 + days * 24; t += step) {
    weather.update(t % 24);
    log.push({ time: t, hour: t % 24, kind: weather.current });
  }
  return log;
}

describe('the weather', () => {
  it('opens every run fair, and fair until early afternoon', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const log = forecast(seed, 1);
      const morning = log.filter((entry) => entry.time < 13);
      expect(morning.every((entry) => entry.kind === 'clear')).toBe(true);
    }
  });

  it('rains about a tenth of the time, never most of it', () => {
    let rain = 0;
    let total = 0;
    for (let seed = 1; seed <= 30; seed++) {
      for (const entry of forecast(seed, 6)) {
        const pace = secondsPerHour(entry.hour);
        total += pace;
        if (entry.kind === 'rain') rain += pace;
      }
    }
    expect(rain / total).toBeGreaterThan(0.03);
    expect(rain / total).toBeLessThan(0.2);
  });

  it('only forms mist before dawn', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const log = forecast(seed, 5);
      for (let i = 1; i < log.length; i++) {
        if (log[i]!.kind === 'mist' && log[i - 1]!.kind !== 'mist') {
          expect(log[i]!.hour).toBeGreaterThanOrEqual(1);
          expect(log[i]!.hour).toBeLessThan(5.1);
        }
      }
    }
  });

  it('changes over half an hour, never in a jump', () => {
    const weather = new Weather(7);
    weather.reset(9, 7);
    weather.hold('clear');
    weather.release();
    // Force a change: clear up to rain by holding, then let the forecast run from a set state.
    let worst = 0;
    let hour = 9;
    let last = { ...weather.state };
    for (let i = 0; i < 24 * 40 * 3; i++) {
      hour = (hour + 1 / 40) % 24;
      weather.update(hour);
      const s = weather.state;
      worst = Math.max(worst, Math.abs(s.cloud - last.cloud), Math.abs(s.rain - last.rain), Math.abs(s.mist - last.mist));
      last = { ...s };
    }
    // A fortieth of an hour is a twentieth of the half-hour change.
    expect(worst).toBeLessThanOrEqual(1 / (40 * TRANSITION_HOURS) + 1e-9);
  });

  it('keeps the evenings clear once the festival is on', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const weather = new Weather(seed);
      weather.reset(9, seed);
      weather.setFestival(true);
      let hour = 9;
      for (let i = 0; i < 24 * 20 * 4; i++) {
        hour = (hour + 1 / 20) % 24;
        weather.update(hour);
        // A spell that began in the afternoon may run on a little; by night it is fair.
        if (hour >= 20 || hour < 3) expect(weather.current === 'rain' && weather.state.rain > 0.99).toBe(false);
      }
    }
  });

  it('clears for the last delivery, over its half hour', () => {
    const weather = new Weather(3);
    weather.reset(12, 3);
    weather.hold('rain');
    weather.release();
    weather.clearUp();
    let hour = 12;
    for (let i = 0; i < 40; i++) weather.update((hour += 1 / 40));
    expect(weather.state.rain).toBeLessThan(0.15);
    expect(weather.current).toBe('clear');
  });

  it('switched off, it clears and stays clear', () => {
    const weather = new Weather(11);
    weather.reset(9, 11);
    weather.hold('rain');
    weather.release();
    weather.setEnabled(false);
    let hour = 9;
    for (let i = 0; i < 24 * 20 * 2; i++) weather.update((hour = (hour + 1 / 20) % 24));
    expect(weather.state.rain).toBe(0);
    expect(weather.state.cloud).toBe(0);
  });

  it('wets the ground quickly and dries it slowly', () => {
    const weather = new Weather(5);
    weather.reset(12, 5);
    weather.hold('rain');
    expect(weather.state.wet).toBe(1);
    weather.release();
    weather.setEnabled(false);
    let hour = 12;
    for (let i = 0; i < 20; i++) weather.update((hour += 0.05));
    // One hour on: the rain has stopped, the ground is still damp.
    expect(weather.state.rain).toBeLessThan(0.02);
    expect(weather.state.wet).toBeGreaterThan(0.4);
  });

  it('describes every kind with values in range', () => {
    for (const kind of Object.keys(WEATHER) as WeatherKind[]) {
      for (const value of Object.values(WEATHER[kind])) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('the hour is kept', () => {
  it('has kept the hour since version 4, with no hour in a new save', () => {
    // Version 5 added the choice of language (docs/39); the hour is unchanged.
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(4);
    expect(createDefaultSave().progress.hour).toBeNull();
  });

  it('brings a version 3 save forward to an opening in the morning', () => {
    const result = migrate({ schemaVersion: 3, progress: { completedContracts: ['a'] } });
    expect(result.save.schemaVersion).toBe(SAVE_VERSION);
    expect(result.save.progress.hour).toBeNull();
    expect(result.save.progress.completedContracts).toEqual(['a']);
  });

  it('keeps a saved hour and refuses a broken one', () => {
    expect(migrate({ schemaVersion: 4, progress: { hour: 21.5 } }).save.progress.hour).toBe(21.5);
    expect(migrate({ schemaVersion: 4, progress: { hour: 30 } }).save.progress.hour).toBeNull();
    expect(migrate({ schemaVersion: 4, progress: { hour: 'late' } }).save.progress.hour).toBeNull();
  });

  it('shows the hour in ten-minute steps', () => {
    expect(clockLabel(9)).toBe('09:00');
    expect(clockLabel(17.3)).toBe('17:10');
    expect(clockLabel(23.999)).toBe('23:50');
    expect(clockLabel(24.2)).toBe('00:10');
  });
});
