import React from 'react';
import { motion } from 'framer-motion';
import { site } from '../../data/site.js';
import { BOOKING_ID, scrollToId } from '../../lib/scroll.js';
import { formatDuration, formatPrice, formatPriceRange } from '../../lib/format.js';
import { EVENTS } from '../../lib/track.js';
import Button from '../Button.jsx';
import Img from '../Img.jsx';
import OpenBadge from '../OpenBadge.jsx';
import PhoneIcon from '../PhoneIcon.jsx';
import { useOpenEasyWeek } from '../booking/EasyWeekWidget.jsx';
import HeroLayout, { HERO_DESKTOP_MEDIA, HERO_PHOTO, portraitSources } from './HeroLayout.js';

const SERVICES_ID = 'services';
const PHONE = 'tel:' + site.phone;
const HIDDEN_BADGE = 'invisible inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium uppercase tracking-heading';

function followSection(event, id) {
  // A link used before the rest of the page mounts leaves a hash for usePlaceOnLoad.
  if (!document.getElementById(id) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  scrollToId(id);
}

// A native fragment still offers booking by phone if the form's JavaScript fails to load.
export function HeroBookingFallback() {
  return (
    <section id={BOOKING_ID} tabIndex={-1} aria-label={site.ui.form.title}
      className="mx-auto hidden max-w-6xl py-8 pl-[var(--content-left)] pr-[var(--content-gutter)] target:block">
      <Button href={PHONE} magnetic={false}>{site.ui.cta.bookByPhone}</Button>
    </section>
  );
}

export function HeroPriceFallback({ prices, form }) {
  const notice = site.ui.services.priceNotice[!form && site.booking.externalUrl ? 'easyweek' : 'fallback'];
  return (
    <section id={SERVICES_ID} tabIndex={-1} className="mx-auto hidden max-w-3xl px-5 py-8 target:block">
      <h2>{site.ui.cta.services}</h2>
      <p className="mt-2 text-sm text-concrete">{notice}</p>
      {site.services.map(service => {
        const row = prices?.[service.id] ?? service.prices;
        return (
          <details key={service.id} className="border-b border-line">
            <summary className="cursor-pointer py-4 font-bold">
              {service.name} · {formatPriceRange(row, { from: service.from })} · {formatDuration(service.durationMin)}
            </summary>
            {service.note && <p>{service.note}</p>}
            <ul className="space-y-2 py-3">
              {site.team.filter(member => Object.hasOwn(row, member.slug)).map(member => (
                <li key={member.slug}>{member.name} · {formatPrice(row[member.slug], { from: service.from })}</li>
              ))}
            </ul>
          </details>
        );
      })}
    </section>
  );
}

/** The painted face is shared by the build, hydrated hero and the decorative flap. */
export default function HeroContent({ photoUrl, mobilePhotoUrl, smallPhotoUrl, desktopPhoto, video, form, initial = false, parallaxY, copy = false, ctaAway, actionsAvailable = true }) {
  const { cta, status } = site.ui;
  const external = !form && site.booking.externalUrl;
  const openEasyWeek = useOpenEasyWeek();
  const openWidget = external && !copy ? openEasyWeek : undefined;
  const phoneOnly = !form && !external;
  const tabIndex = copy ? -1 : undefined;
  const badge = initial ? (
    <span aria-hidden="true" className={HIDDEN_BADGE}>
      <span className="h-1.5 w-1.5" />{status.reopens.replace('{time}', '00:00')}
    </span>
  ) : <OpenBadge />;

  return (
    <HeroLayout
      copy={copy}
      actionsAvailable={actionsAvailable}
      badge={badge}
      photo={
        <motion.div className={HERO_PHOTO + (parallaxY ? ' will-change-transform' : '')} style={parallaxY ? { y: parallaxY } : undefined}>
          <picture className="block h-full w-full">
            {photoUrl && <source media={HERO_DESKTOP_MEDIA} srcSet={photoUrl} width="1440" height="810" />}
            <Img src={desktopPhoto ? photoUrl : mobilePhotoUrl || photoUrl} srcSet={desktopPhoto ? undefined : portraitSources(smallPhotoUrl, mobilePhotoUrl)} sizes="100vw" alt={copy ? '' : site.ui.alt.hero} width={864} height={1080} priority
              checkEarlyFailure={!copy} className="h-full w-full object-contain object-[center_45%] lg:object-cover lg:object-center" />
          </picture>
          {video}
        </motion.div>
      }
    >
      <Button data-hero-action="book" tabIndex={tabIndex} href={form ? '#' + BOOKING_ID : external || PHONE}
        aria-haspopup={!initial && openWidget ? 'dialog' : undefined}
        magnetic={!initial} onClick={form && !initial ? (event) => followSection(event, BOOKING_ID) : openWidget}
        track={{ name: phoneOnly ? EVENTS.callClick : EVENTS.bookClick, where: 'hero' }}
        data-own-cta={(!ctaAway && !copy) || undefined}
        className={'[overflow-wrap:anywhere]' + (ctaAway ? ' relative' : '')}>
        {phoneOnly ? cta.bookByPhone : cta.book}
        {ctaAway && <motion.span aria-hidden="true" data-own-cta style={{ y: ctaAway }} className="pointer-events-none absolute inset-0" />}
      </Button>
      <div className="flex gap-3">
        <Button data-hero-action="services" tabIndex={tabIndex} variant="ghost" className="min-w-0 flex-1 !px-3 [overflow-wrap:anywhere]"
          href={'#' + SERVICES_ID} onClick={initial ? undefined : (event) => followSection(event, SERVICES_ID)}>{cta.services}</Button>
        {!phoneOnly && (
          <Button data-hero-action="call" tabIndex={tabIndex} variant="ghost" aria-label={cta.call}
            className="w-[48px] shrink-0 !px-0 lg:hidden" href={PHONE} track={{ name: EVENTS.callClick, where: 'hero' }}>
            <PhoneIcon />
          </Button>
        )}
      </div>
    </HeroLayout>
  );
}
