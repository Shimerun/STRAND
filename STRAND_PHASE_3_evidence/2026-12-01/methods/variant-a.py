from pathlib import Path
import sys
root=Path(sys.argv[1])
def read(name):
    return (root/name).read_text(encoding="utf-8")
def put(name,text):
    (root/name).write_text(text,encoding="utf-8",newline="\n")
def swap(name, old, new):
    text=read(name)
    assert old in text, (name, old)
    put(name,text.replace(old,new,1))

put("src/components/hero/HeroFrame.jsx",'''import React from 'react';

// The same host elements wrap the painted face before and after the cut is enabled.
export default function HeroFrame({ id, Div = 'div', sectionRef, frameRef, cut, jolt, face, layers, controls, pinRoom }) {
  const pinned = Boolean(cut);
  return (
    <section ref={sectionRef} id={id} className={pinned ? 'pointer-events-none relative z-10' : 'relative'}>
      <Div ref={frameRef} data-hero-frame style={pinned ? { visibility: cut.frameVisibility } : undefined}
        className={pinned ? 'pointer-events-auto sticky top-0 overflow-hidden' : undefined}>
        <Div style={pinned ? { y: jolt, scale: cut.swell, originX: cut.origin.x, originY: cut.origin.y } : undefined}
          className={pinned ? 'relative will-change-transform' : undefined}>
          <Div style={cut?.top.motion} className={pinned ? 'relative will-change-transform' : undefined}>
            <Div style={pinned ? { clipPath: cut.top.clip } : undefined} className={pinned ? 'will-change-transform' : undefined}>
              {face}
            </Div>
          </Div>
          {layers}
        </Div>
        {controls}
      </Div>
      {pinned && <div aria-hidden="true" {...pinRoom} />}
    </section>
  );
}
''')
hero=read('src/components/hero/Hero.jsx')
hero=hero.replace("import { site } from '../../data/site.js';","import { site } from '../../data/site.js';\nimport { assetUrl } from '../../lib/assetUrl.js';\nimport { bookingEnabled } from '../../lib/booking.js';")
hero=hero.replace("import HeroContent from './HeroContent.jsx';","import HeroContent from './HeroContent.jsx';\nimport HeroFrame from './HeroFrame.jsx';")
hero=hero.replace("function Hero({ children, tall, onTallChange })","function Hero({ children, ready, tall, onTallChange })")
hero=hero.replace("const pinned = !reduce && !tall;","const pinned = ready && !reduce && !tall;\n  const photoUrl = assetUrl(site.images.hero);").replace("underlayRef, pinned, onTallChange);","underlayRef, ready, pinned, onTallChange);")
flap=hero[hero.index("            {/* The cut-off strip:"):hero.index("          </motion.div>\n\n          <CutSlivers")]
flap=flap.replace("<HeroContent parallaxY={parallaxY} copy ownCta={false} />","<HeroContent photoUrl={photoUrl} form={bookingEnabled} parallaxY={parallaxY} copy />")
flap="\n".join(line[8:] if line.startswith("        ") else line for line in flap.splitlines())
controls=hero[hero.index("          <CutSlivers"):hero.index("        </motion.div>\n        {/* Scroll room")]
controls="\\n".join(controls.splitlines()) if False else "\n".join(line[6:] if line.startswith("      ") else line for line in controls.splitlines())
for text in ["<CutSlivers cut={cut} />","<CutDebris state={cut.state} />"]:
    controls=controls.replace(text,"{pinned && "+text+"}")
