import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useTransform } from 'framer-motion';
import { site } from '../../data/site.js';
import { assetUrl } from '../../lib/assetUrl.js';
import { bookingEnabled } from '../../lib/booking.js';
import { HERO_CUT } from '../../lib/heroCut.js';
import { scrollToId } from '../../lib/scroll.js';
import CutDebris from './CutDebris.jsx';
import CutMarks, { FlapEdge, useCutMarks } from './CutMarks.jsx';
import CutSlivers from './CutSlivers.jsx';
import HeroContent, { HeroBookingFallback, HeroPriceFallback } from './HeroContent.jsx';
import HeroFrame from './HeroFrame.jsx';
import { HERO_DESKTOP_MEDIA } from './HeroLayout.js';
import { PortalCamera } from './portalPlanes.js';
import ScrollCue from './ScrollCue.jsx';
import { useHeroCut } from './useHeroCut.js';
import { useHeroVideo } from './useHeroVideo.js';
import { useSnipJolt } from './useSnipJolt.js';
import { useMediaQuery, usePrefersReducedMotion } from '../../lib/useMediaQuery.js';

const CUE_GONE_AT = 0.5; // share of the aim: the scroll cue has faded out
const SKIP_GONE_AT = 0.25; // share of the flight: past this there is little left to skip
const FALL_ORIGIN_Y = '75%'; // the strip turns about its middle as it falls
const FLAP_SHADE = 'linear-gradient(90deg, transparent 30%, rgb(10 10 10 / 0.5))'; // bg token, see tailwind.config
// The scroll the hero stays pinned for. Used twice: as the hero's own scroll room, and after the underlay.
const PIN_ROOM = {
  className: 'h-[calc(var(--pin)*100svh)] lg:h-[calc(var(--pin-lg)*100svh)]',
  style: { '--pin': HERO_CUT.pin.mobile, '--pin-lg': HERO_CUT.pin.desktop },
};

