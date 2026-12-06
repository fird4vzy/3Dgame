/**
 * Shoot the same places at different hours of the day.
 *
 * The day walks the sky through four moods — day, golden hour, blue hour,
 * night — and how far the planet is lit picks which day. A change that
 * flatters noon can ruin the night, so a lighting change gets judged across
 * the clock, from the same spots: toward the mountain (and the setting sun),
 * away from it, and down a lit street.
 *
 * Writes <hour>-<view>.png for each and day-sheet.png, every shot on one
 * page, and prints the frame time and the shader-program count at each: the
 * count must not move with the hour (no light is ever added).
 *
 * Usage:  npm run dev
 *         node tools/shoot-day.mjs [outputDir] [hours] [--lit=none|awake|all] [--quality=low|medium|high]
 *                                  [--weather=clear|cloudy|rain|mist] [--hud]
 *         hours: comma-separated, e.g. 10.5,17.3,23   (default: a whole day)
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALL, AWAKE, openGame } from './lib/game.mjs';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const [out = 'shots-day', hoursArg] = args.filter((a) => !a.startsWith('--'));
const hours = (hoursArg ?? '7,10.5,13,16.3,17.3,18.1,18.6,19.3,22,1,5.2,5.8').split(',').map(Number);
const LIT = { none: [], awake: AWAKE, all: ALL };
const lit = LIT[flags.lit ?? 'awake'];
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await openGame(page, { quality: flags.quality ?? null, hideUi: !('hud' in flags) });

await page.evaluate((lit) => {
  const s = window.__lumenpost.scene;
  s.illumination.reset();
  s.illumination.restore(lit);
}, lit);

/**
 * Stand at a district (or offset from it), facing the mountain (or a turn
 * from it). Pitch in degrees, positive looks up.
 */
async function standAt(districtId, latOffset, lonOffset, yawDeg, pitchDeg) {
  await page.evaluate(
    ({ districtId, latOffset, lonOffset, yawDeg, pitchDeg }) => {
      const s = window.__lumenpost.scene;
      const def = s.districts.all.find((d) => d.def.id === districtId).def;
      const lat = ((def.centre.lat + latOffset) * Math.PI) / 180;
      const lon = ((def.centre.lon + lonOffset) * Math.PI) / 180;
      const V = s.player.object3D.position.constructor;
      const up = new V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).normalize();
      const pos = up.clone().multiplyScalar(s.terrain.heightAt(up) + 0.3);
      s.controller.teleport(pos, s.environment.landmarkDirection.clone().projectOnPlane(up).normalize());
      const forward = s.environment.landmarkDirection.clone().projectOnPlane(up).normalize();
      forward.applyAxisAngle(up, (-yawDeg * Math.PI) / 180);
      s.rig.reset(pos, forward);
      s.rig.pitch = (pitchDeg * Math.PI) / 180;
    },
    { districtId, latOffset, lonOffset, yawDeg, pitchDeg },
  );
  await page.waitForTimeout(1400);
}

async function frameTime() {
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const times = [];
        let last = performance.now();
        function tick(now) {
          times.push(now - last);
          last = now;
          if (times.length < 70) requestAnimationFrame(tick);
          else resolve(times.slice(10).reduce((a, b) => a + b, 0) / (times.length - 10));
        }
        requestAnimationFrame(tick);
      }),
  );
}

// [name, district, dLat, dLon, yaw from the mountain (positive: to its right), pitch]
const views = [
  ['mountain', 'landing', -2, 1.5, 0, 5],
  ['away', 'landing', -2, 1.5, 180, 3],
  ['street', 'landing', 1, -1, 120, -2],
];

const sheet = [];
for (const hour of hours) {
  await page.evaluate(
    ({ hour, weather }) => {
      const s = window.__lumenpost.scene;
      s.clock.hold(hour);
      s.weather.hold(weather);
    },
    { hour, weather: flags.weather ?? 'clear' },
  );
  for (const [name, ...where] of views) {
    await standAt(...where);
    const ms = await frameTime();
    const info = await page.evaluate(() => {
      const s = window.__lumenpost.scene;
      return {
        programs: s.renderer.renderer.info.programs.length,
        height: s.environment.sunHeight,
        night: s.environment.night,
      };
    });
    const label = `${String(hour).padStart(4, '0')}-${name}`;
    const png = await page.screenshot({ path: join(out, `${label}.png`) });
    sheet.push({ hour, name, png: png.toString('base64') });
    console.log(
      `${String(hour).padEnd(5)} ${name.padEnd(9)} ${ms.toFixed(1)} ms  (${(1000 / ms).toFixed(0)} fps)  ` +
        `programs ${info.programs}  sun ${(Math.asin(info.height) * 57.3).toFixed(1)}°  night ${info.night.toFixed(2)}`,
    );
  }
}

// Every shot on one page: rows are hours, columns are views.
const sheetPage = await browser.newPage({ viewport: { width: 1500, height: 300 } });
const rows = hours
  .map(
    (hour) =>
      `<div class="row"><div class="h">${hour}</div>${views
        .map(([name]) => {
          const shot = sheet.find((s) => s.hour === hour && s.name === name);
          return `<img src="data:image/png;base64,${shot.png}">`;
        })
        .join('')}</div>`,
  )
  .join('');
await sheetPage.setContent(
  `<style>body{margin:0;background:#111;color:#eee;font:16px sans-serif}
  .row{display:flex;align-items:center;gap:4px;margin:4px}
  .h{width:44px;text-align:right;padding-right:6px}
  img{width:480px;height:270px}</style>${rows}`,
);
await sheetPage.screenshot({ path: join(out, 'day-sheet.png'), fullPage: true });
writeFileSync(join(out, 'hours.txt'), hours.join('\n'));
await browser.close();
