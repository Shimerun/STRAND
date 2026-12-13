import { useState } from 'react';
import { site } from '../../data/site.js';
import { externalBookingUrl, externalChoiceFor } from '../../lib/booking.js';
import { useBooking } from '../../lib/bookingContext.jsx';
import { formatDuration, formatPrice, formatPriceRange } from '../../lib/format.js';
import { offers } from '../../lib/pricing.js';
import ArrowIcon from '../ArrowIcon.jsx';
import BookButton from '../BookButton.jsx';

const GROUP = 'price-menu'; // details that share a name close one another

// A plus that turns into a cross while its row is open.
function PlusIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className="text-concrete transition-[transform,color] duration-150 group-open/row:rotate-45 group-hover/row:text-text motion-reduce:transition-none"
    >
      <path d="M6 1v10M1 6h10" />
    </svg>
  );
}

// While booking goes through EasyWeek: what is left to choose there once a link opens it (choice: see booking.js).
function Handoff({ choice, id, className = '' }) {
  if (!externalBookingUrl) return null;
  return (
    <p id={id} className={`text-xs leading-relaxed text-concrete ${className}`}>
      {site.ui.cta.handoff[choice]}
    </p>
  );
}

/** A service's booking link in the price menu: the form (or EasyWeek) opens with the service chosen. */
function BookLink({ service }) {
  const { openBooking } = useBooking();
  const hintId = `handoff-${service.id}`;
  return (
    <>
      <BookButton
        variant="link"
        service={service.id}
        aria-describedby={externalBookingUrl ? hintId : undefined}
        track={{ where: 'price-menu', service: service.id }}
        onClick={() => openBooking({ service: service.id })}
      >
        <ArrowIcon className="transition-transform duration-150 motion-safe:group-hover:translate-x-1" />
      </BookButton>
      <Handoff id={hintId} choice={externalChoiceFor(null, service.id)} />
    </>
  );
}

/** Where the price depends on the barber: who does it for how much, each row booking with that barber. */
function BarberPrices({ service }) {
  const { openBooking } = useBooking();
  const barbers = site.team.filter(({ slug }) => offers(service, slug));
  const choices = barbers.map(({ slug }) => externalChoiceFor(slug, service.id));
  const commonHint = `handoff-${service.id}-barbers`;
  // One note for the list; a row that EasyWeek cannot open with the service chosen says so itself.
  const common = choices.includes('time') ? 'time' : choices[0];
  return (
    <>
      <Handoff id={commonHint} choice={common} className="mt-3" />
      <ul className="mt-4 border-t border-line">
        {barbers.map(({ slug, name }, index) => (
          <li key={slug} className="border-b border-line">
            <BookButton
              variant="link"
              className="w-full flex-wrap !justify-between gap-y-1 !normal-case !tracking-normal hover:bg-surface motion-reduce:transition-none"
              label={<span className="min-w-0 text-left [overflow-wrap:anywhere]"><span className="sr-only">{site.ui.cta.book}: </span>{name}</span>}
              barber={slug}
              service={service.id}
              aria-describedby={externalBookingUrl ? choices[index] === common ? commonHint : `${commonHint}-${slug}` : undefined}
              track={{ where: 'price-menu', service: service.id, barber: slug }}
              onClick={() => openBooking({ service: service.id, barber: slug })}
            >
              <span className="ml-auto flex max-w-full items-center gap-2 tabular-nums">
                <span className="min-w-0 [overflow-wrap:anywhere]">{formatPrice(service.prices[slug], { from: service.from })}</span>
                <ArrowIcon className="shrink-0 text-accent-light transition-transform duration-150 motion-safe:group-hover:translate-x-1" />
              </span>
            </BookButton>
            {choices[index] !== common && <Handoff id={`${commonHint}-${slug}`} choice={choices[index]} className="-mt-2 pb-3" />}
          </li>
        ))}
      </ul>
    </>
  );
}

function PriceRow({ service }) {
  // The summary and description are present immediately. Mount the booking controls once it opens.
  const [restored] = useState(() => history.state?.openService === service.id);
  const [visited, setVisited] = useState(restored);
  const serviceOnly = externalBookingUrl ? externalChoiceFor(null, service.id) === 'barber' : new Set(Object.values(service.prices)).size === 1;
  return (
    <li className="break-inside-avoid border-b border-line">
      <details open={restored} name={GROUP} className="group/row" onToggle={(event) => {
        if (event.currentTarget.open) {
          setVisited(true);
          history.replaceState({ ...history.state, openService: service.id }, '');
        } else if (history.state?.openService === service.id) {
          history.replaceState({ ...history.state, openService: null }, '');
        }
      }}>
        <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-start justify-between gap-x-4 gap-y-2 py-4 lg:flex-nowrap [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-[1_1_min(10ch,100%)] [overflow-wrap:anywhere] lg:flex-initial">
            <span className="block font-bold leading-snug">{service.name}</span>
            <span className="mt-1 block text-sm text-concrete">{formatDuration(service.durationMin)}</span>
            {/* Age limits and the consultation stay on the row itself, not behind the fold. */}
            {service.note && <span className="mt-1 block text-sm text-accent-light">{service.note}</span>}
          </span>
          <span className="ml-auto flex max-w-full items-center justify-end gap-3 text-right">
            <span className="min-w-0 font-bold tabular-nums [overflow-wrap:anywhere]">{formatPriceRange(service.prices, { from: service.from === true })}</span>
            <PlusIcon />
          </span>
        </summary>
        <div className="pb-5 pr-2 sm:pr-5">
          <p className="max-w-prose text-sm leading-relaxed text-concrete [overflow-wrap:anywhere]">{service.description}</p>
          {visited && <>
            <BarberPrices service={service} />
            {serviceOnly && <BookLink service={service} />}
          </>}
        </div>
      </details>
    </li>
  );
}

/**
 * The services that are not cards, as a price menu: name, time and price on one row; opening a row shows what
 * the service is and the way to book it (per barber when their prices differ). Native <details>, so it works without script and with a keyboard;
 * two columns from lg, each flowing on its own so an opened row never stretches its neighbour.
 */
export default function PriceMenu({ services }) {
  return (
    <ul className="price-menu border-t border-line lg:columns-2 lg:gap-x-16">
      {services.map((service) => <PriceRow key={service.id} service={service} />)}
    </ul>
  );
}
