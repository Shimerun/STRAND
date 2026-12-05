import React from 'react';
import { motion } from 'framer-motion';
import { TOP_ID } from '../../lib/scroll.js';

// The same host elements wrap the painted face before and after the cut is enabled.
export default function HeroFrame({ sectionRef, frameRef, cut, jolt, face, layers, controls, pinRoom }) {
  const pinned = Boolean(cut);
  return (
    <section ref={sectionRef} id={TOP_ID} className={pinned ? 'pointer-events-none absolute inset-x-0 top-0 z-10' : 'relative'}>
      <motion.div ref={frameRef} data-hero-frame style={pinned ? { visibility: cut.frameVisibility } : undefined}
        className={pinned ? 'pointer-events-auto sticky top-0 overflow-hidden' : undefined}>
        <motion.div style={pinned ? { y: jolt, scale: cut.swell, originX: cut.origin.x, originY: cut.origin.y } : undefined}
          className={pinned ? 'relative will-change-transform' : undefined}>
          <motion.div style={cut?.top.motion} className={pinned ? 'relative will-change-transform' : undefined}>
            <motion.div style={pinned ? { clipPath: cut.top.clip } : undefined} className={pinned ? 'will-change-transform' : undefined}>
              {face}
            </motion.div>
          </motion.div>
          {layers}
        </motion.div>
        {controls}
      </motion.div>
      {pinned && <div aria-hidden="true" {...pinRoom} />}
    </section>
  );
}
