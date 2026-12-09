/**
 * What the shoot-* and probe-* tools share: opening the game the way a
 * player does, and the moods every lighting change is judged against.
 */

export const AWAKE = ['landing', 'bramblewood', 'coil', 'tidebreak'];
export const ALL = [...AWAKE, 'spire'];

/**
 * The looks: which districts are lit, and the hour the clock is stopped at
 * (docs/33). A change that flatters one of them routinely ruins another.
 */
export const MOODS = {
  dormant: { lit: [], hour: 10.5 },
  awake: { lit: AWAKE, hour: 13 },
  golden: { lit: ALL, hour: 17.3 },
  night: { lit: AWAKE, hour: 23 },
};

/**
 * Load the game, press Begin (or Continue) and step off the boat.
 *
 * Both through the DOM: a real click on a button that takes the pointer lock
 * hangs the driver (docs/30). The intro pauses the world under it, and with
 * the interface hidden nobody would ever dismiss it: every shot would be the
 * menu's frozen frame.
 */
export async function openGame(
  page,
  { port = process.env.LUMENPOST_PORT ?? '5173', hideUi = true, quality = null, lang = 'en' } = {},
) {
  // `quality`: low, medium or high, as `?quality=` would force it. `lang`: the
  // game follows the browser's language, and Playwright's Chrome reports the
  // machine's (ru-RU here), so the tools pin one: English unless asked. The
  // buttons below are found by where they are, not what they say, so either
  // language opens.
  const query = new URLSearchParams({ lang, ...(quality ? { quality } : {}) });
  await page.goto(`http://localhost:${port}/?${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lumenpost?.scene?.playerCharacter, null, { timeout: 120000 });
  // The menu's first, primary button: Begin, or Continue once there is a save.
  await page.evaluate(() => document.querySelector('.lp-btn--primary')?.click());
  await page.waitForFunction(() => !window.__lumenpost.scene.isMenuMode, null, { timeout: 20000 });
  // The intro arrives with the iris, a moment after the world: keep pressing
  // until the world runs (a save that has seen the intro has none).
  await page.waitForFunction(
    () => {
      if (!window.__lumenpost.scene.paused) return true;
      // The intro's one button: "Step off the boat".
      const button = document.querySelector('.lp-intro-foot .lp-btn--primary');
      if (button?.offsetParent) button.click();
      return false;
    },
    null,
    { timeout: 20000, polling: 250 },
  );
  if (hideUi) {
    // The HUD and the dev-build debug panel: these shots are about the world.
    await page.addStyleTag({ content: '#ui { display: none !important; }' });
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('div')) {
        if (el.style.position === 'fixed' && el.style.font.includes('monospace')) el.style.display = 'none';
      }
    });
  }
}

/**
 * Light these districts, darken the rest, stop the clock at this hour, and
 * hold the weather (fair unless asked: a shot is only comparable to the last
 * one if it is not raining in one of them).
 */
export async function setMood(page, { lit, hour, weather = 'clear' }) {
  await page.evaluate(
    ({ lit, hour, weather }) => {
      const s = window.__lumenpost.scene;
      s.clock.hold(hour);
      s.weather.hold(weather);
      s.illumination.reset();
      s.illumination.restore(lit);
    },
    { lit, hour, weather },
  );
}
