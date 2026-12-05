import { motion } from 'framer-motion';
import { site } from '../../data/site.js';
import { formatRating } from '../../lib/format.js';
import { hoverLift } from '../../lib/motion.js';
import ArrowIcon from '../ArrowIcon.jsx';
import InstagramIcon from '../InstagramIcon.jsx';
import Reveal from '../Reveal.jsx';
import StarIcon from '../StarIcon.jsx';
import BarberPhoto from './BarberPhoto.jsx';
import BarberWorks from './BarberWorks.jsx';
import { PHOTO_RADIUS, PHOTO_TRANSITION, barberPhoto, initials, photoLayoutId } from './photo.js';
import { usePrefersReducedMotion } from '../../lib/useMediaQuery.js';

const CARD = 'group relative flex w-[72%] shrink-0 snap-start flex-col hover:z-10 has-[:focus-visible]:z-10 sm:w-[44%] md:w-auto';
const CARD_SIZES = '(min-width: 1024px) 1440px, (min-width: 768px) calc((100vw - 108px) / 3), (min-width: 640px) calc(44vw - 26px), calc(72vw - 43px)';

function CardHeading({ barber, onOpen, compact = false }) {
  const { slug, name, rating } = barber;
  return (
    <div className={`flex items-start justify-between gap-3 ${compact ? 'flex-wrap gap-y-1 lg:flex-nowrap lg:gap-y-3' : ''}`}>
      <h3 className="min-w-0 max-w-full text-base normal-case leading-snug tracking-normal [overflow-wrap:anywhere]">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => onOpen(slug, event.currentTarget)}
          className="max-w-full text-left after:absolute after:inset-0 after:rounded focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-accent"
        >
          {name}
        </button>
      </h3>
      {rating != null && (
        <p className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-bold">
          <StarIcon />
          <span className="sr-only">{site.ui.team.rating}</span>
          {formatRating(rating)}
        </p>
      )}
    </div>
  );
}

function CardFooter({ barber }) {
  const { name, role, instagram } = barber;
  const { team } = site.ui;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 rounded border border-line px-2 py-0.5 text-xs font-medium uppercase tracking-heading text-concrete [overflow-wrap:anywhere]">{role}</span>
        {instagram && (
          <a
            href={instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${team.instagramProfile} — ${name}`}
            className="relative z-10 -mr-2 flex min-h-11 items-center gap-1.5 rounded px-2 text-xs font-medium text-concrete transition-colors duration-150 hover:text-text"
          >
            <InstagramIcon />
            {team.instagram}
          </a>
        )}
      </div>
      <ProfileCue />
    </>
  );
}

// Drawn as a button so it reads as one; the click is the name button's, stretched over the card.
function ProfileCue() {
  return (
    <span className="flex min-h-11 items-center justify-between gap-2 rounded border border-edge px-4 text-xs font-bold uppercase tracking-heading text-text transition-colors duration-300 group-hover:border-text group-hover:bg-text group-hover:text-bg">
      <span className="min-w-0 [overflow-wrap:anywhere]">{site.ui.team.profile}</span>
      <ArrowIcon className="shrink-0" />
    </span>
  );
}

/**
 * No portrait yet: a compact card (monogram, name, role, a few of the barber's own works when there are any, and
 * the profile action) instead of a portrait-sized box of initials. Its works are labelled as works: a haircut
 * never stands in for the person.
 */
function CompactCard({ barber, index, onOpen, reduce }) {
  return (
    <Reveal as="li" index={index} whileHover={reduce ? undefined : hoverLift} className={`${CARD} self-start rounded border border-line bg-bg p-3`}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-edge text-lg font-extrabold text-concrete">
          {initials(barber.name)}
        </span>
        <div className="w-full min-w-0 flex-1">
          <CardHeading barber={barber} onOpen={onOpen} compact />
        </div>
      </div>
      <BarberWorks barber={barber} />
      <CardFooter barber={barber} />
    </Reveal>
  );
}

export default function BarberCard({ barber, index, onOpen }) {
  const reduce = usePrefersReducedMotion();
  const { slug } = barber;
  if (!barberPhoto(slug)) return <CompactCard barber={barber} index={index} onOpen={onOpen} reduce={reduce} />;

  return (
    <Reveal as="li" index={index} whileHover={reduce ? undefined : hoverLift} className={CARD}>
      <div className="relative">
        <motion.div
          layoutId={reduce ? undefined : photoLayoutId(slug)}
          transition={PHOTO_TRANSITION}
          style={{ borderRadius: PHOTO_RADIUS }}
          className="overflow-hidden border border-line bg-bg"
        >
          {/* alt="": the name is the heading right below; a screen reader would read it twice. The portraits
              have the head in the upper third, so the crop keeps it (as in the profile and the booking form). */}
          <BarberPhoto
            barber={barber} alt="" sizes={CARD_SIZES}
            className="aspect-[4/5] w-full object-cover object-[50%_20%]"
            fallbackClassName="aspect-[4/5] text-6xl" />
        </motion.div>
        {/* Says the card opens: touch screens have no hover to hint it. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-text/30 bg-bg/80 text-text transition-colors duration-300 group-hover:border-text group-hover:bg-text group-hover:text-bg"
        >
          <ArrowIcon className="-rotate-45" />
        </span>
      </div>

      <div className="mt-2">
        <CardHeading barber={barber} onOpen={onOpen} />
        <BarberWorks barber={barber} />
      </div>
      <CardFooter barber={barber} />
    </Reveal>
  );
}
