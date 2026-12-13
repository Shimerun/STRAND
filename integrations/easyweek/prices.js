/** Read one complete catalog, retaining valid prices alongside any issues found. */
export function inspectBarberPrices(barber, services, mapping, catalog) {
  if (catalog?.meta?.current_page !== 1 || catalog.meta.last_page !== 1
      || !Array.isArray(catalog.data) || !catalog.data.every(group => Array.isArray(group?.variations))) {
    throw new Error(`Incomplete EasyWeek catalog for ${barber.slug}`);
  }

  const variants = new Map();
  for (const offer of catalog.data.flatMap(group => group.variations)) {
    if (!Number.isSafeInteger(offer?.id) || variants.has(offer.id)) {
      throw new Error(`Invalid or duplicate EasyWeek service ID ${offer?.id} for ${barber.slug}`);
    }
    variants.set(offer.id, offer);
  }

  const prices = {};
  const issues = [];
  for (const service of services.filter(service => Object.hasOwn(service.prices, barber.slug))) {
    const id = mapping?.[service.id];
    const offer = variants.get(id);
    const label = service.name ?? service.id;
    const pair = `${label} (EasyWeek ID ${id})`;
    if (!Number.isSafeInteger(id)) {
      issues.push(`${label} — у каталозі сайту бракує ID EasyWeek`);
      continue;
    }
    variants.delete(id);
    if (!offer || !Array.isArray(offer.employee_ids) || !offer.employee_ids.includes(barber.easyweekId)
        || offer.live !== true || offer.live_in_widget !== true || offer.is_price_hidden !== false) {
      issues.push(`${pair} — послуга або ціна відсутня чи прихована у віджеті`);
      continue;
    }
    if (offer.duration !== service.durationMin || offer.starting_at !== Boolean(service.from)) {
      issues.push(`${pair} — різняться тривалість або позначка «від»`);
    }
    if (offer.currency !== 'UAH' || !Number.isSafeInteger(offer.price)
        || offer.price <= 0 || offer.price >= 10_000_000) {
      issues.push(`${pair} — ціна EasyWeek не є коректною сумою в гривнях`);
      continue;
    }
    prices[service.id] = offer.price / 100;
  }
  for (const offer of variants.values()) {
    const title = typeof offer.title === 'string' ? offer.title.replace(/\s+/g, ' ').trim() : '';
    issues.push(`Послуга EasyWeek без відповідника в каталозі сайту (ID ${offer.id})${title ? ` — ${title}` : ''}`);
  }
  return { prices, issues };
}

export function comparePrices(saved, live, services) {
  const expected = new Map(services.map(({ id, prices }) => [id, prices]));
  const comparisons = [];
  for (const service of new Set([...Object.keys(live), ...Object.keys(saved)])) {
    const before = saved[service] ?? {};
    const after = live[service] ?? {};
    for (const barber of new Set([...Object.keys(after), ...Object.keys(before)])) {
      // A missing result for a configured pair means its live price could not be verified.
      if (!Object.hasOwn(after, barber) && Object.hasOwn(expected.get(service) ?? {}, barber)) continue;
      comparisons.push({ service, barber, saved: before[barber], live: after[barber] });
    }
  }
  return comparisons;
}
