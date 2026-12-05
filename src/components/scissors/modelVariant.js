import { hasMouse } from '../../lib/scroll.js';
import { DESKTOP_MIN_PX } from './pose.js';

export const DETAILED_SCISSORS = hasMouse() && window.innerWidth >= DESKTOP_MIN_PX;
