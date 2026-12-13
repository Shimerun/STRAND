import { useLayoutEffect, useRef } from 'react';
import { site } from '../../data/site.js';
import { formatRating, pluralUk } from '../../lib/format.js';
import { headerHeight } from '../../lib/scroll.js';
import { hoverLift } from '../../lib/motion.js';
import Reveal from '../Reveal.jsx';
import Section from '../Section.jsx';
import SectionTitle from '../SectionTitle.jsx';
import StarIcon from '../StarIcon.jsx';
import { GoogleReview } from './ReviewCard.jsx';
import { useGoogleReviews } from './useGoogleReviews.js';
import { usePrefersReducedMotion } from '../../lib/useMediaQuery.js';

const MAX_STARS = 5;

// Live reviews replace the selected quotes and change the section's height, often while the visitor is
// already further down (at the form, after a link to #booking). Then the page moves by the same amount, so what
// they are looking at stays put. `ref`: an element inside the section; `content`: what changes its height.
function useKeepPlace(ref, content) {
  const height = useRef(0);
  useLayoutEffect(() => {
    const section = ref.current?.closest('section');
    if (!section) return;
    const next = section.offsetHeight;
    const delta = next - height.current;
    // Its bottom before the change was above the screen or under the fixed header: none of it was in view.
    const wasAbove = section.getBoundingClientRect().bottom - delta < headerHeight() + 2; // + subpixel slack
    if (height.current && delta && wasAbove) window.scrollBy(0, delta);
    height.current = next;
  }, [ref, content]);
}
const GOOGLE_LIST =
  '-ml-5 flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto pb-4 pl-5 pt-2 [scrollbar-width:none] md:ml-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:p-0';

export default function Reviews() {
  const reduce = usePrefersReducedMotion();
  const rootRef = useRef(null);
  const google = useGoogleReviews(rootRef);
  useKeepPlace(rootRef, google);
  const { ui } = site;
  const labels = ui.reviews;
  const reviews = google?.reviews ?? site.googleReviews;
  const mapsUrl = google?.url ?? labels.url;
  return (
    <Section id="reviews" tone="surface">
      <div ref={rootRef} className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-16">
        <div className="shrink-0">
          <SectionTitle>{ui.sections.reviews}</SectionTitle>
          <Reveal className="mt-8 flex flex-wrap items-end gap-x-5 gap-y-2">
            {google && <p className="text-7xl font-extrabold leading-none">
              <span className="sr-only">{ui.team.rating} </span>
              {formatRating(google.rating)}
            </p>}
            <div className="min-w-0 pb-1 [overflow-wrap:anywhere]">
              {google && <>
                <div className="flex gap-1">
                  {Array.from({ length: MAX_STARS }, (_, index) => (
                    <StarIcon key={index} size={18} className={index < Math.round(google.rating) ? 'text-text' : 'text-line'} />
                  ))}
                </div>
                <p className="mt-2 text-xs font-medium uppercase tracking-heading text-concrete">
                  {google.count} {pluralUk(google.count, labels.count)} {labels.onGoogle}
                </p>
              </>}
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-text underline underline-offset-4">
                {google ? <span translate="no" className="whitespace-nowrap">{labels.googleMaps}</span> : labels.all}
              </a>
            </div>
          </Reveal>
        </div>

        <div className="min-w-0 flex-1">
          <ul className={GOOGLE_LIST}>
            {reviews.map((review, index) => (
              <Reveal as="li" key={`${review.author}-${index}`} index={index}
                whileHover={reduce ? undefined : hoverLift} className="w-[85%] shrink-0 snap-start sm:w-[60%] md:w-auto">
                <GoogleReview review={review} placeUrl={mapsUrl} />
              </Reveal>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-concrete">{google ? labels.order : labels.excerpts}</p>
        </div>
      </div>
    </Section>
  );
}
