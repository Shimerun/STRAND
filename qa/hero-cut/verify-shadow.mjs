import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { webkit, chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const baseline = new URL(process.argv[2]);
const candidate = new URL(process.argv[3]);
const output = process.argv[4];
assert.equal(baseline.origin, candidate.origin);
const rows = [];
for (const [engine, rounds] of [[webkit, 5], [chromium, 1]]) {
  for (let round = 0; round < rounds; round++) {
    const variants = round % 2 ? [candidate, baseline] : [baseline, candidate];
    for (const url of variants) {
      const changed = url.href === candidate.href;
      const browser = await engine.launch({ headless: true, ...(engine === chromium ? { channel: 'chrome' } : {}) });
      try {
        const page = await browser.newPage({ viewport: { width: 393, height: 695 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route(u => /^https?:$/.test(u.protocol) && u.origin !== url.origin, r => r.fulfill({ status: 204 }));
        await page.addInitScript(() => {
          window.links = [];
          window.rafIntervals = [];
          const link = WebGL2RenderingContext.prototype.linkProgram;
          WebGL2RenderingContext.prototype.linkProgram = function (...args) {
            window.links.push(performance.now());
            return link.apply(this, args);
          };
          let last;
          function frame(t) {
            if (last !== undefined) rafIntervals.push([t, t - last]);
            last = t;
            if (t < 30_000) requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        });
        await page.goto(url.href, { waitUntil: 'commit' });
        await page.waitForFunction(() => document.querySelector('.scissors-layer canvas')?.closest('.scissors-layer').style.visibility === 'visible');
        const data = await page.evaluate(() => ({
          stages: window.__strandHeroStages, links: window.links, frames: window.rafIntervals,
          assets: [...document.querySelectorAll('script[type=module][src],link[rel=stylesheet]')].map(e => new URL(e.src || e.href).pathname),
        }));
        const draw = data.stages.find(s => s[0] === 'model-draw-1');
        assert.ok(draw);
        const linksInDraw = data.links.filter(t => t >= draw[1] && t <= draw[1] + draw[2]).length;
        assert.equal(linksInDraw, changed ? 0 : 1, 'First model draw must reuse a linked shadow program');
        const compile = data.stages.find(s => s[0] === (changed ? 'shadow-compile-submit' : 'model-compile-submit'));
        const maxFrame = Math.max(...data.frames.filter(([t]) => t >= compile[1]).map(([, dt]) => dt));
        rows.push({ engine: engine.name(), version: browser.version(), round: round + 1, candidate: changed, url: url.href, drawMs: draw[2], linksInDraw, maxFrame, ...data, errors });
        assert.deepEqual(errors, []);
        console.log(engine.name(), round + 1, changed ? 'candidate' : 'baseline', 'draw', draw[2], 'ms, linked during draw', linksInDraw);
      } finally {
        await browser.close();
      }
    }
  }
}
if (output) await writeFile(output, JSON.stringify({ environment: 'Headless browsers on Windows. Fresh process per visit; OS and driver caches may persist. Alternating order, no scrolling.', rows }));
