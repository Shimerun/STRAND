// The shears' resting pose over the hero, per kind of screen. Pure math, like pose.js; must not import three.js.
import { DESKTOP_MIN_PX } from './pose.js';

const DEG = Math.PI / 180;

// Hero pose: x / y as fractions of the viewport (world units at z = 0), scale relative to CONFIG.SCALE.
// tilt 145°: tips down to the left, rings up to the right.
// landscape: a phone on its side, where the hero has text on the left and the actions low on the right; the
// shears rest above the actions.
export const HERO = {
  desktop: { x: 0.22, y: 0, scale: 1, tilt: 145 * DEG, yaw: 18 * DEG },
  mobile: { x: 0.24, y: -0.04, scale: 0.36, tilt: 145 * DEG, yaw: 18 * DEG },
  landscape: { x: 0.26, y: 0.02, scale: 0.5, tilt: 145 * DEG, yaw: 18 * DEG },
};
// Keep the mobile resting pose beside the portrait and between the headline and address. On short screens the
// shears lie along that band. Ring is the width beyond the long axis, as a share of the length.
const FIT = { flatTilt: 100 * DEG, ring: 0.18, margin: 8, side: 24 };
const verticalExtent = (tilt) => Math.abs(Math.cos(tilt)) + FIT.ring * Math.abs(Math.sin(tilt));
const horizontalExtent = (tilt) => Math.abs(Math.sin(tilt)) + FIT.ring * Math.abs(Math.cos(tilt));

export function fitHeroPose(hero, screen, size, band) {
  if (hero !== HERO.mobile || !band) return null;
  const room = band.bottom - band.top - 2 * FIT.margin;
  if (room <= 0) return null;
  const tilt = size * verticalExtent(hero.tilt) <= room ? hero.tilt : FIT.flatTilt;
  const width = size * horizontalExtent(tilt);
  const scale = Math.min(1, room / (size * verticalExtent(tilt)), (screen.width - 2 * FIT.side) / width);
  const rightmost = screen.width - FIT.side - (width * scale) / 2;
  return { x: Math.min(screen.width * (0.5 + hero.x), rightmost), y: (band.top + band.bottom) / 2, scale: hero.scale * scale, tilt };
}
const SHORT_MAX_PX = 500;
/** The `short` screen in tailwind.config.js: a phone on its side. */
export const isShortLandscape = ({ width, height }) => width > height && height <= SHORT_MAX_PX && width < DESKTOP_MIN_PX;
export const heroPoseFor = (screen) => (screen.width >= DESKTOP_MIN_PX ? HERO.desktop : isShortLandscape(screen) ? HERO.landscape : HERO.mobile);
