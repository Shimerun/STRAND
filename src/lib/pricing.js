import { site } from '../data/site.js';

const servicesById = new Map(site.services.map((service) => [service.id, service]));
const fallbackPrices = new Map(site.services.map(({ id, prices }) => [id, prices]));
const slugs = new Set(site.team.map(({ slug }) => slug));
const MAX_PRICE = 100_000;

// Live prices: applyPrices swaps service.prices in place (every holder of a service object sees it) and bumps
// a version that components subscribe to (lib/livePrices.js) so they re-render.
let version = 0;
let status = 'fallback';
const listeners = new Set();

export const pricesVersion = () => version;
export const priceStatus = () => status;

export function subscribePrices(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function normalizePrices(table) {
  if (!isRecord(table)) return null;
  const normalized = {};
  for (const { id } of site.services) {
    const row = table[id];
    if (!isRecord(row)) continue;
    const prices = {};
    for (const [slug, value] of Object.entries(row)) {
      if (!slugs.has(slug) || (typeof value !== 'number' && typeof value !== 'string')) continue;
      const price = Number(value);
      if (Number.isFinite(price) && price > 0 && price < MAX_PRICE) prices[slug] = price;
    }
    if (Object.keys(prices).length) normalized[id] = prices;
  }
  return Object.keys(normalized).length ? normalized : null;
}

// Each response replaces the previous snapshot. As in Apps Script, a missing or empty row uses
// the original tariff, while a missing barber in a populated row means they no longer offer it.
export function applyPrices(table, source = 'live') {
  const normalized = normalizePrices(table);
  const nextStatus = !normalized ? 'fallback' : source === 'live' && Object.keys(normalized).length < site.services.length ? 'partial' : source;
  let changed = nextStatus !== status;
  status = nextStatus;
  for (const service of site.services) {
    const prices = normalized?.[service.id] ?? fallbackPrices.get(service.id);
    if (Object.keys(prices).length === Object.keys(service.prices).length &&
      Object.entries(prices).every(([slug, price]) => service.prices[slug] === price)) continue;
    service.prices = prices;
    changed = true;
  }
  if (!changed) return;
  version += 1;
  listeners.forEach((listener) => listener());
}

export function serviceById(serviceId) {
  return servicesById.get(serviceId) ?? null;
}

export const offers = (service, slug) => Object.hasOwn(service.prices, slug);

// Team members who offer the service, in team order.
export function barbersFor(service) {
  return site.team.map(({ slug }) => slug).filter((slug) => offers(service, slug));
}

export function priceFor(serviceId, slug) {
  return servicesById.get(serviceId)?.prices[slug] ?? null;
}

// Sum for several services at one barber; null when the barber does not offer one of them.
function totalPrice(services, slug) {
  let sum = 0;
  for (const service of services) {
    const price = service.prices[slug];
    if (price == null) return null;
    sum += price;
  }
  return sum;
}

// Price of a visit at the chosen barber; before one is chosen, "from" the cheapest of `candidates`.
export function visitPrice(services, barber, candidates) {
  const totals = (barber ? [barber] : candidates).map((slug) => totalPrice(services, slug)).filter((total) => total != null);
  if (services.length === 0 || totals.length === 0) return null;
  return { value: Math.min(...totals), from: !barber || services.some((service) => service.from === true) };
}

export function minPrice(service) {
  return Math.min(...Object.values(service.prices));
}

// "від" when the price depends on the barber or the listed price is only a starting point.
export function isFromPrice(service) {
  return service.from === true || new Set(Object.values(service.prices)).size > 1;
}

export function servicesFor(slug) {
  return site.services.filter((service) => offers(service, slug));
}
