import { useEffect, useSyncExternalStore } from 'react';
import { fetchPrices, hasPriceFeed } from './booking.js';
import { PRICE_CACHE_MAX_AGE, priceSnapshot, readPriceSnapshot } from './priceCache.js';
import { applyPrices, priceStatus, pricesVersion, subscribePrices } from './pricing.js';

const CACHE_KEY = 'strand:prices';

/** Re-renders the caller whenever live prices arrive; returns their version (use it in memo deps). */
export function usePricesVersion() {
  return useSyncExternalStore(subscribePrices, pricesVersion, () => 0);
}

export function usePriceStatus() {
  return useSyncExternalStore(subscribePrices, priceStatus, priceStatus);
}

// Storage may be blocked (private mode, site data off): prices then simply come from the sheet each time.
function readCache() {
  try {
    const snapshot = readPriceSnapshot(JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null'));
    if (!snapshot) localStorage.removeItem(CACHE_KEY);
    return snapshot;
  } catch {
    return null;
  }
}

function writeCache(snapshot) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Not remembered; the next visit loads them from the sheet again.
  }
}

export function useLivePrices(ready) {
  useEffect(() => {
    if (!ready || !hasPriceFeed) return undefined;
    let alive = true;
    let pending = false;
    let expires = 0;
    let current = null;
    function expireIfNeeded() {
      if (!current || current.syncedAt + PRICE_CACHE_MAX_AGE > Date.now()) return;
      clearTimeout(expires);
      current = null;
      applyPrices(null);
    }
    function show(snapshot, source) {
      clearTimeout(expires);
      current = snapshot;
      applyPrices(snapshot.prices, source);
      expires = window.setTimeout(() => {
        expireIfNeeded();
        if (!document.hidden) refresh();
      }, Math.max(0, snapshot.syncedAt + PRICE_CACHE_MAX_AGE - Date.now()));
    }
    async function refresh() {
      expireIfNeeded();
      if (pending) return;
      pending = true;
      try {
        const snapshot = priceSnapshot(await fetchPrices());
        if (!alive) return;
        if (snapshot) {
          writeCache(snapshot);
          show(snapshot, 'live');
          return;
        }
      } catch (error) {
        if (alive) console.warn('[prices] could not load prices from the sheet:', error);
      } finally {
        pending = false;
      }
      if (!alive) return;
      expireIfNeeded();
      if (current) applyPrices(current.prices, 'cached');
    }
    const refreshOnReturn = () => { if (!document.hidden) refresh(); };
    const cached = readCache();
    if (cached) show(cached, 'cached');
    refresh();
    window.addEventListener('focus', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      alive = false;
      clearTimeout(expires);
      window.removeEventListener('focus', refreshOnReturn);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, [ready]);
  return usePricesVersion();
}
