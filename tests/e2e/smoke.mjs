/**
 * End-to-end smoke test.
 *
 * Boots the real game in a real browser and asserts the Phase 1 contract: the
 * player spawns on the surface, stays grounded while walking, reaches the tuned
 * walk and run speeds, jumps and lands, and traverses a meaningful arc of the
 * planet without console errors.
 *
 * Usage:  npm run dev   (in another shell)
 *         npm run test:e2e
 *
 * In this container Chromium is preinstalled at /opt/pw-browsers; set
 * LUMENPOST_CHROMIUM to override.
 */
import { chromium } from 'playwright';

/**
 * Launch a browser, portably.
 *
 * CI containers ship a Chromium at a fixed path; developer machines have their
 * own Chrome. Prefer an explicit override, then the container path if it really
 * exists, then the locally-installed Chrome, then whatever Playwright bundled.
 * Hard-coding one of these is why this suite only ran in one place.
 */
async function launchBrowser(chromium, args) {
  const explicit = process.env.LUMENPOST_CHROMIUM;
  if (explicit) return chromium.launch({ executablePath: explicit, args });

  const { existsSync } = await import('node:fs');
  const containerPath = '/opt/pw-browsers/chromium';
  if (existsSync(containerPath)) {
    return chromium.launch({ executablePath: containerPath, args });
  }

  try {
    return await chromium.launch({ channel: 'chrome', args });
  } catch {
    return chromium.launch({ args });
  }
}

// In English whatever the machine speaks: the game follows the browser's
// language, and the buttons here are found by their English labels.
const URL = withLanguage(process.env.LUMENPOST_URL ?? 'http://localhost:5173/');

function withLanguage(address) {
  const url = new globalThis.URL(address);
  if (!url.searchParams.has('lang')) url.searchParams.set('lang', 'en');
  return url.toString();
}

const failures = [];
const check = (label, condition, detail) => {
  if (condition) {
    console.log(`  ✓ ${label}`);
  } else {
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
    failures.push(label);
  }
};

const browser = await launchBrowser(chromium, [
  '--use-gl=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
]);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const consoleErrors = [];
page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
page.on('pageerror', (e) => consoleErrors.push(`PAGEERROR: ${e.message}`));


/**
 * Dismiss the main menu and begin a run.
 *
 * The game boots into the menu, so every gameplay test starts by doing what a
 * player does. Accepts either label, since "Continue" replaces "Begin" once a
 * save exists.
 */
async function beginRun(page) {
  await page.waitForFunction(() => window.__lumenpost?.scene, null, { timeout: 60000 });
  if (await page.evaluate(() => !window.__lumenpost.scene.isMenuMode)) return;

  for (const label of ['Begin', 'Continue']) {
    const button = page.getByRole('button', { name: label, exact: true });
    if ((await button.count()) > 0) {
      await button.first().click();
      break;
    }
  }
  await page.waitForFunction(() => !window.__lumenpost.scene.isMenuMode, null, { timeout: 20000 });

  // A new run opens on the story's first page; pass it as a player would.
  // Clicked through the DOM: a real click here is the gesture that takes the
  // pointer lock, and a locked pointer is not something this driver can use.
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const go = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Step off the boat');
    go?.click();
  });
  // These suites measure the walk and the run separately, so they hold Shift
  // to run, the way the game played before running became the default.
  await page.evaluate(() => window.__lumenpost.settings.set('alwaysRun', false));
  await page.waitForTimeout(700);
}

await page.goto(URL, { waitUntil: 'load' });
await page.waitForFunction(() => window.__lumenpost?.scene?.controller, null, { timeout: 60000 });
await beginRun(page);

const read = () =>
  page.evaluate(() => {
    const { scene, loop } = window.__lumenpost;
    const p = scene.player.object3D.position;
    return {
      radius: Math.hypot(p.x, p.y, p.z),
      pos: { x: p.x, y: p.y, z: p.z },
      grounded: scene.controller.grounded,
      state: scene.controller.state,
      speed: scene.controller.planarSpeed,
      fps: loop.fps,
    };
  });

/** Fraction of frames over `n` samples where the player was grounded. */
const groundedFraction = (n) =>
  page.evaluate(async (count) => {
    const { scene } = window.__lumenpost;
    let grounded = 0;
    for (let i = 0; i < count; i++) {
      await new Promise((r) => requestAnimationFrame(r));
      if (scene.controller.grounded) grounded++;
    }
    return grounded / count;
  }, n);

console.log('\nspawn');
await page.waitForTimeout(1500);
const spawn = await read();
check('lands on the surface, not in the void', spawn.grounded, `state=${spawn.state}`);
check('spawns at plausible altitude', spawn.radius > 50 && spawn.radius < 70, `r=${spawn.radius.toFixed(2)}`);
check('is idle at rest', spawn.state === 'idle', spawn.state);

// Mouse look: a click on the canvas takes the pointer, and from then on plain
// movement turns the camera, no button held. Turned there and back again, so
// the walk below still starts facing the way it always has.
console.log('\nmouse look');
const heading = () =>
  page.evaluate(() => {
    const v = window.__lumenpost.scene.player.object3D.position.clone();
    window.__lumenpost.scene.rig.getHeading(v);
    return v.toArray();
  });