controls=controls.replace("<ScrollCue opacity={cueOpacity} />","<ScrollCue opacity={pinned ? cueOpacity : undefined} />")
controls=controls.replace("<motion.button","{pinned && <motion.button").replace("</motion.button>","</motion.button>}")
underlay=hero[hero.index("      {/* The underlay."):hero.index("    </>\n  );\n}")]
underlay=underlay.replace("      <div data-hero-underlay>", "      {pinned ? <div data-hero-underlay>").replace("      </div>\n", "      </div> : children}\n", 0)
underlay=underlay[:underlay.rindex("      </div>")]+"      </div> : children}\n"
put("src/components/hero/Hero.jsx",hero[:hero.index("  if (!pinned)")] + '''  const { flap, parallaxY } = cut;
  const layers = pinned && (
    <>
''' + flap + '''
    </>
  );
  const controls = ready && (
    <>
''' + controls + '''
    </>
  );

  return (
    <>
      <HeroFrame id={TOP_ID} Div={motion.div} sectionRef={sectionRef} frameRef={frameRef}
        cut={pinned ? cut : undefined} jolt={jolt} layers={layers} controls={controls} pinRoom={PIN_ROOM}
        face={<HeroContent photoUrl={photoUrl} form={bookingEnabled} initial={!ready}
          parallaxY={pinned ? parallaxY : undefined} cta={pinned ? cut.cta : undefined}
          actionsAvailable={!pinned || actionsAvailable} />}
      />
''' + underlay + '''    </>
  );
}
''')
put('src/components/hero/HeroContent.jsx','''import React from 'react';
import { motion } from 'framer-motion';
import { site } from '../../data/site.js';
import { BOOKING_ID, scrollToId } from '../../lib/scroll.js';
import { EVENTS } from '../../lib/track.js';
import Button from '../Button.jsx';
import Img from '../Img.jsx';
import OpenBadge from '../OpenBadge.jsx';
import PhoneIcon from '../PhoneIcon.jsx';
import HeroLayout, { HERO_PHOTO } from './HeroLayout.js';

const SERVICES_ID = 'services';
const PHONE = 'tel:' + site.phone;
const HIDDEN_BADGE = 'invisible inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium uppercase tracking-heading';

function followSection(event, id) {
  // A link used before the rest of the page mounts leaves a hash for usePlaceOnLoad.
  if (!document.getElementById(id) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  scrollToId(id);
}

/** The painted face is shared by the build, hydrated hero and the decorative flap. */
export default function HeroContent({ photoUrl, form, initial = false, parallaxY, copy = false, cta: cut, actionsAvailable = true }) {
  const { cta, status } = site.ui;
  const external = !form && site.booking.externalUrl;
  const phoneOnly = !form && !external;
  const tabIndex = copy ? -1 : undefined;
  const badge = initial ? (
    <span aria-hidden="true" className={HIDDEN_BADGE}>
      <span className="h-1.5 w-1.5" />{status.reopens.replace('{time}', '00:00')}
    </span>
  ) : <OpenBadge />;

  return (
    <HeroLayout
      copy={copy}
      actionsAvailable={actionsAvailable}
      badge={badge}
      photo={
        <motion.div className={HERO_PHOTO + (parallaxY ? ' will-change-transform' : '')} style={parallaxY ? { y: parallaxY } : undefined}>
          <Img src={photoUrl} alt={copy ? '' : site.ui.alt.hero} width={680} height={510} priority
            checkEarlyFailure={!copy} className="h-full w-full object-cover" />
        </motion.div>
      }
    >
      <Button data-hero-action="book" tabIndex={tabIndex} href={form ? '#' + BOOKING_ID : external || PHONE}
        target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
        magnetic={!initial} onClick={form ? (event) => followSection(event, BOOKING_ID) : undefined}
        track={{ name: phoneOnly ? EVENTS.callClick : EVENTS.bookClick, where: 'hero' }}
        data-own-cta={(!cut && !copy) || undefined}
        className={'[overflow-wrap:anywhere]' + (cut ? ' relative' : '')}>
        {phoneOnly ? cta.bookByPhone : cta.book}
        {external && <span className="sr-only"> ({cta.newTab})</span>}
        {cut && <motion.span ref={cut.ref} aria-hidden="true" data-own-cta style={{ y: cut.away }} className="pointer-events-none absolute inset-0" />}
      </Button>
      <div className="flex gap-3">
        <Button data-hero-action="services" tabIndex={tabIndex} variant="ghost" className="flex-1 !px-3"
          href={'#' + SERVICES_ID} onClick={(event) => followSection(event, SERVICES_ID)}>{cta.services}</Button>
        {!phoneOnly && (
          <Button data-hero-action="call" tabIndex={tabIndex} variant="ghost" aria-label={cta.call}
            className="w-12 shrink-0 !px-0 lg:hidden" href={PHONE} track={{ name: EVENTS.callClick, where: 'hero' }}>
            <PhoneIcon />
          </Button>
        )}
      </div>
    </HeroLayout>
  );
}
''')
put('vite/initialHero.js','''import { createElement as el } from 'react';
import { renderToString } from 'react-dom/server';
import HeroContent from '../src/components/hero/HeroContent.jsx';
import HeroFrame from '../src/components/hero/HeroFrame.jsx';
import { MAIN_ID, TOP_ID } from '../src/lib/scroll.js';

export function initialHero(photoUrl, form) {
  return renderToString(el('main', { id: MAIN_ID, tabIndex: -1, 'data-initial-hero': '' },
    el(HeroFrame, { id: TOP_ID, face: el(HeroContent, { photoUrl, form, initial: true }) }),
  ));
}
''')
swap("src/components/Button.jsx","import { useEffect, useRef, useState } from 'react';","import React, { useEffect, useRef, useState } from 'react';")
swap("src/components/Img.jsx","import { useState } from 'react';","import React, { useState } from 'react';")
swap("src/components/Img.jsx","priority = false, fallback","priority = false, checkEarlyFailure = false, fallback")
swap("src/components/Img.jsx","      onError={() => setFailedSrc(src)}","      ref={checkEarlyFailure ? (image) => {\n        if (image?.complete && !image.naturalWidth) setFailedSrc(src);\n      } : undefined}\n      onError={() => setFailedSrc(src)}")
swap("src/lib/scroll.js","export const hasMouse = () => window.matchMedia(MOUSE_QUERY).matches;","export const hasMouse = () => typeof window !== 'undefined' && window.matchMedia(MOUSE_QUERY).matches;")
swap("src/lib/useMediaQuery.js","useState(() => window.matchMedia(query).matches)","useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)")
swap("src/components/hero/useHeroCut.js","underlayRef, enabled, onTallChange)","underlayRef, ready, enabled, onTallChange)")
swap("src/components/hero/useHeroCut.js","useHeroMeasure({ sectionRef, frameRef, underlayRef, ctaRef, enabled,","useHeroMeasure({ sectionRef, frameRef, underlayRef, ctaRef, ready, enabled,")
swap("src/components/hero/useHeroMeasure.js","underlayRef, ctaRef, enabled,","underlayRef, ctaRef, ready, enabled,")
swap("src/components/hero/useHeroMeasure.js","useLayoutEffect(() => {\n    const section","useLayoutEffect(() => {\n    if (!ready) return undefined;\n    const section")
swap("src/components/hero/useHeroMeasure.js","underlayRef, ctaRef, enabled,","underlayRef, ctaRef, ready, enabled,")
swap("src/lib/usePlace.js","export function usePlaceOnLoad() {\n  useEffect(() => {\n    if ('scrollRestoration'","export function usePlaceOnLoad(ready) {\n  useEffect(() => {\n    if (!ready) return undefined;\n    if ('scrollRestoration'")
swap("src/lib/usePlace.js","  }, []);","  }, [ready]);")
swap("src/lib/livePrices.js","export function useLivePrices() {\n  useEffect(() => {\n    applyPrices","export function useLivePrices(ready) {\n  useEffect(() => {\n    if (!ready) return undefined;\n    applyPrices")
swap("src/lib/livePrices.js","  }, []);","  }, [ready]);")
app=read("src/App.jsx")
app=app.replace("lazy, Suspense,", "lazy, startTransition, Suspense,").replace("MAIN_ID, TOP_ID,", "MAIN_ID,")
a=app.index("export default function App")
b=app.index("  const [showCursor]",a)
app=app[:a]+'''export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    startTransition(() => setReady(true));
  }, []);
  const reduce = usePrefersReducedMotion();
  useLenis(reduce || !ready);
  useKeepPlaceAcross(reduce);
  usePlaceOnLoad(ready);
  useLivePrices(ready);
'''+app[b:]
app=app.replace("{!reduce && <ScrollWeight />}","{ready && !reduce && <ScrollWeight />}")
app=app.replace("      <Header />","      {ready && <Header />}")
app=app.replace("<main id={MAIN_ID} tabIndex={-1}>","<main id={MAIN_ID} tabIndex={-1} data-initial-hero={ready ? undefined : ''}>")
app=app.replace("<Hero tall={tallHero} onTallChange={setTallHero}>\n          <About />","<Hero ready={ready} tall={tallHero} onTallChange={setTallHero}>\n          {ready && <About />}")
a=app.index("        <Services />")
b=app.index("    </>\n  );",a)
app=app[:a]+'''        {ready && (
          <>
            <Services />
            <Team />
            <Works />
            <Reviews />
            <Booking />
            <Contacts />
          </>
        )}
      </main>
      {ready && (
        <>
          <Footer />
          <MobileBar tallHero={tallHero} />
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
'''+app[b:]
put("src/App.jsx",app)
entry=read("src/main.jsx").replace("createRoot","hydrateRoot")
entry=entry[:entry.index("const initialAction")]+'''hydrateRoot(root,
  <StrictMode>
    <BookingProvider>
      <App />
    </BookingProvider>
  </StrictMode>,
);
'''
put("src/main.jsx",entry)