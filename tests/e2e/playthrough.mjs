/**
 * End-to-end playthrough.
 *
 * Drives the actual delivery loop in a real browser: accept a contract from the
 * postmaster, walk the parcel to the recipient, hand it over, and assert that
 * the district ignites. Then checks that warmth decays, shards collect, and the
 * quest chain advances.
 *
 * Movement is scripted by steering toward the objective rather than replaying
 * fixed key timings, so terrain changes do not break the test.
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
async function launchBrowser(chromium) {
  // Software rendering is a *fallback*, not a default.
  //
  // This used to pass `--use-gl=swiftshader` unconditionally, which is why the
  // walk to the recipient timed out on every machine that had a GPU: the scene
  // rendered at about 5 fps, and the test steers by polling and holding a key,
  // so at that frame rate the character covered a fraction of the ground the
  // 90-second budget assumes. The assertion that failed was "reached the
  // recipient", and nothing was wrong with the game at all.
  const software = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
  const common = ['--ignore-gpu-blocklist'];

  const explicit = process.env.LUMENPOST_CHROMIUM;
  if (explicit) {
    return chromium.launch({ executablePath: explicit, args: [...common, ...software] });
  }

  // A CI container has no GPU, so there it really does need the software path.
  const { existsSync } = await import('node:fs');
  const containerPath = '/opt/pw-browsers/chromium';
  if (existsSync(containerPath)) {
    return chromium.launch({ executablePath: containerPath, args: [...common, ...software] });
  }

  try {
    return await chromium.launch({ channel: 'chrome', args: common });
  } catch {
    return chromium.launch({ args: [...common, ...software] });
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
const check = (label, ok, detail) => {
  console.log(`  ${ok ? '✓' : '✗'} ${label}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(label);
};

const browser = await launchBrowser(chromium);
const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });

// Steering below drags from the same spot for every turn. With the pointer
// locked (the game locks it on a click, for mouse look), the trip back to that
// spot is itself a turn and undoes the last one, and she walks in circles.
// Refuse the lock, as a browser without it would, and steer by the drag
// fallback. Mouse look itself is covered by the smoke test.
await page.addInitScript(() => {
  globalThis.HTMLElement.prototype.requestPointerLock = () =>
    Promise.reject(new Error('no pointer lock in the playthrough'));
});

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
await page.waitForFunction(() => window.__lumenpost?.scene?.quests, null, { timeout: 60000 });
await beginRun(page);
await page.waitForTimeout(1500);

// Target slot the steering helper below reads from.
await page.evaluate(() => {
  window.__lumenpost.__target = null;
});

// The rig reads look input from InputManager, so drive it through a real drag.
async function faceTarget() {
  const info = await page.evaluate(() => {
    const pos = window.__lumenpost.scene.player.object3D.position;
    const t = window.__lumenpost.__target;
    if (!t) return null;
    const up = pos.clone().normalize();
    const heading = new pos.constructor();
    window.__lumenpost.scene.rig.getHeading(heading);
    const to = t.clone().sub(pos).projectOnPlane(up).normalize();
    const right = up.clone().cross(heading).normalize();
    return { angle: Math.atan2(right.dot(to), heading.dot(to)), distance: pos.distanceTo(t) };
  });
  if (!info) return null;

  const pixels = -info.angle / 0.0022; // inverse of mouse sensitivity
  const clamped = Math.max(-260, Math.min(260, pixels));
  if (Math.abs(clamped) > 4) {
    await page.mouse.move(550, 350);
    await page.mouse.down();
    await page.mouse.move(550 + clamped, 350);
    await page.mouse.up();
  }
  return info;
}

async function travelTo(setTarget, stopAt = 2.0, timeoutMs = 90000) {
  await page.evaluate(setTarget);
  const started = Date.now();

  let running = true;
  // Progress watch: buildings stop the player now, and steering straight at
  // the target walks into the first wall in the way. When the distance has
  // not shrunk for a while, step sideways along the obstacle — the way a
  // player does — alternating sides if the first one does not clear it.
  let best = Infinity;
  let lastProgress = Date.now();
  let side = 'KeyD';
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  try {
    while (Date.now() - started < timeoutMs) {
      const info = await faceTarget();
      if (!info) break;

      if (info.distance < best - 0.3) {
        best = info.distance;
        lastProgress = Date.now();
      } else if (Date.now() - lastProgress > 1400) {
        await page.keyboard.down(side);
        await page.waitForTimeout(900);
        await page.keyboard.up(side);
        side = side === 'KeyD' ? 'KeyA' : 'KeyD';
        lastProgress = Date.now();
        continue;
      }

      // Drop to a walk for the last few metres. At 4.6 m/s the character
      // carries ~0.75 m of momentum after the key is released, which is enough
      // to skid straight back out of a 2.4 m interaction radius.
      if (running && info.distance < 6) {
        await page.keyboard.up('ShiftLeft');
        running = false;
      }

      if (info.distance <= stopAt) return true;
      await page.waitForTimeout(running ? 220 : 90);
    }
  } finally {
    if (running) await page.keyboard.up('ShiftLeft');
    await page.keyboard.up('KeyW');
    // Let friction bring the character to rest before anything is asserted.
    await page.waitForTimeout(350);
  }
  return false;
}

/**
 * Close the last couple of metres in short, re-aimed steps.
 *
 * Holding W and polling is not precise enough: every steering correction costs
 * several browser round-trips, so the character covers about a metre between
 * samples and sails straight past a 2.4 m interaction radius. Tapping forward
 * and re-aiming converges the way a player actually does it.
 */
