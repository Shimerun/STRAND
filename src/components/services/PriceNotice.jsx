import { site } from '../../data/site.js';
import { externalBookingUrl } from '../../lib/booking.js';
import { usePriceStatus } from '../../lib/livePrices.js';

export default function PriceNotice({ className = '' }) {
  const status = usePriceStatus();
  const notice = site.ui.services.priceNotice[externalBookingUrl ? 'easyweek' : status];
  return notice ? <p className={`text-sm leading-relaxed text-concrete ${className}`}>{notice}</p> : null;
}
