import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { site } from '../src/data/site.js';
import easyweekPrices from '../src/data/easyweek-prices.json' with { type: 'json' };
import { easyweekLink } from '../src/lib/easyweek.js';
import { formatDuration, formatPriceRange, formatServicePrice } from '../src/lib/format.js';
import { applyPrices } from '../src/lib/pricing.js';
import { isolate } from './refinement-fixtures.mjs';

applyPrices(easyweekPrices);

// Run against a local production preview with Playwright installed in the QA environment.
const require = createRequire(import.meta.url);
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = new URL(process.argv[2] || 'http://127.0.0.1:4173/');
const buildFixture = process.env.STRAND_BUILD_FIXTURE;
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const normalize = value => value.replace(/\s+/g, ' ').trim();
const includes = (text, value) => assert.ok(normalize(text).toLowerCase().includes(normalize(value).toLowerCase()), JSON.stringify({ text, value }));

async function checkWidget(page) {
  const provider = new URL(site.booking.externalUrl).origin;
  const isEasyWeek = url => url.origin === provider;
  const requests = [];
  await page.route(isEasyWeek, route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><h1>EasyWeek</h1>' });
  });
  await page.goto(base.href);
  await page.locator('header').waitFor();
  assert.deepEqual(requests, [], 'EasyWeek stays unloaded until a booking action');

  const row = page.locator('#services details').filter({ has: page.getByText(site.services.find(service => service.id === 'haircut').name, { exact: true }) });
  const summary = row.locator('summary');
  await summary.click();
  const url = easyweekLink('oleh-dok', 'haircut').url;
  const offer = row.getByRole('link').filter({ hasText: site.team.find(member => member.slug === 'oleh-dok').name });
  await offer.click();
  const dialog = page.getByRole('dialog', { name: site.ui.form.title });
  await dialog.frameLocator('iframe').getByRole('heading', { name: 'EasyWeek' }).waitFor();
  const expected = new URL(url);
  expected.searchParams.set('ref', 'embed_widget');
  assert.deepEqual(requests, [expected.href]);
  assert.equal(await dialog.getByRole('link', { name: site.ui.bookingWidget.openDirect }).getAttribute('href'), url);
  assert.equal(page.url(), base.href);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await offer.evaluate(el => el === document.activeElement));
  await summary.click();
  await page.unroute(isEasyWeek);
}

async function checkPrices(page) {
  for (const service of site.services) {
    const row = page.locator('#services details').filter({ has: page.getByText(service.name, { exact: true }) });
    const summary = row.locator('summary');
    includes(await summary.innerText(), formatPriceRange(service.prices, { from: service.from }));
    includes(await summary.innerText(), formatDuration(service.durationMin));
    await summary.click();
    await row.locator('li a').first().waitFor();
    for (const member of site.team.filter(member => member.slug in service.prices)) {
      const offer = row.locator('li a').filter({ hasText: member.name });
      includes(await offer.innerText(), formatServicePrice(service, member.slug));
      assert.equal(await offer.getAttribute('href'), easyweekLink(member.slug, service.id).url);
    }
  }
  for (const member of site.team) {
    await page.locator('#team').getByRole('button', { name: member.name, exact: true }).click();
    const profile = page.getByRole('dialog');
    for (const service of site.services.filter(service => member.slug in service.prices)) {
      const url = easyweekLink(member.slug, service.id).url;
      const text = await profile.locator('a').evaluateAll((links, href) => links.find(link => link.href === href)?.innerText, url);
      assert.ok(text, member.name + ' / ' + service.name);
      includes(text, formatDuration(service.durationMin));
      includes(text, formatServicePrice(service, member.slug));
    }
    await page.keyboard.press('Escape');
    await profile.waitFor({ state: 'detached' });
  }
}

async function checkPortfolio(page) {
  await page.getByRole('button', { name: site.ui.works.toGrid, exact: true }).click();
  const buttons = page.locator('#works-grid button');
  assert.equal(await buttons.count(), site.works.length);
  assert.ok(await buttons.first().evaluate(el => el === document.activeElement));
  await buttons.first().click();
  const dialog = page.getByRole('dialog');
  for (const [index, work] of site.works.entries()) {
    await dialog.getByText(`${index + 1} / ${site.works.length}`, { exact: true }).waitFor();
    const image = dialog.getByAltText(work.alt, { exact: true });
    await image.evaluate(el => el.decode());
    assert.ok((await image.getAttribute('src')).endsWith(work.src));
    await page.keyboard.press('ArrowRight');
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  assert.ok(await buttons.first().evaluate(el => el === document.activeElement));
}

async function checkFallback(page) {
  await page.route('**/assets/index-*.js', route => route.abort());
  await page.goto(base.href);
  assert.equal(await page.locator('[data-hero-action=call]').getAttribute('href'), 'tel:' + site.phone);
  assert.equal(await page.locator('[data-hero-action=book]').getAttribute('href'), site.booking.externalUrl);
  assert.equal(await page.locator('[data-hero-action=book]').getAttribute('target'), null);
  await page.locator('[data-hero-action=services]').tap();
  for (const [index, service] of site.services.entries()) {
    const row = page.locator('#services details').nth(index);
    includes(await row.locator('summary').innerText(), service.name);
    await row.locator('summary').click();
    for (const member of site.team.filter(member => member.slug in service.prices)) {
      includes(await row.locator('li').filter({ hasText: member.name }).innerText(), formatServicePrice(service, member.slug));
    }
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : { executablePath: process.env.STRAND_WEBKIT });
  try {
    const context = await browser.newContext({
      ...devices[engine === chromium ? 'Pixel 7' : 'iPhone 13'], viewport: { width: 390, height: 844 },
    });
    if (buildFixture) await isolate(context, base, buildFixture, true);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    await checkWidget(page);
    await checkPrices(page);
    await checkPortfolio(page);
    await checkFallback(page);
    console.log(engine.name(), browser.version(), 'passed booking widget, catalog, profile, gallery and JS-failure journeys');
  } finally {
    await browser.close();
  }
}