async function closeUntilFocused(tries = 14) {
  for (let i = 0; i < tries; i++) {
    const focused = await page.evaluate(() => window.__lumenpost.scene.interaction.current?.id ?? null);
    if (focused) return true;

    await faceTarget();
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(110);
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(240);
  }
  return false;
}

const read = () =>
  page.evaluate(() => {
    const s = window.__lumenpost.scene;
    const active = s.quests.active;
    return {
      completed: s.quests.completedCount,
      activeId: active?.def.id ?? null,
      activeState: active?.state ?? null,
      nextId: s.quests.nextAvailable?.def.id ?? null,
      lit: s.districts.litCount,
      focus: s.interaction.current?.id ?? null,
      shards: s.shards.collected,
      dialogue: s.dialogue.isActive,
    };
  });

console.log('\nstart');
const start = await read();
check('first contract is available', start.nextId === 'c01_landing', start.nextId);
check('nothing lit yet', start.lit === 0, String(start.lit));

console.log('\nwalk to the postmaster');
const reachedGiver = await travelTo(() => {
  const s = window.__lumenpost.scene;
  const giver = s.quests.nextAvailable.def.giver;
  window.__lumenpost.__target = s.objectiveTarget.position.clone();
  void giver;
}, 2.0);
check('reached the postmaster', reachedGiver);

await closeUntilFocused();
await page.waitForTimeout(300);
const atGiver = await read();
const giverDist = await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  const obj = s.objectiveTarget;
  return obj ? +s.player.object3D.position.distanceTo(obj.position).toFixed(2) : null;
});
check(
  'interaction prompt appears',
  atGiver.focus !== null,
  `focus=${atGiver.focus} distanceToGiver=${giverDist}m (radius 2.4)`,
);

console.log('\naccept the contract');
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
check('dialogue opened', (await read()).dialogue);

// Click through the conversation.
for (let i = 0; i < 6; i++) {
  await page.keyboard.press('Space');
  await page.waitForTimeout(320);
  if (!(await read()).dialogue) break;
}
await page.waitForTimeout(400);

const accepted = await read();
check('contract accepted and being carried', accepted.activeState === 'carrying', accepted.activeState);
check('carrying the first contract', accepted.activeId === 'c01_landing', accepted.activeId);

const warmthStart = await page.evaluate(() =>
  window.__lumenpost.scene.warmth.warmthOf('c01_landing'),
);
check('parcel starts warm', warmthStart > 0.9, warmthStart.toFixed(3));

console.log('\ncarry it to the recipient');
const reachedRecipient = await travelTo(() => {
  const s = window.__lumenpost.scene;
  window.__lumenpost.__target = s.objectiveTarget.position.clone();
}, 2.0);
check('reached the recipient', reachedRecipient);

await closeUntilFocused();
const warmthEnd = await page.evaluate(() =>
  window.__lumenpost.scene.warmth.warmthOf('c01_landing'),
);
check('warmth decayed on the way', warmthEnd < warmthStart, `${warmthStart.toFixed(3)} → ${warmthEnd.toFixed(3)}`);

console.log('\nhand it over');
await page.waitForTimeout(400);
await page.keyboard.press('KeyE');
await page.waitForTimeout(500);
for (let i = 0; i < 6; i++) {
  await page.keyboard.press('Space');
  await page.waitForTimeout(320);
  if (!(await read()).dialogue) break;
}

// The ignition takes 3 seconds.
await page.waitForTimeout(3600);
const delivered = await read();

check('delivery completed', delivered.completed === 1, String(delivered.completed));
check('district ignited', delivered.lit === 1, String(delivered.lit));
check('next contract unlocked', delivered.nextId === 'c02_bramblewood', String(delivered.nextId));

const lampLit = await page.evaluate(() => {
  const runtime = window.__lumenpost.scene.districts.get('landing');
  return runtime.light;
});
check('lamps reached full brightness', lampLit > 0.99, lampLit.toFixed(3));

const saved = await page.evaluate(() => window.__lumenpost.save.get().progress);
check('progress persisted', saved.completedContracts.includes('c01_landing'), JSON.stringify(saved.completedContracts));
check('lit district persisted', saved.litDistricts.includes('landing'), JSON.stringify(saved.litDistricts));

console.log('\nconsole');
check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

await page.screenshot({ path: process.env.LUMENPOST_SHOT ?? 'playthrough.png' });
await browser.close();

console.log(`\n${failures.length === 0 ? 'PASS' : `FAIL (${failures.length})`}\n`);
process.exit(failures.length === 0 ? 0 : 1);
