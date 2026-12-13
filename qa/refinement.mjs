import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'vite';
import { isolate } from './refinement-fixtures.mjs';

// Usage: node qa/refinement.mjs <build directory> <evidence directory> [baseline|candidate]
const [outDir, evidence, phase = 'candidate'] = process.argv.slice(2);
const fixtures = process.env.STRAND_FILE_FIXTURES === '1';
const server = fixtures ? null : await preview({ configFile: false, base: '/STRAND/', build: { outDir }, preview: { host: '127.0.0.1', port: 4194 } });
const url = new URL(`http://127.0.0.1:${server?.httpServer.address().port ?? 4194}/STRAND/`);
const browserPaths = Object.fromEntries(['WEBKIT', 'FIREFOX'].map(name => [name.toLowerCase(), process.env[`STRAND_${name}`]]));
const sizes = [[320, 568], [360, 800], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932],
  [667, 375], [768, 1024], [820, 1180], [1023, 768], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]];
const engines = [['chrome', chromium, { channel: 'chrome' }], ['edge', chromium, { channel: 'msedge' }],
  ['webkit', webkit, { executablePath: browserPaths.webkit }], ['firefox', firefox, { executablePath: browserPaths.firefox }]];
const result = {};
await mkdir(evidence, { recursive: true });

async function capture(page, name) {
  await page.screenshot({ path: join(evidence, `${name}.jpg`), quality: 82, animations: 'disabled', timeout: 12000 });
}

async function layout(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#contacts').waitFor({ state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const visible = element => element.getBoundingClientRect().width > 0 && !element.closest('[aria-hidden="true"]');
    const actions = [...document.querySelectorAll('[data-hero-action]')].filter(visible).map(element => {
      const rect = element.getBoundingClientRect();
      return { action: element.dataset.heroAction, width: Math.round(rect.width), height: Math.round(rect.height),
        inViewport: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.bottom <= innerHeight + 1 };
    });
    return { overflow: document.documentElement.scrollWidth - innerWidth, actions };
  });
}

