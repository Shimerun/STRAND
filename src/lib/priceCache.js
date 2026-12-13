import { normalizePrices } from './pricing.js';

export const PRICE_CACHE_MAX_AGE = 60 * 60 * 1000;
const SCHEMA = 1;

export function priceSnapshot(table, syncedAt = Date.now()) {
  const prices = normalizePrices(table);
  return prices ? { schema: SCHEMA, syncedAt, prices } : null;
}

export function readPriceSnapshot(snapshot, now = Date.now()) {
  if (snapshot?.schema !== SCHEMA || !Number.isSafeInteger(snapshot.syncedAt) ||
    snapshot.syncedAt > now || now - snapshot.syncedAt >= PRICE_CACHE_MAX_AGE) return null;
  return priceSnapshot(snapshot.prices, snapshot.syncedAt);
}
