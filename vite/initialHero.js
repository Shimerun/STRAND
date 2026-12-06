import { createElement as el } from 'react';
import { renderToString } from 'react-dom/server';
import HeroContent, { HeroBookingFallback, HeroPriceFallback } from '../src/components/hero/HeroContent.jsx';
import HeroFrame from '../src/components/hero/HeroFrame.jsx';
import { MAIN_ID } from '../src/lib/scroll.js';

export function initialHero(photos, form) {
  return renderToString(el('main', { id: MAIN_ID, tabIndex: -1, 'data-initial-hero': '' },
    el('div', { className: 'relative' }, el(HeroFrame, { face: el(HeroContent, { ...photos, form, initial: true }) }),
      form ? el(HeroBookingFallback) : null, el(HeroPriceFallback)),
  ));
}
