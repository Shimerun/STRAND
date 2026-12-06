import { createElement as el } from 'react';
import { site } from '../../data/site.js';

const TAGLINE =
  'mt-5 text-balance text-[2.25rem] font-extrabold uppercase leading-[1.05] tracking-heading [overflow-wrap:anywhere] sm:text-6xl sm:leading-[1.02] xl:text-7xl short:mt-3 short:text-[length:clamp(1.5rem,8.5svh,2.25rem)] short:leading-[1.05]';

export const HERO_MOBILE_MEDIA = '(width < 1024px)';
export const HERO_DESKTOP_MEDIA = '(min-width: 1024px)';
export const portraitSources = (small, large) => small && large ? `${small} 480w, ${large} 864w` : undefined;
export const HERO_PHOTO = 'absolute inset-x-0 top-0 h-[120%]';
const PHOTO_SHADE = 'absolute inset-0 bg-gradient-to-b from-bg/80 via-bg/40 to-bg ' +
  '[@media(orientation:portrait)_and_(max-height:767px)]:via-bg/[.55] ' +
  '[@media(orientation:portrait)_and_(max-height:767px)]:to-bg';

// The build and both moving pieces use the same layout, so the first paint and the React hero line up.
export default function HeroLayout({ photo, badge, copy = false, actionsAvailable = true, children }) {
  return el('div', { 'data-hero-content': '', className: 'relative flex min-h-svh flex-col overflow-hidden' },
    photo,
    el('div', { 'aria-hidden': true, className: PHOTO_SHADE }),
    el('div', { className: 'relative mx-auto flex w-full max-w-6xl flex-1 flex-col pb-10 pl-[var(--content-left)] pr-[var(--content-gutter)] pt-[calc(112px+var(--safe-top))] lg:justify-center lg:pb-16 short:grid short:grid-cols-[minmax(0,1fr)_256px] short:grid-rows-[auto_1fr] short:gap-x-5 short:pb-4 short:pt-[calc(theme(spacing.header)+0.5rem)]' },
      el('div', { 'data-hero-band': 'top', className: 'lg:w-1/2 short:col-start-1 short:row-start-1' },
        badge, el(copy ? 'p' : 'h1', { className: TAGLINE }, site.tagline),
      ),
      el('div', { 'aria-hidden': true, className: 'min-h-[12svh] flex-1 lg:hidden short:hidden [@media(min-height:700px)]:min-h-[22svh]' }),
      el('div', { className: 'lg:mt-8 lg:w-1/2 short:contents' },
        el('p', { 'data-hero-band': 'bottom', className: 'text-sm font-medium uppercase leading-relaxed tracking-heading text-text/80 sm:text-base short:col-start-1 short:row-start-2 short:self-end short:text-xs' },
          `${site.ui.hero.subline} · ${site.addressShort}`,
        ),
        el('div', { 'data-hero-actions': '', inert: actionsAvailable ? undefined : '', className: 'mt-6 flex flex-col gap-3 sm:flex-row short:col-start-2 short:row-span-2 short:row-start-1 short:mt-0 short:flex-col short:self-end' }, children),
      ),
    ),
  );
}
