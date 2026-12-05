import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL(process.argv[2]);
const browser = await webkit.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(u => /^https?:$/.test(u.protocol) && u.origin !== url.origin, r => r.fulfill({ status: 204 }));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  const swipe = () => page.evaluate(() => {
    window.dispatchEvent(new Event('touchstart'));
    window.scrollTo(0, 140);
    window.dispatchEvent(new Event('touchend'));
  });
  await page.getByText(/1\/2 · Зачекай/).waitFor();
  await swipe();
  await page.getByText(/Прохід пропущено/).waitFor();
  await page.getByRole('link', { name: 'Повторити перевірку' }).click();
  for (let run = 0; run < 2; run++) {
    await page.getByRole('status').filter({ hasText: 'Проведи вгору' }).waitFor();
    await swipe();
    await page.getByRole('dialog').waitFor();
    if (run === 0) await page.getByText('Далі · другий свайп').click();
  }
  const pending = page.waitForEvent('download');
  await page.getByText('Зберегти JSON').click();
  const download = await pending;
  assert.equal(download.suggestedFilename(), 'strand-hero-pair.json');
  const { runs } = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.deepEqual(runs.map(r => r.pair), [{ version: 'phase4', valid: true }, { version: 'hotfix', valid: true }]);
  assert.notDeepEqual(runs[0].build, runs[1].build);
  for (const run of runs) {
    const cue = run.events.find(e => e[1] === 'swipe-cue')[0];
    const touch = run.events.find(e => e[1] === 'touchstart')[0];
    assert.ok(touch >= cue && run.samples.some(([ms, , y]) => ms >= touch && y > 0));
  }
  assert.deepEqual(errors, []);
  console.log('Paired WebKit export verified', runs.map(r => r.build));
} finally {
  await browser.close();
}
