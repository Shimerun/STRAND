import { createElement as el } from 'react';
import { site } from '../../data/site.js';

const TAGLINE =
  'mt-3 text-balance text-[length:clamp(1.875rem,9.25vw,2.25rem)] font-extrabold uppercase leading-[1.05] tracking-heading [overflow-wrap:anywhere] sm:text-6xl sm:leading-[1.02] lg:text-[length:clamp(3.25rem,4.2vw,4rem)] short:text-[length:clamp(1.5rem,8.5svh,2.25rem)] short:leading-[1.05]';

export const HERO_MOBILE_MEDIA = '(width < 1024px)';
export const HERO_DESKTOP_MEDIA = '(min-width: 1024px)';
export const portraitSources = (small, large) => small && large ? `${small} 480w, ${large} 864w` : undefined;
export const HERO_PHOTO = 'absolute inset-x-0 top-0 h-[120%]';

// The build and both moving pieces use the same layout, so the first paint and the React hero line up.
export default function HeroLayout({ photo, badge, copy = false, actionsAvailable = true, children }) {
  const showActions = !copy && actionsAvailable;
  return el('div', { 'data-hero-content': '', className: 'relative flex min-h-svh flex-col overflow-hidden' },
    photo,
    el('div', { 'aria-hidden': true, className: 'hero-photo-shade' }),
    el('div', { className: 'relative mx-auto flex w-full max-w-6xl flex-1 flex-col pb-10 pl-[var(--content-left)] pr-[var(--content-gutter)] pt-[calc(120px+var(--safe-top))] lg:justify-center lg:pb-16 short:grid short:grid-cols-[minmax(0,1fr)_256px] short:grid-rows-[auto_1fr] short:gap-x-5 short:pb-4 short:pt-[calc(theme(spacing.header)+0.5rem)]' },
      el('div', { 'data-hero-band': 'top', className: 'lg:w-2/3 lg:max-w-[40rem] short:col-start-1 short:row-start-1' },
        el('p', { className: 'text-xs font-bold uppercase leading-relaxed tracking-heading text-text/90 sm:text-sm' }, site.ui.hero.subline),
        el(copy ? 'p' : 'h1', { className: TAGLINE }, site.tagline),
      ),
      el('div', { 'aria-hidden': true, className: 'min-h-[12svh] flex-1 lg:hidden short:hidden [@media(min-height:700px)]:min-h-[22svh]' }),
      el('div', { className: 'lg:mt-8 lg:w-2/3 short:contents' },
        el('div', { 'data-hero-band': 'bottom', className: 'flex flex-wrap items-center gap-x-4 gap-y-2 short:col-start-1 short:row-start-2 short:self-end' },
          el('p', { className: 'text-sm font-medium uppercase leading-relaxed tracking-heading text-text/80 sm:text-base short:text-xs' }, site.addressShort),
          badge,
        ),
        el('div', { 'data-hero-actions': '', inert: showActions ? undefined : '', className: `mt-5 flex flex-col gap-3 sm:flex-row short:col-start-2 short:row-span-2 short:row-start-1 short:mt-0 short:flex-col short:self-end${showActions ? '' : ' invisible'}` }, children),
      ),
    ),
  );
}