async function journeys(page, name) {
  await layout(page, 390, 844);
  await page.locator('header button[aria-controls]').click();
  await capture(page, `${name}-menu`);
  await page.getByRole('dialog').locator('a[href="#services"]').click();
  await page.waitForFunction(() => location.hash === '#services' && document.activeElement?.id === 'services');
  const summary = page.locator('#services summary').first();
  await summary.scrollIntoViewIfNeeded();
  await summary.focus();
  await page.keyboard.press('Enter');
  const offer = page.locator('#services details[open] li a').first();
  await offer.waitFor();
  assert.match(await offer.getAttribute('href'), /booking\.easyweek\.com\.ua\/strand\/team\//);
  await capture(page, `${name}-price`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#services details[open]').first().waitFor({ state: 'attached' });
  if (phase === 'candidate') {
    const question = page.locator('#faq summary').first();
    await question.scrollIntoViewIfNeeded();
    await question.focus();
    await page.keyboard.press('Enter');
    const answer = page.locator('#faq details[open]');
    assert.equal(await answer.count(), 1);
    await answer.getByRole('link').waitFor();
    await capture(page, `${name}-faq`);
    await page.keyboard.press('Enter');
    assert.equal(await answer.count(), 0);
    assert.match(await page.locator('meta[name="strand-booking"]').getAttribute('content'), /^easyweek$/);
    await page.locator('#team button[aria-haspopup="dialog"]').first().click();
    const profile = page.getByRole('dialog');
    await profile.locator('a[href*="booking.easyweek"]:visible').first().waitFor();
    await capture(page, `${name}-profile`);
    await page.keyboard.press('Escape');
    await profile.waitFor({ state: 'detached' });
    await page.locator('#services').scrollIntoViewIfNeeded();
    await page.locator('[data-sticky-action="book"]').waitFor();
    await capture(page, `${name}-sticky`);
  }
  for (const width of (phase === 'candidate' ? [320, 390, 1024, 1440] : [390])) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(url.href);
    await page.locator('header').waitFor();
    await page.evaluate(async () => { document.documentElement.style.fontSize = '200%'; await document.fonts.ready; });
    const clipped = await page.evaluate(() => [...document.querySelectorAll('header a, header button, #top [data-hero-action]')]
      .filter(element => element.offsetWidth && !element.closest('[aria-hidden="true"]'))
      .filter(element => {
        const { left, right } = element.getBoundingClientRect();
        return left < -1 || right > innerWidth + 1;
      }).map(element => element.innerText || element.getAttribute('aria-label')));
    assert.deepEqual(clipped, [], `${width}px at 200% text size`);
    if (width === 390) await capture(page, `${name}-text-200`);
    if (phase === 'candidate' && width === 1024) {
      await page.locator('header button[aria-controls]').click();
      await page.getByRole('dialog').locator('a[href="#services"]').waitFor();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached' });
    }
  }
}

async function cut(page, name) {
  await page.addInitScript(() => {
    window.strandLongTasks = [];
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver(list => window.strandLongTasks.push(...list.getEntries().map(entry => ({ at: entry.startTime, ms: entry.duration })))).observe({ type: 'longtask', buffered: true });
    }
  });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  const timed = await page.evaluate(async () => {
    const root = document.querySelector('html');
    const started = performance.now();
    let last = started;
    const frames = [];
    await new Promise(resolve => {
      const tick = now => {
        const elapsed = now - started;
        const distance = Number(document.querySelector('[data-rest-top]')?.dataset.restTop) || innerHeight * 2;
        const progress = elapsed <= 1200 ? elapsed / 1200 : Math.max(0, 1 - (elapsed - 1200) / 1200);
        root.scrollTop = Math.round(distance * progress);
        frames.push(now - last);
        last = now;
        if (elapsed < 2500) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    return { frames, longTasks: window.strandLongTasks, resources: performance.getEntriesByType('resource')
      .filter(item => /Scissors3D|three\.module|\.glb|hero\.mp4/.test(item.name))
      .map(item => ({ name: new URL(item.name).pathname, start: item.startTime, bytes: item.encodedBodySize })) };
  });
  const states = [];
  for (const progress of [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 50, 20, 0]) {
    const state = await page.evaluate(async percent => {
      const underlay = document.querySelector('[data-rest-top]');
      scrollTo(0, Math.round(Number(underlay?.dataset.restTop) * percent / 100));
      for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
      const cover = document.querySelector('[data-hero-frame]');
      const flap = cover?.firstElementChild.children[1];
      return { progress: percent, y: scrollY, visibility: flap?.style.visibility,
        clip: flap?.firstElementChild.style.clipPath, transform: flap?.firstElementChild.style.transform };
    }, progress);
    if (states.length <= 10) await capture(page, `${name}-cut-${progress}`);
    states.push(state);
  }
  const sorted = timed.frames.filter(frame => frame >= 0).sort((a, b) => a - b);
  return { states, ...timed, max: sorted.at(-1), p95: sorted[Math.floor(sorted.length * 0.95)] };
}

async function graphicsFallback(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    await isolate(context, url, outDir, fixtures);
    const page = await context.newPage();
    await page.route('**/*.glb', route => route.abort());
    const rejected = page.waitForEvent('requestfailed', { predicate: request => request.url().endsWith('.glb') });
    await page.goto(url.href);
    await rejected;
    const blades = page.locator('.scissors-layer span[style*="poster.webp"]');
    await blades.first().waitFor();
    await page.waitForFunction(() => !document.querySelector('.scissors-layer canvas'));
    assert.equal(await blades.count(), 2);
    assert.ok(await page.locator('[data-hero-action="book"]').first().isVisible());
  } finally {
    await context.close();
  }
}

for (const [name, engine, options] of engines) {
  let browser;
  const checks = result[name] = {};
  try {
    browser = await engine.launch(options);
    checks.version = browser.version();
    const context = await browser.newContext({ reducedMotion: 'reduce', hasTouch: true });
    await isolate(context, url, outDir, fixtures);
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = checks.errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (new URL(response.url()).origin === url.origin && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    checks.matrix = [];
    for (const [width, height] of (name === 'chrome' || name === 'webkit' ? sizes : [[390, 844], [1440, 900]])) {
      checks.matrix.push({ width, height, ...await layout(page, width, height) });
      if (width === 320 || width === 390 || width === 1440) await capture(page, `${name}-${width}`);
    }
    assert.ok(checks.matrix.every(row => row.overflow <= 0), 'Horizontal overflow');
    if (name === 'chrome' || name === 'webkit') {
      try { await journeys(page, name); checks.journeys = 'passed'; }
      catch (error) { checks.journeys = error.message; }
      if (name === 'chrome') {
        for (const id of ['about', 'team', 'works', 'reviews', 'booking', 'contacts', 'footer']) {
          await page.locator(id === 'footer' ? 'footer' : `#${id}`).scrollIntoViewIfNeeded();
          await capture(page, `chrome-section-${id}`);
        }
      }
      const motion = await browser.newContext({ viewport: name === 'webkit' ? { width: 393, height: 852 } : { width: 1440, height: 900 }, hasTouch: name === 'webkit' });
      await isolate(motion, url, outDir, fixtures);
      checks.cut = await cut(await motion.newPage(), name);
      await motion.close();
      if (phase === 'candidate' && name === 'chrome') {
        await graphicsFallback(browser);
        checks.graphicsFallback = 'passed';
      }
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    checks.failure = error.message;
  } finally {
    await browser?.close();
    await writeFile(join(evidence, 'checks.json'), JSON.stringify(result, null, 2));
    console.log(name, checks.version, checks.matrix?.length, checks.failure ?? checks.journeys ?? 'passed');
  }
}

await server?.close();
if (Object.values(result).some(check => check.failure || (check.journeys && check.journeys !== 'passed'))) process.exitCode = 1;