const angleBetween = (a, b) => (Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * 180) / Math.PI;
await page.mouse.move(640, 360);
await page.mouse.down();
await page.mouse.up();
await page.waitForTimeout(1500);
const locked = await page.evaluate(() => document.pointerLockElement?.tagName ?? null);
check('a click on the game takes the pointer', locked === 'CANVAS', String(locked));
const lookFrom = await heading();
for (let i = 1; i <= 10; i++) {
  await page.mouse.move(640 + i * 20, 360);
  await page.waitForTimeout(30);
}
await page.waitForTimeout(1500);
const turned = angleBetween(lookFrom, await heading());
check('moving the mouse turns the camera with no button held', turned > 15, `${turned.toFixed(1)}°`);
for (let i = 9; i >= 0; i--) {
  await page.mouse.move(640 + i * 20, 360);
  await page.waitForTimeout(30);
}
await page.waitForTimeout(1500);
await page.evaluate(() => document.exitPointerLock());

// This suite measures how the controller *feels* — speeds, grounding, the
// jump — and that needs open ground: from the spawn, a straight twelve-second
// run goes through the village. Houses, trunks and gates stop the player now,
// which is right in the game and wrong for a speed measurement, so the props'
// colliders are lifted for the run. They have their own unit tests
// (collision.test.ts), and the playthrough walks round them.
await page.evaluate(() => window.__lumenpost.scene.collision.setObstacles(null));

console.log('\nwalking');
await page.keyboard.down('KeyW');
await page.waitForTimeout(1500);
const walk = await read();
check('reaches walk speed (1.8 m/s)', Math.abs(walk.speed - 1.8) < 0.25, `${walk.speed.toFixed(2)} m/s`);
check('reports walking', walk.state === 'walking', walk.state);
const walkGrounded = await groundedFraction(90);
check('stays grounded while walking', walkGrounded > 0.95, `${(walkGrounded * 100).toFixed(0)}%`);

console.log('\nrunning');
await page.keyboard.down('ShiftLeft');
await page.waitForTimeout(1500);
const run = await read();
check('reaches run speed (4.6 m/s)', Math.abs(run.speed - 4.6) < 0.3, `${run.speed.toFixed(2)} m/s`);
check('reports running', run.state === 'running', run.state);
const runGrounded = await groundedFraction(90);
check('stays grounded over hills while running', runGrounded > 0.9, `${(runGrounded * 100).toFixed(0)}%`);

console.log('\njumping');
// Held, not tapped: a tap is a hop now (the rise is cut on release).
//
// Counted by the event, with the listener installed and confirmed *before*
// the key goes down. At the few frames a second this suite runs at, the page
// is busy drawing for a quarter of a second at a time: a state read a moment
// later can land on either side of the whole jump, and a listener installed
// in the same breath as the key press can arrive after the jump has fired.
await page.evaluate(() => {
  window.__jumps = 0;
  window.__lumenpost.bus.on('player:jumped', () => window.__jumps++);
});
await page.keyboard.down('Space');
await page.waitForFunction(() => window.__jumps > 0, null, { timeout: 5000 }).catch(() => undefined);
const jumps = await page.evaluate(() => window.__jumps);
await page.keyboard.up('Space');
check('leaves the ground', jumps === 1, `${jumps} jump(s)`);
await page.waitForTimeout(1600);
const landed = await read();
check('lands again', landed.grounded, landed.state);

console.log('\ncamera and traversal');
await page.mouse.move(640, 360);
await page.mouse.down();
for (let i = 0; i < 30; i++) {
  await page.mouse.move(640 + i * 16, 360 + Math.sin(i / 4) * 40);
  await page.waitForTimeout(20);
}
await page.mouse.up();
await page.waitForTimeout(4000);
const far = await read();

// Great-circle arc travelled from the spawn point.
const angle = Math.acos(
  Math.min(
    1,
    (spawn.pos.x * far.pos.x + spawn.pos.y * far.pos.y + spawn.pos.z * far.pos.z) /
      (spawn.radius * far.radius),
  ),
);
const arc = angle * 60;
check('traverses the surface', arc > 20, `${arc.toFixed(1)} m of arc`);
check('stays on the surface after camera work', far.grounded && far.radius > 50 && far.radius < 70, `r=${far.radius.toFixed(2)}`);

await page.keyboard.up('ShiftLeft');
await page.keyboard.up('KeyW');

console.log('\nresponsive');
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(800);
const portrait = await page.evaluate(() => {
  const c = document.getElementById('game');
  const r = c.getBoundingClientRect();
  return { w: Math.round(r.width), h: Math.round(r.height) };
});
check('canvas fills a portrait viewport', portrait.w === 390 && portrait.h === 844, JSON.stringify(portrait));

console.log('\nconsole');
check('no console errors', consoleErrors.length === 0, consoleErrors.join(' | '));

await browser.close();

console.log(`\n${failures.length === 0 ? 'PASS' : `FAIL (${failures.length})`}\n`);
process.exit(failures.length === 0 ? 0 : 1);
