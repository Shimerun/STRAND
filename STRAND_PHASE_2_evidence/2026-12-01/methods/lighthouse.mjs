import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const modules = join(process.env.LOCALAPPDATA, 'npm-cache/_npx/8003d8991b0d346b/node_modules');
const require = createRequire(import.meta.url);
const { launch } = await import(pathToFileURL(join(modules, 'chrome-launcher/dist/index.js')));
const { default: lighthouse } = await import(pathToFileURL(join(modules, 'lighthouse/core/index.js')));
const [phase = 'baseline', port = '4390', count = '3'] = process.argv.slice(2);
for (let sample = 1; sample <= Number(count); sample++) {
  const chrome = await launch({ chromePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', chromeFlags: ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--disable-background-timer-throttling', '--disable-component-update'], logLevel: 'silent' });
  try {
    const { lhr, artifacts } = await lighthouse('http://127.0.0.1:' + port + '/', {
      port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'seo'],
      blockedUrlPatterns: ['*google.com/maps*', '*audit.invalid*'],
      screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 1.75, disabled: false },
      throttlingMethod: 'simulate', throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 },
    });
    await writeFile(new URL('./' + phase + '-lh' + sample + '.json', import.meta.url), JSON.stringify(lhr));
    const keys = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'total-byte-weight', 'server-response-time', 'mainthread-work-breakdown', 'bootup-time'];
    console.log(phase, sample, lhr.lighthouseVersion, JSON.stringify(Object.fromEntries([...Object.entries(lhr.categories).map(([key, item]) => [key, item.score]), ...keys.map(key => [key,lhr.audits[key]?.numericValue])])));
  } finally {
    await chrome.kill();
  }
}
