import { lazy, startTransition, Suspense, useEffect, useState } from 'react';
import { useLivePrices } from './lib/livePrices.js';
import { usePrefersReducedMotion } from './lib/useMediaQuery.js';
import { useKeepPlaceAcross, usePlaceOnLoad } from './lib/usePlace.js';
import { MAIN_ID, hasMouse, setLenis } from './lib/scroll.js';
import About from './components/About.jsx';
import Booking from './components/booking/Booking.jsx';
import Contacts from './components/Contacts.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Faq from './components/Faq.jsx';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import Hero from './components/hero/Hero.jsx';
import MobileBar from './components/MobileBar.jsx';
import ScissorsLayer from './components/scissors/ScissorsLayer.jsx';
import ScrollWeight from './components/ScrollWeight.jsx';
import Reviews from './components/reviews/Reviews.jsx';
import Services from './components/services/Services.jsx';
import Team from './components/team/Team.jsx';
import Works from './components/works/Works.jsx';

// The custom cursor (and its CSS) loads only on devices with a mouse.
const Cursor = lazy(() => import('./components/cursor/Cursor.jsx'));

function startLenis(Lenis) {
  const lenis = new Lenis({ duration: 1.1 });
  // A stopped animation does not need a frame loop.
  let frame = 0;
  const loop = (time) => {
    lenis.raf(time);
    frame = lenis.animate.isRunning ? requestAnimationFrame(loop) : 0;
  };
  const wake = () => {
    if (frame) return;
    lenis.raf(performance.now()); // the first step does not include the time spent idle
    frame = requestAnimationFrame(loop);
  };
  lenis.on('virtual-scroll', ({ event }) => event.type === 'wheel' && wake());
  setLenis(lenis, wake);
  return () => {
    cancelAnimationFrame(frame);
    lenis.destroy();
    setLenis(null);
  };
}

function useLenis(reduce) {
  useEffect(() => {
    if (reduce || !hasMouse()) return undefined;
    let cancelled = false;
    let stop;
    import('lenis').then(({ default: Lenis }) => {
      if (!cancelled) stop = startLenis(Lenis);
    }).catch(() => { /* Native scrolling remains available if the chunk fails. */ });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [reduce]);
}

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    startTransition(() => setReady(true));
  }, []);
  const reduce = usePrefersReducedMotion();
  useLenis(reduce || !ready);
  useKeepPlaceAcross(reduce);
  usePlaceOnLoad(ready);
  useLivePrices(ready);
  const [showCursor] = useState(hasMouse);
  const [cutHandoff, setCutHandoff] = useState(false);
  const [tallHero, setTallHero] = useState(false);

  return (
    <>
      {ready && !reduce && <ScrollWeight />}
      {ready && <Header />}
      <main id={MAIN_ID} tabIndex={-1} data-initial-hero={ready ? undefined : ''}>
        {/* The section inside the hero is what shows through its cut. */}
        <Hero ready={ready} tall={tallHero} onTallChange={setTallHero} onCutHandoff={setCutHandoff}>
          {ready && <About />}
        </Hero>
        {ready && (
          <>
            <Services />
            <Team />
            <Works />
            <Reviews />
            <Booking />
            <Contacts />
            <Faq />
          </>
        )}
      </main>
      {ready && (
        <>
          <Footer />
          <MobileBar tallHero={tallHero} cutHandoff={!reduce && !tallHero && cutHandoff} />
          <ErrorBoundary>
            <ScissorsLayer />
          </ErrorBoundary>
          {showCursor && (
            <ErrorBoundary>
              <Suspense fallback={null}>
                <Cursor />
              </Suspense>
            </ErrorBoundary>
          )}
        </>
      )}
    </>
  );
}
