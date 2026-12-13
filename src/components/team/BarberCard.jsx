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
import { PHOTO_RADIUS, PHOTO_TRANSITION, barberPhoto, photoLayoutId } from './photo.js';
import { usePrefersReducedMotion } from '../../lib/useMediaQuery.js';

const PORTRAIT_SIZES = '(min-width: 1152px) 322px, (min-width: 1024px) calc((100vw - 186px) / 3), (min-width: 768px) calc((100vw - 114px) / 3), (min-width: 640px) calc(44vw - 28px), calc(72vw - 45px)';

function CardHeading({ barber, onOpen }) {
  const { slug, name, rating } = barber;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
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
    <div className="mt-auto flex flex-col gap-1 pt-3">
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
      <span aria-hidden="true" className="flex min-h-11 items-center justify-between gap-2 rounded border border-edge px-4 text-xs font-bold uppercase tracking-heading text-text transition-colors duration-300 group-hover:border-text group-hover:bg-text group-hover:text-bg">
        <span className="min-w-0 [overflow-wrap:anywhere]">{team.profile}</span>
        <ArrowIcon className="shrink-0" />
      </span>
    </div>
  );
}

export default function BarberCard({ barber, index, onOpen }) {
  const reduce = usePrefersReducedMotion();
  const { slug } = barber;
  const hasPhoto = Boolean(barberPhoto(slug));
  const sharedPhoto = !reduce && hasPhoto ? photoLayoutId(slug) : undefined;
  const portraitFrame = hasPhoto ? '-mx-3 -mt-3 self-stretch' : 'w-14 self-center border border-line';

  return (
    <Reveal as="li" index={index} whileHover={reduce ? undefined : hoverLift}
      className="group relative flex w-[72%] min-w-0 shrink-0 snap-start flex-col rounded border border-line bg-bg p-3 hover:z-10 has-[:focus-visible]:z-10 sm:w-[44%] md:w-auto">
      <div className={`flex gap-3 ${hasPhoto ? 'flex-col' : 'items-center'}`}>
        <motion.div
          layoutId={sharedPhoto}
          transition={PHOTO_TRANSITION}
          style={{ borderRadius: PHOTO_RADIUS }}
          className={`relative aspect-[4/5] shrink-0 overflow-hidden bg-surface ${portraitFrame}`}
        >
          <BarberPhoto
            barber={barber} alt="" sizes={PORTRAIT_SIZES}
            className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
            fallbackClassName="absolute inset-0 h-full text-lg" />
        </motion.div>
        <CardHeading barber={barber} onOpen={onOpen} />
      </div>
      <BarberWorks barber={barber} />
      <CardFooter barber={barber} />
    </Reveal>
  );
}
