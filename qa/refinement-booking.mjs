import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { site } from '../src/data/site.js';
import { PRICE_CACHE_MAX_AGE } from '../src/lib/priceCache.js';
import { isolate } from './refinement-fixtures.mjs';

const [build] = process.argv.slice(2);
const url = new URL('http://127.0.0.1:4194/STRAND/');
const endpoint = 'https://booking.strand.test';
const { form, services, cta } = site.ui;
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  let busy = { ok: true, busy: [{ time: '25:00', date: '2026-12-11', barber: 'oleh-dok' }] };
  let prices = { ok: true, prices: { haircut: { 'oleh-dok': 990 } } };
  let submit = { ok: false, error: 'server' };
  const posts = [];
  await isolate(context, url, build, true, (route, request) => {
    if (request.origin !== endpoint) return route.fulfill({ status: 204 });
    const headers = { 'access-control-allow-origin': '*' };
    if (route.request().method() === 'POST') {
      posts.push(route.request().postDataJSON());
      return route.fulfill({ headers, json: submit });
    }
    const action = request.searchParams.get('action');
    return route.fulfill({ headers, json: action === 'prices' ? prices : action === 'busy' ? busy : { ok: false } });
  });
  const page = await context.newPage();
  const rightNow = new Date('2026-12-11T08:00:00Z');
  await page.clock.setFixedTime(rightNow);
  await page.goto(url.href);

  const priceRow = page.locator('#services details').first();
  await priceRow.locator('summary').click();
  const offer = priceRow.locator('li button');
  await offer.filter({ hasText: '990' }).waitFor();
  assert.equal(await offer.count(), 1, 'a barber omitted from the sheet row is unavailable');
  await offer.click();
  const booking = page.locator('#booking');
  assert.equal(await booking.locator('input[name="barber"]:checked').getAttribute('value'), 'oleh-dok');
  assert.match(await booking.getByRole('combobox').innerText(), /990/);

  await booking.getByText(form.slots.loadFailed).waitFor();
  assert.equal(await booking.locator('input[name="time"]').count(), 0);
  assert.ok(await booking.locator('a[href^="tel:"]').first().isVisible());
  busy = { ok: true, busy: [] };
  await booking.getByRole('button', { name: form.slots.retry, exact: true }).click();
  const slot = booking.locator('label:has(input[name="time"])').first();
  await slot.click();
  await booking.locator('input[name="name"]').fill('Тест STRAND');
  await booking.locator('input[type="tel"]').fill('+380 67 123 45 67');

  const sendTwice = () => booking.locator('form').evaluate(element => {
    element.requestSubmit();
    element.requestSubmit();
  });
  await sendTwice();
  await booking.getByText(form.errorText).waitFor();
  assert.equal(posts.length, 1);
  assert.equal(await booking.getByText(form.success).count(), 0);
  submit = { ok: true };
  await sendTwice();
  await booking.getByText(form.success).waitFor();
  assert.equal(posts.length, 2);
  assert.equal(posts[1].barber, 'oleh-dok');
  assert.equal(posts[1].service, 'haircut');
  await booking.getByRole('button', { name: cta.bookAgain, exact: true }).click();
  await booking.locator('form').waitFor();

  prices = { ok: false };
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.locator('#services').getByText(services.priceNotice.cached).waitFor({ state: 'attached' });
  await page.clock.setFixedTime(new Date(rightNow.getTime() + PRICE_CACHE_MAX_AGE));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.locator('#services').getByText(services.priceNotice.fallback).waitFor({ state: 'attached' });
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('strand:prices')));
  assert.equal(state.syncedAt, rightNow.getTime());
  assert.equal(await offer.filter({ hasText: '990' }).count(), 0);
  await page.reload();
  await page.locator('#services').getByText(services.priceNotice.fallback).waitFor({ state: 'attached' });
  await page.waitForFunction(() => localStorage.getItem('strand:prices') === null);
  console.log('Chrome: price feed, expiration, availability fail-closed, phone fallback, stable selection and one POST per attempt passed.');
} finally {
  await browser.close();
}
