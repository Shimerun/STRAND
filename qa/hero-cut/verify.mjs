import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

// Run against a local production preview with Playwright installed for QA.
const require = createRequire(import.meta.url);
const { webkit, chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL(process.argv[2]);

for (const [engine, touch] of [[webkit, true], [chromium, false]]) {
  const browser = await engine.launch({ headless: true, ...(touch ? {} : { channel: 'chrome' }) });
  try {
    const page = await browser.newPage({
      viewport: touch ? { width: 393, height: 852 } : { width: 1440, height: 900 },
      hasTouch: touch, isMobile: touch, reducedMotion: 'no-preference',
    });
    await page.route(u => /^https?:$/.test(u.protocol) && u.origin !== url.origin, route => route.fulfill({ status: 204 }));
    await page.goto(url.href);
    await page.waitForFunction(() => Number(document.querySelector('[data-rest-top]')?.dataset.restTop) > 0);
    const states = await page.evaluate(async () => {
      const underlay = document.querySelector('[data-rest-top]');
      const flap = document.querySelector('[data-hero-frame]').firstElementChild.children[1];
      const observed = [];
      for (const progress of [0, .12, .16, .2, .4, 1, .4, .2, .16, .12, 0]) {
        scrollTo(0, Math.round(Number(underlay.dataset.restTop) * progress));
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        observed.push({ hidden: flap.style.visibility === 'hidden', clipped: getComputedStyle(underlay).clipPath !== 'none' });
      }
      return observed;
    });
    assert.ok(states[0].hidden && states.at(-1).hidden && states.some(s => !s.hidden));
    for (const { clipped, hidden } of states) assert.equal(clipped, touch && hidden);
    console.log(engine.name(), states.length, 'positions passed');
  } finally {
    await browser.close();
  }
}
