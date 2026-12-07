import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBarberPrices } from '../integrations/easyweek/prices.js';

const barber = { slug: 'liubov-zainchkovska', easyweekId: 319649 };
const services = [{ id: 'clipper', durationMin: 60, prices: { [barber.slug]: 1000 } }];
const mapping = { clipper: 961496 };
const offer = {
  id: 961496, employee_ids: [319649], currency: 'UAH', price: 105050, duration: 60,
  live: true, live_in_widget: true, is_price_hidden: false, starting_at: false,
};
const catalog = (...variations) => ({ data: [{ variations }], meta: { current_page: 1, last_page: 1 } });

test('reads the published price in hryvnias for the exact barber and service', () => {
  assert.deepEqual(readBarberPrices(barber, services, mapping, catalog(offer)), { clipper: 1050.5 });
});

test('refuses to publish mismatched, incomplete or hidden tariffs', () => {
  for (const change of [
    { employee_ids: [42] }, { currency: 'EUR' }, { price: null }, { price: '105050' },
    { is_price_hidden: true }, { live_in_widget: false }, { duration: 30 }, { starting_at: true },
  ]) {
    assert.throws(() => readBarberPrices(barber, services, mapping, catalog({ ...offer, ...change })), /clipper/);
  }
  assert.throws(() => readBarberPrices(barber, services, mapping, catalog()), /clipper/);
  assert.throws(() => readBarberPrices(barber, services, mapping, catalog(offer, offer)), /961496/);
  assert.throws(() => readBarberPrices(barber, services, mapping, catalog(offer, { ...offer, id: 100 })), /100/);
  const incomplete = catalog(offer);
  incomplete.meta.last_page = 2;
  assert.throws(() => readBarberPrices(barber, services, mapping, incomplete), /catalog/);
});
