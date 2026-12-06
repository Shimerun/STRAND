// Read the actual fixed header, including the top safe area.
const BASE_HEADER_HEIGHT = 72;
export const headerHeight = () => document.querySelector('header')?.offsetHeight || BASE_HEADER_HEIGHT;

export const TOP_ID = 'top';
export const MAIN_ID = 'main';
export const BOOKING_ID = 'booking';

let lenis = null;
let wakeLenis = null;

// wake: starts the frame loop that drives Lenis; it only runs while Lenis animates (see useLenis in App.jsx).
export function setLenis(instance, wake = null) {
  lenis = instance;
  wakeLenis = wake;
  if (lenis && document.documentElement.style.overflow === 'hidden') lenis.stop();
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';
export const hasMouse = () => typeof window !== 'undefined' && window.matchMedia(MOUSE_QUERY).matches;

// The root stays locked even if Lenis loads or is removed while a dialog is open.
export function lockScroll() {
  document.documentElement.style.overflow = 'hidden';
  lenis?.stop();
}

export function unlockScroll() {
  lenis?.start();
  document.documentElement.style.overflow = '';
}

// A section that could not take focus because an open dialog keeps the page inert; the dialog hands focus to it once
// the page is interactive again (useDialog).
let pendingFocus = null;

/** The section a link in a dialog went to, once (null when focus already got there or nothing asked for it). */
export function takePendingFocus() {
  const el = pendingFocus;
  pendingFocus = null;
  return el;
}

// Keyboard focus and the address bar follow the scroll: the next Tab starts inside the section, and the link
// can be shared. tabindex -1 makes a section focusable by script only (index.css hides its ring).
function arriveAt(el, id) {
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
  pendingFocus = document.activeElement === el ? null : el;
  history.replaceState(history.state, '', `#${id}`);
}

// immediate: jump without the smooth scroll (opening a link with #id).
export function scrollToId(id, { immediate = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  arriveAt(el, id);
  // A section that is held on screen part of the time (the one pinned under the hero) is not where it looks:
  // its holder names the page position it comes to rest at, and that is the place to scroll to.
  const rest = el.parentElement?.dataset.restTop;
  scrollToY(rest ? Number(rest) : el.getBoundingClientRect().top + window.scrollY - headerHeight(), { immediate });
}

// The reader's place, kept for a reload or a return through history: the section at the top of the screen and how
// far into it, since the page above can come out a little taller or shorter next time (fonts, reviews, pins).
const PLACE_KEY = 'strand:place';
const PLACE_ANCHORS = 'main section[id], footer';

// Page top of a section: where a pinned one comes to rest (see scrollToId), else its box.
function restTopOf(el) {
  const rest = el.parentElement?.dataset.restTop;
  return rest ? Number(rest) : el.getBoundingClientRect().top + window.scrollY;
}

function anchors() {
  return [...document.querySelectorAll(PLACE_ANCHORS)].map((el) => ({ el, top: restTopOf(el) })).sort((a, b) => a.top - b.top);
}

/** Saves where the reader is (sessionStorage; nothing when storage is blocked). */
export function rememberPlace() {
  const y = window.scrollY;
  const line = y + headerHeight();
  const current = anchors().filter(({ top }) => top <= line).at(-1);
  const offset = current ? y - current.top : y;
  const place = {
    id: current ? current.el.id || 'footer' : '',
    offset: Math.round(offset),
    // The share of the section read, for a screen of another width (the phone turned), where heights change.
    share: current ? Math.min(offset / Math.max(current.el.offsetHeight, 1), 1) : null,
    width: window.innerWidth,
    path: window.location.pathname,
  };
  try {
    sessionStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
    /* storage blocked: a reload starts at the top */
  }
}

/** The saved place as a page position, or null. Clamped into its section, which may have come out shorter. */
export function savedPlaceTop() {
  let place;
  try {
    place = JSON.parse(sessionStorage.getItem(PLACE_KEY) ?? 'null');
  } catch {
    return null;
  }
  if (!place || place.path !== window.location.pathname) return null;
  if (!place.id) return place.offset;
  const el = place.id === 'footer' ? document.querySelector('footer') : document.getElementById(place.id);
  if (!el) return null;
  const top = restTopOf(el);
  const height = el.offsetHeight;
  if (place.width !== window.innerWidth && place.share !== null) return top + place.share * height;
  return top + Math.min(place.offset, Math.max(height - headerHeight(), 0));
}

/** Scrolls the page to `top` (px): smoothly through Lenis where it runs, natively otherwise. */
export function scrollToY(top, { immediate = false } = {}) {
  // A jump goes past Lenis: right after load it still clamps to the page height it measured before the content
  // was in, and stopped 160px short of the booking form. Lenis follows the native scroll.
  if (lenis && !immediate) {
    wakeLenis?.();
    lenis.scrollTo(top);
    return;
  }
  window.scrollTo({ top, behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth' });
}
