import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL(process.argv[2] ?? 'http://127.0.0.1:4173/');
assert.ok(['localhost', '127.0.0.1'].includes(url.hostname));
const playing = () => {
  const video = document.querySelector('#top video');
  return video && !video.paused && video.readyState >= 2;
};

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url.href);
    const video = page.locator('#top video');
    await page.waitForFunction(playing, null, { timeout: 12000 });

    // Observe two full loops while leaving the page at the top.
    await page.evaluate(async () => {
      const video = document.querySelector('#top video');
      await new Promise((resolve, reject) => {
        let previous = video.currentTime;
        let loops = 0;
        let lastAdvance = performance.now();
        const check = now => {
          if (!video.isConnected || now - lastAdvance > 1500) {
            reject(Error('Video stopped before scrolling'));
            return;
          }
          if (video.currentTime < previous - 1) loops++;
          if (video.currentTime !== previous) lastAdvance = now;
          previous = video.currentTime;
          if (loops >= 2 && !video.paused && video.currentTime > 0.12) resolve();
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
        setTimeout(() => reject(Error('Video did not loop twice')), (video.duration * 2 + 5) * 1000);
      });
    });

    await page.evaluate(() => scrollTo(0, 240));
    await page.waitForFunction(() => document.querySelector('#top video')?.paused);
    assert.ok(await page.locator('#top canvas').evaluate(canvas => canvas.width > 300));
    const pausedAt = await video.evaluate(video => video.currentTime);
    await page.evaluate(() => scrollTo(0, 60));
    await page.waitForTimeout(300);
    assert.equal(await video.evaluate(video => video.paused), true);
    assert.equal(await video.evaluate(video => video.currentTime), pausedAt);

    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(playing);
    await page.getByRole('button', { name: 'Призупинити відео' }).click();
    await page.waitForFunction(() => document.querySelector('#top video')?.paused);
    await page.evaluate(() => scrollTo(0, 240));
    await page.waitForTimeout(200);
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole('button', { name: 'Відтворити відео' }).click();
    await page.waitForFunction(playing);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await video.waitFor({ state: 'detached' });

    const fallback = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await fallback.addInitScript(() => {
      // WebKit may fetch video outside Playwright's network routes.
      const observer = new MutationObserver(() => {
        const video = document.querySelector('#top video');
        if (!video) return;
        observer.disconnect();
        video.addEventListener('error', () => { document.documentElement.dataset.videoFailed = ''; }, { once: true });
        video.src = 'data:video/mp4;base64,AAAA';
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    await fallback.goto(url.href);
    await fallback.locator('html[data-video-failed]').waitFor({ state: 'attached', timeout: 8000 });
    await fallback.locator('#top video').waitFor({ state: 'detached' });
    await fallback.waitForFunction(() => document.querySelector('#top picture img')?.naturalWidth > 0);
    await fallback.locator('[data-hero-action="book"]').first().click({ trial: true });

    assert.deepEqual(errors, []);
    console.log(engine.name(), browser.version(), 'loop, scroll, manual pause, reduced motion and video fallback passed');
  } finally {
    await browser.close();
  }
}