export default function Hero({ children, ready, tall, onTallChange, onCutHandoff }) {
  const reduce = usePrefersReducedMotion();
  const pinned = ready && !reduce && !tall;
  const desktop = useMediaQuery(HERO_DESKTOP_MEDIA);
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const underlayRef = useRef(null);
  const cut = useHeroCut(sectionRef, frameRef, underlayRef, ready, pinned, onTallChange);
  const media = useHeroVideo(pinned && desktop, cut.aim);
  const photos = { photoUrl: assetUrl(site.images.hero), mobilePhotoUrl: assetUrl(site.images.heroMobile), smallPhotoUrl: assetUrl(site.images.heroMobileSmall), desktopPhoto: ready && desktop };
  const videoClass = 'pointer-events-none absolute inset-0 h-full w-full object-cover';
  const heroVideo = media.visible && (
    <video ref={media.video} aria-hidden="true" src={media.src} poster={photos.photoUrl}
      muted playsInline className={videoClass} {...media.events} />
  );
  const flapFrame = media.visible && <canvas ref={media.flap} aria-hidden="true" className={videoClass} />;
  // Until the first gap opens, the opaque Hero covers this part of About, including on reverse scroll.
  const covered = useTransform(cut.flap.visibility, (visibility) => visibility === 'hidden' ? 'inset(100svh 0 0)' : 'none');
  const [actionState, setActionState] = useState('hero');
  const transferFocus = useRef(null);
  useMotionValueEvent(cut.actions, 'change', state => {
    const active = document.activeElement;
    transferFocus.current = state === 'hero' ? active?.dataset.stickyAction : active?.dataset.heroAction;
    setActionState(state);
    onCutHandoff(state === 'handoff');
  });
  useLayoutEffect(() => {
    if (!pinned || !transferFocus.current) return;
    const action = transferFocus.current;
    transferFocus.current = null;
    if (actionState === 'hero') {
      sectionRef.current.querySelector(`[data-hero-action="${action}"]`)?.focus({ preventScroll: true });
      return;
    }
    const sticky = document.querySelector(`[data-sticky-action="${action === 'call' ? 'call' : 'book'}"]`);
    const target = [sticky, ...document.querySelectorAll('header [data-header-booking], header button[aria-controls]')]
      .find(element => element?.offsetWidth && !element.closest('[inert]'));
    target?.focus({ preventScroll: true });
  }, [pinned, actionState]);
  const jolt = useSnipJolt(cut.state);
  const cueOpacity = useTransform(cut.aim, [0, CUE_GONE_AT], [1, 0]);
  const skipOpacity = useTransform(cut.split, [0, SKIP_GONE_AT], [1, 0]);
  const skipVisibility = useTransform(skipOpacity, (o) => (o > 0 ? 'visible' : 'hidden'));
  const paths = useCutMarks(cut);
  // Straight to the section under the cut, keyboard focus with it.
  const skip = () => {
    const id = underlayRef.current?.querySelector('section[id]')?.id;
    if (id) scrollToId(id, { immediate: true });
  };
  const { flap, parallaxY } = cut;
  const layers = pinned && (
    <>
      {/* The falling strip is decorative. All interaction stays on the intact face or the mobile bar. */}
      <motion.div
        aria-hidden="true" inert=""
        style={{ ...flap.fall, originX: '50%', originY: FALL_ORIGIN_Y, visibility: flap.visibility }}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <motion.div
          style={{ transform: flap.transform, transformOrigin: flap.origin, clipPath: flap.clip }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <HeroContent {...photos} video={flapFrame} form={bookingEnabled} parallaxY={parallaxY} copy />
          {/* Shade over the strip, darker the further it lifts; only its opacity moves, on its own
              layer so the strip is not repainted. */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: flap.shade, backgroundImage: FLAP_SHADE, willChange: 'opacity' }}
            className="pointer-events-none absolute inset-0"
          />
        </motion.div>
        <FlapEdge paths={paths} />
      </motion.div>

      <CutMarks cut={cut} paths={paths} />
    </>
  );
  const controls = ready && (
    <>
      {pinned && <CutSlivers cut={cut} />}
      {pinned && <CutDebris state={cut.state} />}
      <ScrollCue opacity={pinned ? cueOpacity : undefined} />
      {media.visible && media.atTop && (
        <button type="button" onClick={media.toggle}
          className="absolute bottom-7 left-[var(--content-left)] z-20 min-h-11 rounded border border-line bg-bg/80 px-3 text-xs font-medium text-text transition-colors hover:bg-bg">
          {media.playing ? site.ui.hero.pauseVideo : site.ui.hero.playVideo}
        </button>
      )}
      {pinned && <motion.button
        type="button"
        onClick={skip}
        style={{ opacity: skipOpacity, visibility: skipVisibility }}
        className="absolute right-[calc(0.75rem+var(--safe-right))] top-[calc(theme(spacing.header)+0.25rem)] z-20 flex min-h-11 items-center rounded px-2 text-xs font-medium uppercase tracking-heading text-text/70 transition-colors duration-300 hover:text-text lg:bottom-7 lg:right-[calc(var(--content-gutter)+0.5rem)] lg:top-auto"
      >
        {site.ui.cta.skipIntro}
      </motion.button>}
    </>
  );
  return (
    <div className="relative">
      <HeroFrame
        sectionRef={sectionRef}
        frameRef={frameRef}
        cut={pinned ? cut : undefined} jolt={jolt} layers={layers} controls={controls} pinRoom={PIN_ROOM}
        face={<HeroContent {...photos} video={heroVideo} form={bookingEnabled} initial={!ready}
          parallaxY={pinned ? parallaxY : undefined} ctaAway={pinned ? cut.ctaAway : undefined}
          actionsAvailable={!pinned || actionState === 'hero'} />}
      />
      {!ready && bookingEnabled && <HeroBookingFallback />}
      {!ready && <HeroPriceFallback form={bookingEnabled} />}
      {/* About shares the hero's start and stays pinned for the same scroll distance. */}
      {pinned ? (
        <div data-hero-underlay>
          <motion.div ref={underlayRef} className="sticky top-0" style={{ '--hero-cover': covered }}>
            <PortalCamera.Provider value={cut.camera}>{children}</PortalCamera.Provider>
          </motion.div>
          <div aria-hidden="true" {...PIN_ROOM} />
        </div>
      ) : children}
    </div>
  );
}
