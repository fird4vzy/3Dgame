/**
 * The ending, end to end.
 *
 * The last letter is the one thing in the game nobody may miss, so it is
 * walked in a real browser four ways at once: as the last delivery leads to
 * it; with a letter somebody sent in the link; on a phone held upright, by
 * thumb alone; and in a game that was finished and closed before the letter was
 * read (docs/44, docs/45).
 *
 * All but the last start on `?finale`, the last delivery a step from made,
 * which only a development server has.
 */
import { chromium } from 'playwright';

async function launchBrowser() {
  const software = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
  const common = ['--ignore-gpu-blocklist'];
  if (process.env.LUMENPOST_CHROMIUM) {
    return chromium.launch({ executablePath: process.env.LUMENPOST_CHROMIUM, args: [...common, ...software] });
  }
  try {
    return await chromium.launch({ channel: 'chrome', args: common });
  } catch {
    return chromium.launch({ args: [...common, ...software] });
  }
}

const BASE = process.env.LUMENPOST_URL ?? 'http://localhost:5173/';
const failures = [];
const lines = new Map();

/** One walk through: its own page, and its results printed together at the end. */
async function walk(name, run, device = {}) {
  const said = [];
  lines.set(name, said);
  const check = (label, ok, detail) => {
    said.push(`  ${ok ? '✓' : '✗'} ${label}${!ok && detail !== undefined ? ` — ${detail}` : ''}`);
    if (!ok) failures.push(`${name}: ${label}`);
  };
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, ...device });
  const page = await context.newPage();
  // The tool pages have no icon, and the browser asks for one.
  await page.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }));
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
  try {
    await run(page, check);
  } catch (error) {
    check('ran to the end', false, error.message.split('\n')[0]);
  }
  check('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await context.close();
}

const top = (page, id) => page.waitForFunction((want) => window.__lumenpost.ui.top?.id === want, id, { timeout: 45000 });
const letter = (page) => page.evaluate(() => window.__lumenpost.save.get().progress.letter);

async function begin(page, path) {
  await page.goto(new globalThis.URL(path, BASE).toString(), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lumenpost?.scene?.playerCharacter, null, { timeout: 90000 });
  // Through the DOM: a real click takes the pointer lock (docs/30).
  await page.evaluate(() => document.querySelector('.lp-btn--primary').click());
  await page.waitForFunction(() => window.__lumenpost.state.current === 'playing', null, { timeout: 30000 });
}

/** Press on until whoever is speaking has finished. */
async function hearOut(page) {
  await page.waitForFunction(() => window.__lumenpost.scene.dialogue.isActive, null, { timeout: 20000 });
  while (await page.evaluate(() => window.__lumenpost.scene.dialogue.isActive)) {
    await page.keyboard.press('Space');
    await page.waitForTimeout(180);
  }
}

async function deliverTheLast(page) {
  await page.waitForFunction(
    () => window.__lumenpost.scene.quests.active && window.__lumenpost.scene.interaction.current?.id === 'npc_bea',
    null,
    { timeout: 20000 },
  );
  await page.keyboard.press('KeyE');
  await hearOut(page);
}

async function toTheLetter(page, check) {
  await page.waitForFunction(() => window.__lumenpost.state.current === 'cinematic', null, { timeout: 45000 });
  await page.waitForFunction(() => window.__lumenpost.scene.flyover, null, { timeout: 10000 });
  check('the camera looks back over the planet', true);
  await page.waitForTimeout(600);
  await page.keyboard.press('Space');
  await top(page, 'route-report');
  const card = '.lp-screen[data-screen="route-report"]';
  check('the card says there is a letter left', (await page.textContent(card)).includes('one letter in the bag'));
  check('and has one way on, to it', (await page.locator(`${card} button`).count()) === 1);
  await page.click(`${card} .lp-btn--primary`);
  await hearOut(page);
  await top(page, 'letter');
}

