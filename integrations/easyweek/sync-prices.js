import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { chromium } from 'playwright';
import { site } from '../../src/data/site.js';
import { easyweekLink } from '../../src/lib/easyweek.js';
import { comparePrices, inspectBarberPrices } from './prices.js';

const snapshot = new URL('../../src/data/easyweek-prices.json', import.meta.url);
const publicWidget = new URL(site.booking.externalUrl);
const catalogPath = `/api/v1/bookings/widgets/company${publicWidget.pathname}/services`;
const prices = Object.fromEntries(site.services.map(({ id }) => [id, {}]));
const previous = JSON.parse(await readFile(snapshot, 'utf8'));
const check = process.argv.includes('--check');
const showAll = process.argv.includes('--all');
const issues = [];
const timeout = 15_000;
let catalogsRead = 0;

// shortcut: reads the guest widget's catalog response. Switch to EasyWeek's official API if the widget schema changes and API access is available.
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ locale: 'uk-UA' });
  for (const barber of site.team) {
    const page = await context.newPage();
    try {
      const [response] = await Promise.all([
        page.waitForResponse(response => {
          const url = new URL(response.url());
          return url.origin === publicWidget.origin && url.pathname === catalogPath
            && url.searchParams.get('user') === String(barber.easyweekId);
        }, { timeout }),
        page.goto(easyweekLink(barber.slug).url, { waitUntil: 'domcontentloaded', timeout }),
      ]);
      if (!response.ok()) throw new Error(`віджет EasyWeek повернув HTTP ${response.status()}`);
      const catalog = inspectBarberPrices(barber, site.services, site.booking.externalServices[barber.slug], await response.json());
      catalogsRead++;
      for (const [id, price] of Object.entries(catalog.prices)) prices[id][barber.slug] = price;
      for (const issue of catalog.issues) issues.push(`${barber.name} · ${issue}`);
    } catch (error) {
      issues.push(`${barber.name} · каталог EasyWeek не вдалося перевірити — ${error.message.split('\n')[0]}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const comparisons = comparePrices(previous, prices, site.services);
const changed = comparisons.filter(price => price.saved !== price.live);
const checked = Object.values(prices).reduce((total, row) => total + Object.keys(row).length, 0);
const expected = site.services.reduce((total, service) => total + Object.keys(service.prices).length, 0);
console.log(`Звірено тарифів ${checked}/${expected} · Прочитано каталогів майстрів ${catalogsRead}/${site.team.length} · Розбіжностей цін ${changed.length} · Проблем каталогу ${issues.length}`);

const amount = value => value == null ? '—' : `${value} ₴`;
for (const price of showAll ? comparisons : changed) {
  const barber = site.team.find(({ slug }) => slug === price.barber)?.name ?? price.barber;
  const service = site.services.find(({ id }) => id === price.service)?.name ?? price.service;
  const remote = price.live === undefined ? 'позиції немає в каталозі сайту' : `EasyWeek ${amount(price.live)}`;
  console.log(`${barber} · ${service} — сайт ${amount(price.saved)}, ${remote}`);
}
for (const issue of issues) console.error(issue);

if (issues.length) {
  process.exitCode = 1;
} else if (!isDeepStrictEqual(prices, previous)) {
  if (check) {
    if (!changed.length) console.error('Структура збереженого прайсу різниться з каталогом сайту.');
    process.exitCode = 1;
  } else {
    const temporary = new URL(`easyweek-prices-${randomUUID()}.tmp`, snapshot);
    try {
      await writeFile(temporary, JSON.stringify(prices, null, 2) + '\n');
      await rename(temporary, snapshot);
    } finally {
      await rm(temporary, { force: true });
    }
  }
}
