import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comparePrices, inspectBarberPrices } from '../integrations/easyweek/prices.js';

const barber = { slug: 'liubov-zainchkovska', easyweekId: 319649 };
const services = [{ id: 'clipper', durationMin: 60, prices: { [barber.slug]: 1000 } }];
const mapping = { clipper: 961496 };
const offer = {
  id: 961496, employee_ids: [319649], currency: 'UAH', price: 105050, duration: 60,
  live: true, live_in_widget: true, is_price_hidden: false, starting_at: false,
};
const catalog = (...variations) => ({ data: [{ variations }], meta: { current_page: 1, last_page: 1 } });

test('reads the published price in hryvnias for the exact barber and service', () => {
  assert.deepEqual(inspectBarberPrices(barber, services, mapping, catalog(offer)), { prices: { clipper: 1050.5 }, issues: [] });
});

test('reports hidden or invalid offers and refuses incomplete catalogs', () => {
  for (const change of [
    { employee_ids: [42] }, { currency: 'EUR' }, { price: null }, { price: '105050' },
    { is_price_hidden: true }, { live_in_widget: false },
  ]) {
    const result = inspectBarberPrices(barber, services, mapping, catalog({ ...offer, ...change }));
    assert.deepEqual(result.prices, {});
    assert.match(result.issues[0], /clipper/);
  }
  assert.throws(() => inspectBarberPrices(barber, services, mapping, catalog(offer, offer)), /961496/);
  const incomplete = catalog(offer);
  incomplete.meta.last_page = 2;
  assert.throws(() => inspectBarberPrices(barber, services, mapping, incomplete), /catalog/);
});

test('reports missing, changed and unmapped services while retaining usable prices', () => {
  const withBeard = [...services, { id: 'beard', durationMin: 60, prices: { [barber.slug]: 500 } }];
  const offers = catalog({ ...offer, duration: 30, starting_at: true }, { ...offer, id: 100, title: 'Укладання' });
  const result = inspectBarberPrices(barber, withBeard, { ...mapping, beard: 200 }, offers);

  assert.deepEqual(result.prices, { clipper: 1050.5 });
  assert.equal(result.issues.length, 3);
  assert.match(result.issues[0], /clipper.*тривалість/);
  assert.match(result.issues[1], /beard.*відсутня/);
  assert.match(result.issues[2], /100.*Укладання/);
});

test('compares additions, changes and stale saved prices without treating unread prices as removals', () => {
  const configured = [
    { id: 'clipper', prices: { [barber.slug]: 1000, unread: 500 } },
    { id: 'styling', prices: { [barber.slug]: 150 } },
  ];
  const saved = { clipper: { [barber.slug]: 1000, unread: 500, retired: 400 } };
  const live = { clipper: { [barber.slug]: 1050.5 }, styling: { [barber.slug]: 150 } };

  assert.deepEqual(comparePrices(saved, live, configured), [
    { service: 'clipper', barber: barber.slug, saved: 1000, live: 1050.5 },
    { service: 'clipper', barber: 'retired', saved: 400, live: undefined },
    { service: 'styling', barber: barber.slug, saved: undefined, live: 150 },
  ]);
});
