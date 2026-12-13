import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPrices, normalizePrices, offers, priceFor, priceStatus, serviceById } from '../src/lib/pricing.js';
import { PRICE_CACHE_MAX_AGE, priceSnapshot, readPriceSnapshot } from '../src/lib/priceCache.js';

const now = Date.UTC(2026, 11, 10);
const haircut = { haircut: { 'oleh-dok': 990 } };

test('only validated prices reach the versioned cache', () => {
  assert.deepEqual(normalizePrices({
    ...haircut, unknown: { 'oleh-dok': 200 }, beard: { 'oleh-dok': true, 'roman-mykhailovskyi': '', 'dmytro-puhach': -1 },
    kids: { 'unknown-barber': 600 }, scissors: ['800'], styling: { 'oleh-dok': '150' },
  }), { ...haircut, styling: { 'oleh-dok': 150 } });
  assert.equal(priceSnapshot({ haircut: { 'oleh-dok': false } }, now), null);
});

test('unversioned, expired, future and invalid price snapshots are rejected', () => {
  const snapshot = priceSnapshot(haircut, now);
  assert.deepEqual(readPriceSnapshot(snapshot, now + PRICE_CACHE_MAX_AGE - 1), snapshot);
  assert.equal(readPriceSnapshot(snapshot, now + PRICE_CACHE_MAX_AGE), null);
  assert.equal(readPriceSnapshot(snapshot, now - 1), null);
  assert.equal(readPriceSnapshot(haircut, now), null);
  assert.equal(readPriceSnapshot({ ...snapshot, schema: 0 }, now), null);
  assert.equal(readPriceSnapshot({ ...snapshot, prices: [] }, now), null);
});

test('an empty or omitted sheet row resets a previous cached price to the base catalog', () => {
  const baseline = priceFor('haircut', 'oleh-dok');
  try {
    applyPrices(haircut, 'cached');
    assert.equal(priceFor('haircut', 'oleh-dok'), 990);
    assert.equal(priceStatus(), 'cached');
    assert.equal(offers(serviceById('haircut'), 'liubov-zainchkovska'), false);
    applyPrices({ haircut: {}, styling: { 'oleh-dok': 150 } });
    assert.equal(priceFor('haircut', 'oleh-dok'), baseline);
    assert.equal(priceStatus(), 'partial');
    applyPrices(null);
    assert.equal(priceStatus(), 'fallback');
    assert.equal(offers(serviceById('haircut'), 'liubov-zainchkovska'), true);
  } finally {
    applyPrices(null);
  }
});
