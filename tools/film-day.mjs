/**
 * Film a day passing at the Landing: a time-lapse, for showing.
 *
 * The camera stands behind her facing the mountain and pans slowly either
 * side of it; the clock runs `--speed` times the day's pace from `--start`
 * for `--hours`; the weather is ordered along the way (cloud at half past
 * twelve, a shower after one, clear for the golden hour and the night, mist
 * before dawn). Every district is lit, so the festival's fireworks and
 * lanterns go up in the evening and the windows light.
 *
 * It records the game's own canvas (MediaRecorder, VP9, streamed to disk as
 * it goes), so the HUD is not in it, and writes an H.264 MP4 beside it that
 * plays on a phone.
 *
 * Usage:  npm run dev
 *         node tools/film-day.mjs <out.mp4> [--speed=20] [--start=6.5] [--hours=24] [--width=1280] [--height=720]
 */
import { chromium } from 'playwright';
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import ffmpeg from '@ffmpeg-installer/ffmpeg';
import { ALL, openGame } from './lib/game.mjs';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')));
const out = args.find((a) => !a.startsWith('--')) ?? 'day.mp4';
const speed = Number(flags.speed ?? 20);
const start = Number(flags.start ?? 6.5);
const hours = Number(flags.hours ?? 24);
const width = Number(flags.width ?? 1280);
const height = Number(flags.height ?? 720);
mkdirSync(dirname(out) || '.', { recursive: true });
const webm = out.replace(/\.mp4$/i, '') + '.webm';
writeFileSync(webm, '');

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.exposeFunction('__filmChunk', (b64) => appendFileSync(webm, Buffer.from(b64, 'base64')));
await openGame(page);

// How long the film runs, in real seconds, at the day's pace times `speed`.
const realSeconds = await page.evaluate(
  async ({ start, hours, speed, lit }) => {
    const { secondsPerHour } = await import('/src/game/world/DayCycle.ts');
    let seconds = 0;
    for (let h = 0; h < hours; h += 1 / 60) seconds += secondsPerHour((start + h) % 24) / 60;
    const s = window.__lumenpost.scene;
    s.illumination.reset();
    s.illumination.restore(lit);
    return seconds / speed;
  },
  { start, hours, speed, lit: ALL },
);

// Stand behind her at the Landing, facing the mountain.
await page.evaluate(
  ({ start, speed }) => {
    const s = window.__lumenpost.scene;
    const def = s.districts.all.find((d) => d.def.id === 'landing').def;
    const lat = ((def.centre.lat - 2) * Math.PI) / 180;
    const lon = ((def.centre.lon + 1.5) * Math.PI) / 180;
    const V = s.player.object3D.position.constructor;
    const up = new V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).normalize();
    const pos = up.clone().multiplyScalar(s.terrain.heightAt(up) + 0.3);
    const toward = s.environment.landmarkDirection.clone().projectOnPlane(up).normalize();
    s.controller.teleport(pos, toward);
    s.rig.reset(pos, toward);
    s.rig.pitch = (6 * Math.PI) / 180;
    s.clock.set(start);
    s.clock.setTurning(true);
    s.weather.reset(start, 7);
    s.weather.setEnabled(true);
    window.__filmSetup = { up, toward, speed };
  },
  { start, speed },
);
await page.waitForTimeout(1500);

// Roll: the clock runs, the camera pans, the weather is ordered by the hour.
await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  const { up, toward, speed } = window.__filmSetup;
  const orders = [
    [12.5, 'cloudy', 1.2],
    [13.7, 'rain', 2.3],
    [16.0, 'clear', 10],
    [2.5, 'mist', 4],
  ];
  const done = new Set();
  const began = performance.now();
  const canvas = s.renderer.renderer.domElement;
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 9_000_000 });
  recorder.ondataavailable = async (event) => {
    const bytes = new Uint8Array(await event.data.arrayBuffer());
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    await window.__filmChunk(btoa(binary));
  };
  window.__filmStop = () =>
    new Promise((resolve) => {
      recorder.onstop = () => setTimeout(resolve, 500);
      recorder.stop();
    });
  recorder.start(1000);
  s.clock.speed = speed;
  const tick = () => {
    if (!window.__filmRolling) return;
    const t = (performance.now() - began) / 1000;
    // Half a minute either side of the mountain and back, slowly.
    const angle = Math.sin(t * 0.13) * 0.55;
    s.rig.heading.copy(toward).applyAxisAngle(up, angle);
    const hour = s.clock.hour;
    for (const [at, kind, length] of orders) {
      const key = `${at}`;
      const near = ((hour - at + 24) % 24) < 0.4;
      if (near && !done.has(key)) {
        done.add(key);
        s.weather.forecast(kind, length);
      }
    }
    requestAnimationFrame(tick);
  };
  window.__filmRolling = true;
  requestAnimationFrame(tick);
});

console.log(`filming ${hours} h from ${start}:00 at ${speed}x: ${realSeconds.toFixed(0)} s`);
await page.waitForTimeout(realSeconds * 1000);
await page.evaluate(() => {
  window.__filmRolling = false;
  window.__lumenpost.scene.clock.speed = 1;
  return window.__filmStop();
});
await browser.close();

// H.264 for phones: even dimensions, 30 fps, the first second (settling) cut.
const result = spawnSync(
  ffmpeg.path,
  ['-y', '-ss', '1', '-i', webm, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', '-an', out],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
if (result.status !== 0) {
  console.log(result.stderr.toString().slice(-1500));
  process.exit(1);
}
console.log(`wrote ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB) and ${webm}`);
