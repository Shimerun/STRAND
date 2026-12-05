import { useRef } from 'react';
import { motion } from 'framer-motion';
import { site } from '../../data/site.js';
import { assetUrl } from '../../lib/assetUrl.js';
import { EASE_REVEAL } from '../../lib/motion.js';
import { useDialog } from '../../lib/useDialog.js';
import { usePrefersReducedMotion } from '../../lib/useMediaQuery.js';
import ArrowIcon from '../ArrowIcon.jsx';
import Button from '../Button.jsx';
import CloseButton from '../CloseButton.jsx';
import Img from '../Img.jsx';

const SWIPE_OFFSET = 80;
const SWIPE_VELOCITY = 500;
const transition = { duration: 0.3, ease: EASE_REVEAL };
const NAV_BUTTON =
  'absolute top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded bg-bg/60 transition-colors duration-300 hover:bg-bg';

function Chevron({ flip = false }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={flip ? 'rotate-180' : ''}>
      <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

// onProfile(slug): the "barber's profile" link under a work whose barber is known. opener: the work that opened it.
export default function Lightbox({ works, index, onIndexChange, onClose, onProfile, opener, manageScroll = true, title }) {
  const rootRef = useRef(null);
  const closeRef = useRef(null);
  const onDialogKeyDown = useDialog(rootRef, closeRef, onClose, { opener, manageScroll });
  const { sections, works: labels } = site.ui;
  const work = works[index];
  const author = site.team.find(({ slug }) => slug === work.barber);
  const many = works.length > 1;
  const reduce = usePrefersReducedMotion();

  const step = (delta) => onIndexChange((index + delta + works.length) % works.length);

  const onKeyDown = (event) => {
    event.stopPropagation(); // A gallery opened from a profile owns its Escape and Tab events.
    if (many && event.key === 'ArrowRight') step(1);
    else if (many && event.key === 'ArrowLeft') step(-1);
    else onDialogKeyDown(event);
  };

  const onDragEnd = (_, { offset, velocity }) => {
    if (offset.x < -SWIPE_OFFSET || velocity.x < -SWIPE_VELOCITY) step(1);
    else if (offset.x > SWIPE_OFFSET || velocity.x > SWIPE_VELOCITY) step(-1);
  };

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={title ?? sections.works}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="safe-area-x fixed inset-0 z-[60] flex flex-col bg-bg/95 outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={transition}
    >
      <div className="flex h-header shrink-0 items-center justify-between px-5 pt-[var(--safe-top)]">
        <p aria-live="polite" className="text-xs font-medium tracking-heading text-concrete">
          {many && `${index + 1} / ${works.length}`}
        </p>
        <CloseButton ref={closeRef} onClick={onClose} />
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-5 pb-4 lg:px-24">
        <motion.div
          drag={many ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.6}
          onDragEnd={onDragEnd}
          className="flex h-full w-full touch-pan-y items-center justify-center"
        >
          <motion.div key={work.src} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={transition} className="flex h-full w-full items-center">
            <Img
              src={assetUrl(work.src)}
              alt={work.alt}
              width={work.width ?? 1200}
              height={work.height ?? 1500}
              priority
              draggable={false}
              className="h-full w-full select-none object-contain lg:max-h-[calc(100svh-11rem)]"
            />
          </motion.div>
        </motion.div>

        {many && (
          <>
            <button type="button" aria-label={labels.prev} onClick={() => step(-1)} className={`${NAV_BUTTON} left-2 lg:left-6`}>
              <Chevron />
            </button>
            <button type="button" aria-label={labels.next} onClick={() => step(1)} className={`${NAV_BUTTON} right-2 lg:right-6`}>
              <Chevron flip />
            </button>
          </>
        )}
      </div>

      <div aria-live="polite" className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-24">
        {author && (
          <>
            <p className="min-w-0 text-sm [overflow-wrap:anywhere]">
              <span className="text-concrete">{work.service ? `${work.alt} · ` : `${labels.author}: `}</span>
              <span className="font-bold">{author.name}</span>
            </p>
            {onProfile && (
              <Button variant="link" onClick={() => onProfile(author.slug)} className="max-w-full">
                <span className="min-w-0 [overflow-wrap:anywhere]">{site.ui.team.profile}</span>
                <ArrowIcon className="shrink-0 transition-transform duration-150 motion-safe:group-hover:translate-x-1" />
              </Button>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}
