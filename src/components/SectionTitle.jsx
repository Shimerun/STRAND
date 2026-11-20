import { Fragment, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll } from 'framer-motion';
import { cutSlope } from '../lib/heroCut.js';
import { EASE_REVEAL, maskWord, maskWords, revealViewport } from '../lib/motion.js';
import { useScrollWeight } from '../lib/scrollWeight.js';
import Reveal from './Reveal.jsx';

// The hairline is drawn by the scroll while the title travels from the bottom edge to 60% of the screen.
const LINE_OFFSET = ['start end', 'start 0.6'];
const H2 = 'text-[1.75rem] leading-tight sm:text-4xl';
const H2_WEIGHT = 800; // font-extrabold, the h2 base style
// The title arrives along the hero cut's chord, from `px` to the right (and the chord's rise above), as the shears'
// cut line crosses its section (CutReveal); once, with the text reveal's length and ease.
const DRIFT = { px: 16, s: 0.8 };

// The real text stays in the flow, transparent: it sizes the title and is what screen readers, search and
// selection get. The visible words sit in a layer on top, each rising out of its own mask and thinning with
// scroll speed; contain keeps a weight change from re-laying out the section.
function MaskedWords({ text }) {
  const layerRef = useRef(null);
  useScrollWeight(layerRef, H2_WEIGHT);

  return (
    <motion.h2 variants={maskWords} initial="hidden" whileInView="visible" viewport={revealViewport} className={`relative ${H2}`}>
      <span className="text-transparent">{text}</span>
      <span ref={layerRef} aria-hidden="true" className="pointer-events-none absolute inset-0 select-none [contain:layout_size]">
        {text.split(' ').map((word, index) => (
          <Fragment key={index}>
            {index > 0 && ' '}
            {/* The padding gives Й and the tails of Д, Ц, Щ room inside the mask. */}
            <span className="-my-[0.12em] inline-block overflow-hidden py-[0.12em] align-top">
              <motion.span variants={maskWord} className="inline-block">
                {word}
              </motion.span>
            </span>
          </Fragment>
        ))}
      </span>
    </motion.h2>
  );
}

// The number above the title is a CSS counter (index.css), so sections stay numbered in page order.
export default function SectionTitle({ className = '', children }) {
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: LINE_OFFSET });
  // Read once: the drift plays once, so a later resize has nothing to move.
  const [drift] = useState(() => ({ x: DRIFT.px, y: -DRIFT.px * cutSlope(window.innerWidth, window.innerHeight) }));

  return (
    <motion.div
      ref={ref}
      initial={reduce ? false : drift}
      whileInView={{ x: 0, y: 0 }}
      viewport={revealViewport}
      transition={{ duration: DRIFT.s, ease: EASE_REVEAL }}
      className={className}
    >
      <Reveal
        aria-hidden="true"
        className="section-index mb-4 flex items-center gap-3 text-xs font-medium tracking-heading text-concrete"
      >
        {/* Its own layer: the scroll-linked scale would otherwise repaint the page around it every frame. */}
        <motion.span style={reduce ? undefined : { scaleX: scrollYProgress }} className="h-px w-16 origin-left bg-concrete/50 will-change-transform md:w-24" />
      </Reveal>
      {reduce || typeof children !== 'string' ? (
        <Reveal as="h2" className={H2}>
          {children}
        </Reveal>
      ) : (
        <MaskedWords text={children} />
      )}
    </motion.div>
  );
}