const PHONE = { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true };

/** The same, with a thumb, on the picture and not on the bubble. */
async function tapThrough(page) {
  await page.waitForFunction(() => window.__lumenpost.scene.dialogue.isActive, null, { timeout: 20000 });
  while (await page.evaluate(() => window.__lumenpost.scene.dialogue.isActive)) {
    await page.touchscreen.tap(195, 260);
    await page.waitForTimeout(180);
  }
}

const browser = await launchBrowser();

await Promise.all([
  walk('the last delivery', async (page, check) => {
    await begin(page, '?finale&lang=en');
    await deliverTheLast(page);
    await toTheLetter(page, check);

    check('unread until the seal is broken', (await letter(page)).read === false);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.lp-letter-sheet');
    check('Escape opens the envelope rather than skipping it', (await letter(page)).read === true);
    await page.click('.lp-letter-actions .lp-btn--primary');
    await page.waitForFunction(() => window.__lumenpost.state.current === 'playing');
    check('her answer is kept', (await letter(page)).answer === 'I am staying', JSON.stringify(await letter(page)));
    check('the sky answers', await page.evaluate(() => window.__lumenpost.scene.salute !== null));

    await page.keyboard.press('Tab');
    await top(page, 'journal');
    await page.click('.lp-step-action');
    await top(page, 'letter');
    check('it can be read again from the journal', (await page.textContent('.lp-letter-body')).includes('Everyone in Fennwick'));
    // The journal underneath listens for this key too.
    await page.keyboard.press('Tab');
    check('with the journal waiting under it', await page.evaluate(() => window.__lumenpost.ui.top.id === 'letter'));
    await page.click('.lp-letter-quiet');
    await top(page, 'journal');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__lumenpost.state.current === 'playing');
    check('and she is back at the festival', true);
  }),

  walk('a letter somebody sent', async (page, check) => {
    await page.goto(new globalThis.URL('tools/icon-preview.html', BASE).toString());
    const code = await page.evaluate(async () => {
      const { encodeLetter } = await import('/src/game/letter/letterLink.ts');
      return encodeLetter({
        to: 'Odd',
        lines: ['The kettle <img src=x onerror="window.__broke=1"> leaks again.', '花火 at seven.'],
        from: 'Mara',
        seal: '花',
        answers: [{ label: 'Coming', message: 'Coming at seven & bringing a wrench' }],
        telegram: '@post_office',
        fireworks: 'heart',
      });
    });
    await begin(page, `?finale&lang=en#letter=${code}`);
    const inAddress = () => page.evaluate(() => window.location.hash.length > 0);
    // Half way through, a messenger's own browser is left for a real one.
    check('it stays in the address while it has not been read', await inAddress());
    await deliverTheLast(page);
    await toTheLetter(page, check);
    check('her name is on the envelope', (await page.textContent('.lp-envelope-to')) === 'Odd');
    await page.click('.lp-envelope');
    check('and is gone from it once it has', !(await inAddress()));
    const body = await page.textContent('.lp-letter-body');
    check('it says what was written, as words and nothing else', body.includes('<img src=x') && body.includes('花火'));
    check('nothing in it ran', await page.evaluate(() => window.__broke === undefined));
    const answer = page.locator('.lp-letter-actions a').first();
    const link = new globalThis.URL(await answer.getAttribute('href'));
    check('the answer goes to the one who wrote', link.host === 't.me' && link.pathname === '/post_office', link.href);
    check('with the words already there', link.searchParams.get('text') === 'Coming at seven & bringing a wrench');
    // Not out to the real Telegram from a test.
    await answer.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    await answer.click();
    await page.waitForSelector('.lp-letter-note');
    await page.click('.lp-letter-actions .lp-btn--primary');
    await page.waitForFunction(() => window.__lumenpost.state.current === 'playing');
    check('and back to the festival', (await letter(page)).answer === 'Coming');
  }),

  walk(
    'on a phone, by thumb alone',
    async (page, check) => {
      await page.goto(new globalThis.URL('?finale&lang=en&quality=low', BASE).toString(), { waitUntil: 'load' });
      await page.waitForFunction(() => window.__lumenpost?.scene?.playerCharacter, null, { timeout: 90000 });
      const start = page.locator('.lp-btn--primary').last();
      await start.waitFor();
      check('the menu has the screen to itself', (await page.locator('.lp-touch-btn:visible').count()) === 0);
      await start.tap();
      await page.waitForFunction(() => window.__lumenpost.scene.interaction.current?.id === 'npc_bea', null, { timeout: 20000 });
      const words = await page.evaluate(() => document.querySelector('.lp-hud').innerText);
      check('nothing on it names a key', !/\b(E|Tab|Esc|Shift|WASD)\b/.test(words), words.replace(/\s+/g, ' '));
      const lost = await page.evaluate(() =>
        [...document.querySelectorAll('.lp-touch-btn, .lp-spell, .lp-rank, .lp-prompt')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return !e.contains(hit) || r.x < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight;
          })
          .map((e) => e.getAttribute('aria-label') ?? e.textContent),
      );
      check('every button can be reached, and none lies on another', lost.length === 0, lost.join(', '));

      await page.tap('.lp-prompt');
      await tapThrough(page);
      await page.waitForFunction(() => window.__lumenpost.scene.flyover, null, { timeout: 45000 });
      await page.touchscreen.tap(195, 260);
      await top(page, 'route-report');
      await page.locator('.lp-screen[data-screen="route-report"] .lp-btn--primary').tap();
      await tapThrough(page);
      await top(page, 'letter');
      await page.tap('.lp-envelope');
      await page.waitForSelector('.lp-letter-sheet');
      check('the letter is open', (await letter(page)).read === true);
      await page.locator('.lp-letter-actions .lp-btn--primary').tap();
      await page.waitForFunction(() => window.__lumenpost.state.current === 'playing');
      check('and answered', (await letter(page)).answer === 'I am staying', JSON.stringify(await letter(page)));
    },
    PHONE,
  ),

  walk('a game closed before the letter', async (page, check) => {
    // As version 5 saved it, before there was a letter to read.
    await page.addInitScript(() => {
      const contracts = ['c01_landing', 'c02_bramblewood', 'c03_coil', 'c04_tidebreak', 'c05_spire'];
      const districts = ['landing', 'bramblewood', 'coil', 'tidebreak', 'spire'];
      if (window.localStorage.getItem('lumenpost.save')) return;
      window.localStorage.setItem(
        'lumenpost.save',
        JSON.stringify({
          schemaVersion: 5,
          progress: { completedContracts: contracts, litDistricts: districts, hour: 20, journal: { introSeen: true } },
        }),
      );
    });
    await begin(page, '?lang=en');
    const objective = await page.evaluate(() => window.__lumenpost.scene.objectiveTarget?.kind);
    check('the compass points at it', objective === 'letter', objective);
    check('the page says so', (await page.textContent('body')).includes('One letter left'));
    await page.evaluate(() => window.__lumenpost.scene.standBefore('bea'));
    await page.waitForFunction(() => window.__lumenpost.scene.interaction.current?.id === 'npc_bea');
    await page.keyboard.press('KeyE');
    await hearOut(page);
    await top(page, 'letter');
    await page.click('.lp-envelope');
    await page.waitForSelector('.lp-letter-sheet');
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__lumenpost?.scene?.playerCharacter, null, { timeout: 90000 });
    check('read once, it stays read', (await letter(page)).read === true);
  }),
]);

await browser.close();
for (const [name, said] of lines) console.log(`\n${name}\n${said.join('\n')}`);
console.log(`\n${failures.length === 0 ? 'PASS' : `FAIL (${failures.length})`}\n`);
process.exit(failures.length === 0 ? 0 : 1);
