/** Read the whole public catalog for one barber or fail before updating any prices. */
export function readBarberPrices(barber, services, mapping, catalog) {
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
  for (const service of services.filter(service => Object.hasOwn(service.prices, barber.slug))) {
    const id = mapping?.[service.id];
    const offer = variants.get(id);
    const pair = `${barber.slug}/${service.id} (EasyWeek ID ${id})`;
    if (!offer || !Array.isArray(offer.employee_ids) || !offer.employee_ids.includes(barber.easyweekId)
        || offer.live !== true || offer.live_in_widget !== true || offer.is_price_hidden !== false) {
      throw new Error(`Missing or hidden offer for ${pair}`);
    }
    if (offer.duration !== service.durationMin || offer.starting_at !== Boolean(service.from)) {
      throw new Error(`Duration or price type changed for ${pair}. Review the service in site.js.`);
    }
    if (offer.currency !== 'UAH' || !Number.isSafeInteger(offer.price)
        || offer.price <= 0 || offer.price >= 10_000_000) {
      throw new Error(`Invalid UAH price for ${pair}`);
    }
    prices[service.id] = offer.price / 100;
    variants.delete(id);
  }
  if (variants.size) {
    throw new Error(`Unmapped EasyWeek IDs for ${barber.slug}: ${[...variants.keys()].join(', ')}`);
  }
  return prices;
}
