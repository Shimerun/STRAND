import { DETAILED_SCISSORS } from './modelVariant.js';

// Transparent renders of the two original GLB halves in the hero studio. Coordinates are
// relative to the model-box centre at a closed length of 1000 px, before camera projection.
export const PREVIEW_LENGTH = 1000;
const HINGE = { x: 26.25, y: -39.99 };
const POSTER = `${import.meta.env.BASE_URL}models/scissors-${DETAILED_SCISSORS ? '' : 'mobile-'}poster.webp`;
const HALVES = [
  { name: 'lower', left: -164, top: -504, width: 240, height: 885, depth: -8, offset: 0 },
  { name: 'upper', left: -20, top: -504, width: 184, height: 1010, depth: 11, offset: -240 },
];

export default function ShearsPreview({ modelRef, lowerRef, upperRef }) {
  return (
    <div ref={modelRef} className="absolute left-0 top-0" style={{ transformOrigin: '0 0', transformStyle: 'preserve-3d' }}>
      {HALVES.map(({ name, left, top, width, height, depth, offset }) => (
        <span
          key={name}
          ref={name === 'upper' ? upperRef : lowerRef}
          className="absolute"
          style={{
            left, top, width, height,
            background: `url("${POSTER}") ${offset}px 0 / 424px 1010px no-repeat`,
            translate: `0 0 ${depth}px`,
            transformOrigin: `${HINGE.x - left}px ${HINGE.y - top}px`,
          }}
        />
      ))}
    </div>
  );
}

