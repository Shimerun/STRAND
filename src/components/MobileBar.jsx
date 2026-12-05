import { useEffect, useState } from 'react';
import { site } from '../data/site.js';
import { phoneOnly } from '../lib/booking.js';
import { headerHeight } from '../lib/scroll.js';
import { EVENTS } from '../lib/track.js';
import { usePrefersReducedMotion } from '../lib/useMediaQuery.js';
import BookButton from './BookButton.jsx';
import Button from './Button.jsx';
import PhoneIcon from './PhoneIcon.jsx';

// A booking button of the page's own (data-own-cta) counts once it is wholly on screen and clear of the header:
// a clipped one, half under the fold, cannot be tapped with confidence.
const OWN_CTA = '[data-own-cta]';
const WHOLE = 0.98;
// The booking form (data-own-cta-region) counts once it is in the upper three quarters of the screen, where the bar
// would cover its fields, not as soon as the section's title peeks in at the bottom.
const OWN_REGION = '[data-own-cta-region]';

// The bar steps aside while one of those is on screen: there it would only repeat the button, and on the first
// screen it covered the second one. Starts hidden, so it never flashes over the hero while the page loads.
// Looks the targets up again when the motion preference changes, since the hero then renders other buttons.
function useOwnCtaOnScreen(tallHero) {
  const [onScreen, setOnScreen] = useState(true);
  const reduce = usePrefersReducedMotion();

  useEffect(() => {
    let buttons;
    let regions;
    const observe = () => {
      buttons?.disconnect();
      regions?.disconnect();
      const visible = new Set();
      const update = (entries, counts) => {
        for (const entry of entries) {
          if (counts(entry)) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setOnScreen(visible.size > 0);
      };
      const top = -headerHeight();
      buttons = new IntersectionObserver((entries) => update(entries, (e) => e.isIntersecting && e.intersectionRatio >= WHOLE), {
        rootMargin: `${top}px 0px 0px 0px`,
        threshold: [0, WHOLE, 1],
      });
      // IntersectionObserver resolves a percentage margin against width, even along the bottom edge.
      const bottom = -Math.round(window.innerHeight / 4);
      regions = new IntersectionObserver((entries) => update(entries, (e) => e.isIntersecting), { rootMargin: `${top}px 0px ${bottom}px 0px` });
      document.querySelectorAll(OWN_CTA).forEach((target) => buttons.observe(target));
      document.querySelectorAll(OWN_REGION).forEach((target) => regions.observe(target));
    };
    observe();
    window.addEventListener('resize', observe);
    return () => {
      window.removeEventListener('resize', observe);
      buttons.disconnect();
      regions.disconnect();
    };
  }, [reduce, tallHero]);

  return onScreen;
}

export default function MobileBar({ tallHero }) {
  const ownOnScreen = useOwnCtaOnScreen(tallHero);
  // Kept up while it holds keyboard focus: made inert, it would drop that focus on <body>.
  const [focused, setFocused] = useState(false);
  const hidden = ownOnScreen && !focused;
  const { cta } = site.ui;

  return (
    <div
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
      aria-hidden={hidden || undefined}
      inert={hidden ? '' : undefined}
      className={`safe-area-x fixed inset-x-0 bottom-0 z-[45] border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] transition-transform duration-300 motion-reduce:transition-none lg:hidden ${
        hidden ? 'translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="flex gap-[12px] px-[20px] py-[12px]">
        {/* min-w-0 + anywhere: at 200% text the label wraps inside the bar instead of running off the screen. */}
        <BookButton className="min-w-0 flex-1 !min-h-[48px] !px-[12px] !py-[12px] text-center !tracking-[1.68px] [overflow-wrap:anywhere]" track={{ where: 'sticky' }} />
        {/* The call as an icon, so the main action keeps its full label at 320px; when booking is by phone
            only, the main action is the call itself. */}
        {!phoneOnly && (
          <Button
            variant="ghost"
            aria-label={cta.call}
            className="w-[48px] shrink-0 !min-h-[48px] !px-0 !py-[12px]"
            href={`tel:${site.phone}`}
            track={{ name: EVENTS.callClick, where: 'sticky' }}
          >
            <PhoneIcon />
          </Button>
        )}
      </div>
    </div>
  );
}
