/**
 * Cast every spell in the game and photograph it.
 *
 * Lantern Thread at the start (to the first giver) and from across the planet
 * (over hills and roofs), Featherstep at the top of a jump (and how high that
 * jump really went on the real ground), Meadow Wake from behind and from the
 * front, Firefly Call on its way out and waiting, Sky Lanterns over the
 * festival, the spell bar and its learn cards, and the bar on a phone.
 *
 * Usage:  npm run dev
 *         node tools/shoot-spells.mjs <outDir>
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] ?? 'out';
const PORT = process.env.LUMENPOST_PORT ?? '5173';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist'] }).catch(() =>
  chromium.launch({ args: ['--ignore-gpu-blocklist'] }),
);
const errors = [];

async function open(context) {
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
  // In English, whatever the machine speaks: labels below are English.
  await page.goto(`http://localhost:${PORT}/?lang=en`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lumenpost?.scene?.playerCharacter, null, { timeout: 120000 });
  await page.evaluate(() => localStorage.clear());
  // Through the DOM: a real click on a button that takes the pointer lock hangs the driver (docs/30).
  await page.evaluate(() => {
    const button = [...document.querySelectorAll('button')].find((b) => /^(Begin|Continue)$/.test(b.textContent.trim()));
    button?.click();
  });
  await page.waitForFunction(() => !window.__lumenpost.scene.isMenuMode, null, { timeout: 20000 });
  // The intro, if there is one, is dismissed the same way.
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    for (const label of ['Step off the boat']) {
      const button = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === label && b.offsetParent);
      if (button) button.click();
    }
  });
  // Late morning, held: the tool takes minutes, and the day would move on under it.
  await page.evaluate(() => {
    window.__lumenpost.scene.clock.hold(11);
    window.__lumenpost.scene.weather.hold('clear');
  });
  return page;
}

/**
 * Stand her at a district's centre, facing a direction (or whoever is waiting),
 * camera behind her — or in front, or turned `yaw` degrees round her. `pitch`
 * is the rig's: negative looks down on her.
 */
const stage = (page, { district, toward = null, heading = 0, front = false, yaw = 0, arm = 4.4, pitch = -7 }) =>
  page.evaluate(
    ({ district, toward, heading, front, yaw, arm, pitch }) => {
      const s = window.__lumenpost.scene;
      const def = s.districts.all.find((d) => d.def.id === district).def;
      const lat = (def.centre.lat * Math.PI) / 180;
      const lon = (def.centre.lon * Math.PI) / 180;
      const V = s.player.object3D.position.constructor;
      const up = new V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).normalize();
      const pos = up.clone().multiplyScalar(s.terrain.heightAt(up) + 0.2);
      let forward;
      if (toward) {
        const target = s.objectiveTarget?.position;
        forward = target.clone().sub(pos).projectOnPlane(up).normalize();
      } else {
        forward = new V(0, 1, 0).projectOnPlane(up).normalize().applyAxisAngle(up, (heading * Math.PI) / 180);
      }
      s.controller.teleport(pos, forward);
      s.rig.wantedArm = arm;
      s.rig.currentArm = arm;
      const view = (front ? forward.clone().negate() : forward.clone()).applyAxisAngle(up, (yaw * Math.PI) / 180);
      s.rig.reset(pos, view);
      s.rig.pitch = (pitch * Math.PI) / 180;
    },
    { district, toward, heading, front, yaw, arm, pitch },
  );

const stats = (page) =>
  page.evaluate(() => {
    const s = window.__lumenpost.scene;
    return {
      fps: Math.round(window.__lumenpost.loop.fps),
      programs: s.renderer?.renderer?.info?.programs?.length ?? null,
      particles: s.particles.activeCount,
      flowers: s.spellEffects.meadow.count,
    };
  });

const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await open(context);
console.log('start', await stats(page));

// 1. The thread at the start of the game, to the first giver.
await stage(page, { district: 'landing', heading: 200, arm: 4.6, pitch: -6 });
await page.waitForTimeout(600);
await page.keyboard.press('Digit1');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/spell-thread-start.png` });

// 2. Every spell learned: the learn cards and the bar.
await page.evaluate(() => window.__lumenpost.scene.spells.setDeliveries(2));
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}/spell-learned.png` });

// 3. A long thread: the first parcel taken, to its recipient across the
// planet, seen as she would see it (from behind) and from the side. Then from
// the far side of the planet back to the Landing.
await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  s.quests.accept(s.quests.nextAvailable.def.id, performance.now() / 1000);
});
for (const [name, district, yaw, pitch, arm] of [
  ['behind', 'landing', 0, -7, 5],
  ['side', 'landing', 70, -16, 7],
  ['far', 'tidebreak', 0, -7, 5],
  ['far-side', 'tidebreak', -65, -14, 7],
]) {
  await page.waitForTimeout(1700);
  await stage(page, { district, toward: true, yaw, arm, pitch });
  await page.waitForTimeout(500);
  await page.keyboard.press('Digit1');
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `${out}/spell-thread-${name}.png` });
}

