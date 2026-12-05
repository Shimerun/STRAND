import { useCallback, useEffect, useRef } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { site } from '../data/site.js';
import { clamp01, ease } from '../lib/heroCut.js';
import { setScene } from './scissors/rig.js';
import Closing from './Closing.jsx';
import StencilBand, { BAND, VIEW, shearsAt } from './StencilBand.jsx';
import { useMediaQuery, usePrefersReducedMotion } from '../lib/useMediaQuery.js';

const WORD = site.name.toUpperCase();
// The pinned stage in screen heights: its height, and the extra scroll it is held for while the band is cut. Phones
// get a lower stage and a shorter pin: the word is small there, and a full screen held over two screens of
// scrolling was mostly black. The lower stage also lets the footer rise under the scene as it ends.
// shears: their size as a share of the rig's track length, a big pair laid along the cut.
const STAGE = {
  full: { height: 1, pin: 2, shears: 1.4, cut: [0.04, 0.6], drop: [0.6, 0.9], closing: [0.62, 0.78] },
  compact: { height: 0.7, pin: 1, shears: 1.1, cut: [0.04, 0.48], drop: [0.48, 0.78], closing: [0.5, 0.66] },
};
// Phones either way up: a phone on its side is wide but short, and held three screens there for the word.
const COMPACT = '(max-width: 767px), (orientation: landscape) and (max-height: 500px)';
// The shears come over from their track while the stage rises to its pin (its top from this share of the screen).
// From 0.35 they crossed the screen 5-10x faster than the page moved (wheel recording, 2026-11-17).
const ARRIVE = ['start 0.9', 'start start'];
const CLOSING_AWAY = 10_000; // px, far below the screen; the track's overflow-clip keeps the page from growing
const LEAVE = 0.6; // share of the drop over which the shears go back to their track (0.2 threw them across)
const WORD_PROPS = {
  x: (VIEW.width - 960) / 2,
  y: 192,
  fontSize: 205,
  fontWeight: 800,
  textLength: 960,
  lengthAdjust: 'spacing',
};
const span = (value, [from, to]) => clamp01((value - from) / (to - from));

/**
 * Footer finale: the name stands in white under a band of paper; the site's shears (borrowed from the rig, laid
 * along the cut) cut the band off in one straight pass along its top edge, tied to the scroll. The freed part sags
 * and uncovers the word, then the band falls away.
 * The closing call to action rises in as the band falls. Under reduced motion both are shown already cut.
 */
export default function Stencil() {
  const compact = useMediaQuery(COMPACT);
  const stage = compact ? STAGE.compact : STAGE.full;
  const reduce = usePrefersReducedMotion();
  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const rootRef = useRef(null);
  // The stage can grow to fit its text on a short screen without changing the length of the cut.
  const pinHeight = `${stage.pin * 100}svh`;
  const { scrollYProgress } = useScroll({ target: pinRef, offset: ['start start', 'end start'] });
  const { scrollYProgress: arrive } = useScroll({ target: trackRef, offset: ARRIVE });
  const cut = useTransform(scrollYProgress, stage.cut, [0, 1]);
  const drop = useTransform(scrollYProgress, stage.drop, [0, 1]);
  const closing = useTransform(scrollYProgress, stage.closing, [0, 1]);
  const closingY = useTransform(closing, (c) => 24 * (1 - c));
  const closingVisibility = useTransform(closing, (c) => (c > 0 ? 'visible' : 'hidden'));
  // The observer tracks geometry. Keep its target away until the closing button is clearly visible.
  const ctaOffset = useTransform(closing, (c) => (c >= 0.85 ? 0 : CLOSING_AWAY));

  // The shears lie along the cut, tips at its end. Read from the scroll itself: the values derived from it are
  // brought up to date later in the frame.
  const publish = useCallback(() => {
    const pin = scrollYProgress.get();
    const weight = Math.min(ease(arrive.get()), 1 - span(pin, stage.drop) / LEAVE);
    if (reduce || weight <= 0) {
      setScene(null);
      return;
    }
    const { x, open } = shearsAt(span(pin, stage.cut));
    const rect = rootRef.current.getBoundingClientRect();
    const scale = rect.width / VIEW.width;
    setScene({ weight, tipX: rect.left + x * scale, tipY: rect.top + BAND.top * scale, dirX: 1, dirY: 0, open, scale: stage.shears });
  }, [reduce, scrollYProgress, arrive, stage]);
  useMotionValueEvent(scrollYProgress, 'change', publish);
  useMotionValueEvent(arrive, 'change', publish);

  useEffect(() => {
    publish(); // the page may already be scrolled into the cut
    return () => setScene(null);
  }, [publish]);

  return (
    // Clipped, so the falling band never makes the page longer or wider.
    <div ref={trackRef} className="relative overflow-clip">
      <div className={reduce ? 'py-6' : `sticky top-0 flex items-center ${compact ? 'pt-header' : ''}`} style={reduce ? undefined : { minHeight: `${stage.height * 100}svh` }}>
        <div className={`mx-auto w-full max-w-6xl ${compact ? 'pl-[var(--content-left)] pr-[var(--content-gutter)]' : 'pl-5 pr-[var(--gutter)]'}`}>
          <div ref={rootRef} aria-hidden="true" className="relative">
            <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} className="block h-auto w-full overflow-visible">
              <text {...WORD_PROPS} className="fill-text">
                {WORD}
              </text>
            </svg>
            {!reduce && <StencilBand cut={cut} drop={drop} />}
          </div>
          <motion.div style={reduce ? undefined : { opacity: closing, y: closingY, visibility: closingVisibility }} className="mt-10 short:mt-4 md:mt-14">
            <Closing ctaOffset={reduce ? undefined : ctaOffset} />
          </motion.div>
        </div>
      </div>
      <div aria-hidden="true" style={reduce ? undefined : { height: pinHeight }} />
      <div ref={pinRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" style={reduce ? undefined : { height: pinHeight }} />
    </div>
  );
}
