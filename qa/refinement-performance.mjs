import { writeFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { isolate } from './refinement-fixtures.mjs';

const [before, after, output] = process.argv.slice(2);
const url = new URL('http://127.0.0.1:4194/STRAND/');
const p95 = values => values.toSorted((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
const results = {};

for (const [name, engine, options, viewport] of [
  ['chrome', chromium, { channel: 'chrome' }, { width: 1440, height: 900 }],
  ['webkit', webkit, { executablePath: process.env.STRAND_WEBKIT }, { width: 393, height: 852 }],
]) {
  const browser = await engine.launch(options);
  const runs = results[name] = [];
  try {
    for (let pair = 0; pair < 5; pair++) {
      const order = pair % 2 ? [['after', after], ['before', before]] : [['before', before], ['after', after]];
      for (const [build, path] of order) {
        const context = await browser.newContext({ viewport, hasTouch: name === 'webkit' });
        await isolate(context, url, path, true);
        const page = await context.newPage();
        await page.addInitScript(() => {
          window.strandTiming = { lcp: null, cls: null, longTasks: [] };
          const types = PerformanceObserver.supportedEntryTypes;
          const observe = (type, onEntry) => {
            if (types.includes(type)) new PerformanceObserver(list => list.getEntries().forEach(onEntry)).observe({ type, buffered: true });
          };
          observe('largest-contentful-paint', entry => { window.strandTiming.lcp = entry.startTime; });
          if (types.includes('layout-shift')) window.strandTiming.cls = 0;
          observe('layout-shift', entry => { if (!entry.hadRecentInput) window.strandTiming.cls += entry.value; });
          observe('longtask', entry => window.strandTiming.longTasks.push({ at: entry.startTime, ms: entry.duration }));
        });
        await page.goto(url.href, { waitUntil: 'domcontentloaded' });
        const measurement = await page.evaluate(async () => {
          function pass() {
            const start = performance.now();
            let last = start;
            const frames = [];
            return new Promise(resolve => {
              function tick(now) {
                const elapsed = now - start;
                const distance = Number(document.querySelector('[data-rest-top]')?.dataset.restTop) || innerHeight;
                const progress = Math.max(0, 1 - Math.abs(elapsed - 700) / 700);
                scrollTo(0, Math.round(distance * progress));
                frames.push(now - last);
                last = now;
                if (elapsed < 1450) requestAnimationFrame(tick);
                else resolve({ start, end: now, frames: frames.filter(frame => frame >= 0) });
              }
              requestAnimationFrame(tick);
            });
          }
          const first = await pass();
          await new Promise(resolve => setTimeout(resolve, 650));
          const second = await pass();
          const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
          const graphics = performance.getEntriesByType('resource').filter(entry => /Scissors3D|three\.module|\.glb/.test(entry.name))
            .map(entry => ({ name: new URL(entry.name).pathname, start: entry.startTime, end: entry.responseEnd }));
          return { first, second, fcp, graphics, ...window.strandTiming };
        });
        for (const pass of [measurement.first, measurement.second]) {
          pass.p95 = p95(pass.frames);
          pass.max = Math.max(...pass.frames);
        }
        runs.push({ build, pair: pair + 1, ...measurement });
        await context.close();
      }
      await writeFile(output, JSON.stringify(results, null, 2));
    }
  } finally {
    await browser.close();
  }
}
