import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { chromium } from 'playwright';
import { site } from '../../src/data/site.js';
import { easyweekLink } from '../../src/lib/easyweek.js';
import { readBarberPrices } from './prices.js';

const snapshot = new URL('../../src/data/easyweek-prices.json', import.meta.url);
const publicWidget = new URL(site.booking.externalUrl);
const catalogPath = `/api/v1/bookings/widgets/company${publicWidget.pathname}/services`;
const prices = Object.fromEntries(site.services.map(({ id }) => [id, {}]));

// shortcut: reads the guest widget's catalog response. Switch to EasyWeek's official API if the widget schema changes and API access is available.
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ locale: 'uk-UA' });
  for (const barber of site.team) {
    const [response] = await Promise.all([
      page.waitForResponse(response => {
        const url = new URL(response.url());
        return url.origin === publicWidget.origin && url.pathname === catalogPath
          && url.searchParams.get('user') === String(barber.easyweekId);
      }),
      page.goto(easyweekLink(barber.slug).url, { waitUntil: 'domcontentloaded' }),
    ]);
    if (!response.ok()) throw new Error(`EasyWeek catalog returned HTTP ${response.status()} for ${barber.slug}`);
    const offers = readBarberPrices(barber, site.services, site.booking.externalServices[barber.slug], await response.json());
    for (const [id, price] of Object.entries(offers)) prices[id][barber.slug] = price;
  }
} finally {
  await browser.close();
}

const previous = JSON.parse(await readFile(snapshot, 'utf8'));
const checked = Object.values(prices).reduce((total, row) => total + Object.keys(row).length, 0);
const changed = [];
for (const [id, row] of Object.entries(prices)) {
  for (const [barber, price] of Object.entries(row)) {
    if (price !== previous[id]?.[barber]) changed.push(`${barber}/${id}: ${previous[id]?.[barber] ?? '—'} → ${price} ₴`);
  }
}
console.log(`Checked ${checked} EasyWeek tariffs. ${changed.length} price differences.`);
for (const line of changed) console.log(line);

if (!isDeepStrictEqual(prices, previous)) {
  if (process.argv.includes('--check')) {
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