// 4. Featherstep: cast, jump, photograph the top, and measure it.
await stage(page, { district: 'landing', heading: 90, yaw: 75, arm: 6, pitch: -4 });
await page.waitForTimeout(900);
const jump = async (label) => {
  const result = page.evaluate(
    () =>
      new Promise((resolve) => {
        const s = window.__lumenpost.scene;
        const ground = () => {
          const p = s.player.object3D.position;
          return p.length() - s.terrain.heightAt(p.clone().normalize());
        };
        const start = ground();
        let top = 0;
        const t0 = performance.now();
        const tick = () => {
          top = Math.max(top, ground() - start);
          if (performance.now() - t0 < 2600) requestAnimationFrame(tick);
          else resolve(Math.round(top * 100) / 100);
        };
        tick();
      }),
  );
  await page.keyboard.down('Space');
  await page.waitForTimeout(label ? 950 : 400);
  if (label) await page.screenshot({ path: `${out}/spell-feather-${label}.png` });
  await page.keyboard.up('Space');
  return result;
};
const onFoot = await jump(null);
await page.waitForTimeout(800);
await page.keyboard.press('Digit2');
await page.waitForTimeout(500);
const light = await jump('apex');
console.log(`jump on foot ${onFoot} m, with Featherstep ${light} m`);
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/spell-feather-falling.png` });
await page.waitForTimeout(2500);

// 5. Meadow Wake, behind her and in front of her.
await stage(page, { district: 'landing', heading: 30, arm: 4.8, pitch: -22 });
await page.waitForTimeout(600);
await page.keyboard.press('Digit3');
await page.waitForTimeout(350);
await page.screenshot({ path: `${out}/spell-meadow-opening.png` });
await page.waitForTimeout(1600);
await page.screenshot({ path: `${out}/spell-meadow-back.png` });
await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  const p = s.player.object3D.position;
  const f = new p.constructor();
  s.player.object3D.getWorldDirection(f);
  s.rig.wantedArm = 3;
  s.rig.currentArm = 3;
  s.rig.reset(p, f.negate());
  s.rig.pitch = (-16 * Math.PI) / 180;
});
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/spell-meadow-front.png` });
// A second and third meadow a little way on, in other colours.
for (const step of [1, 2]) {
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1300);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(2700);
  await page.keyboard.press('Digit3');
  void step;
}
await page.waitForTimeout(1800);
await stage(page, { district: 'landing', heading: 30, arm: 8, pitch: -38 });
await page.waitForTimeout(900);
await page.screenshot({ path: `${out}/spell-meadow-wide.png` });
console.log('after', await stats(page));

// 6. Firefly Call: every spell learned, then the fireflies sent to whatever is
// lost near the Landing, seen from above and behind once they have arrived.
await page.evaluate(() => window.__lumenpost.scene.spells.setDeliveries(5));
await stage(page, { district: 'landing', heading: 300, arm: 8.5, pitch: -30 });
await page.waitForTimeout(4500);
await page.keyboard.press('Digit4');
await page.waitForTimeout(700);
await page.screenshot({ path: `${out}/spell-fireflies-out.png` });
await page.waitForTimeout(3500);
await page.screenshot({ path: `${out}/spell-fireflies-waiting.png` });
console.log(
  'fireflies',
  await page.evaluate(() => {
    const f = window.__lumenpost.scene.spellEffects.fireflies;
    return { live: f.live, waiting: f.waitingOver().length };
  }),
);

// 7. Sky Lantern at the festival: every district lit, after dark (the
// festival keeps the evenings, docs/33), a handful let go, and the residents'
// own, looking up toward the mountain.
await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  s.clock.hold(20.2);
  s.illumination.reset();
  s.illumination.restore(s.districts.all.map((d) => d.def.id));
});
await page.evaluate(() => {
  const s = window.__lumenpost.scene;
  const def = s.districts.all.find((d) => d.def.id === 'landing').def;
  const lat = (def.centre.lat * Math.PI) / 180;
  const lon = (def.centre.lon * Math.PI) / 180;
  const V = s.player.object3D.position.constructor;
  const up = new V(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).normalize();
  const pos = up.clone().multiplyScalar(s.terrain.heightAt(up) + 0.2);
  const forward = s.environment.landmarkDirection.clone().projectOnPlane(up).normalize();
  s.controller.teleport(pos, forward);
  s.rig.wantedArm = 4.5;
  s.rig.currentArm = 4.5;
  s.rig.reset(pos, forward);
  s.rig.pitch = (14 * Math.PI) / 180;
});
for (let i = 0; i < 6; i++) {
  await page.waitForTimeout(1300);
  await page.keyboard.press('Digit5');
}
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/spell-lantern-release.png` });
await page.waitForTimeout(9000);
await page.screenshot({ path: `${out}/spell-lantern-festival.png` });
console.log('lanterns aloft', await page.evaluate(() => window.__lumenpost.scene.spellEffects.lanterns.live));

// 8. A refusal: the thread with nobody waiting is not possible at the start, so
// show the Featherstep one with a heavy parcel.
await page.evaluate(() => window.__lumenpost.scene.attachParcel('preview', '#ffd27a', 'heavy'));
await page.keyboard.press('Digit2');
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/spell-refused.png` });
await page.evaluate(() => window.__lumenpost.scene.detachParcel());
await context.close();

// 9. The bar on a phone, all five learned.
const phone = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const mobile = await open(phone);
await mobile.evaluate(() => window.__lumenpost.scene.spells.setDeliveries(5, false));
await mobile.touchscreen.tap(600, 200);
await mobile.waitForTimeout(1200);
await mobile.screenshot({ path: `${out}/spell-phone.png` });
await phone.close();

console.log(`wrote ${out}/spell-*.png`);
console.log(errors.length ? `ERRORS:\n${errors.join('\n')}` : 'no page errors');
await browser.close();
