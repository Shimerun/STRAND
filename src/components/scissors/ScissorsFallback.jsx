import { useCallback, useLayoutEffect, useRef } from 'react';
import { CAMERA, FLAT, VIEW_HEIGHT } from './pose.js';
import { heroPose } from './rigMotion.js';
import ShearsPreview, { PREVIEW_LENGTH } from './ShearsPreview.jsx';
import { measureHeroBand } from './useScissorsSignals.js';

function measureLayer(layer) {
  const screen = { width: layer.clientWidth, height: layer.clientHeight };
  layer.style.perspective = `${screen.height * CAMERA.position[2] / VIEW_HEIGHT}px`;
  return screen;
}

function place(model, pose) {
  const { x, y, z } = pose.rotation;
  const scale = pose.length / PREVIEW_LENGTH;
  model.style.transform =
    `translate3d(${pose.x}px, ${pose.y}px, 0) rotateX(${-x}rad) rotateY(${y}rad) rotateZ(${-z}rad) rotateY(${pose.roll ?? 0}rad) scale3d(${scale}, ${scale}, ${scale})`;
}

// The original Snip clip stops at 16 degrees on each half.
function openHalves(upper, lower, deg) {
  const angle = Math.min(deg, 16);
  upper.style.transform = `rotate(${-angle}deg)`;
  lower.style.transform = `rotate(${angle}deg)`;
}

// Same motion as the 3D shears (shared rigMotion), drawn on demand with requestAnimationFrame.
function MovingShears({ controls, onHandoff }) {
  const { signals, scrollY, dock, step, poseRef, drawRef, wake } = controls;
  const layerRef = useRef(null);
  const modelRef = useRef(null);
  const upperRef = useRef(null);
  const lowerRef = useRef(null);
  const loop = useRef({ raf: 0, last: 0, tick: null });
  const requestFrame = useCallback(() => {
    const current = loop.current;
    if (current.raf || !current.tick) return;
    current.raf = requestAnimationFrame((now) => {
      current.raf = 0;
      current.tick?.(now);
    });
  }, []);
  useLayoutEffect(() => {
    const current = loop.current;
    const layer = layerRef.current;
    const model = modelRef.current;
    const upper = upperRef.current;
    const lower = lowerRef.current;
    const handoffStart = performance.now();
    let opacity = -1;
    // The layer's size is read when it changes, never in the frame loop (that forced a layout every frame).
    let screen = measureLayer(layer);
    const resized = new ResizeObserver(() => {
      screen = measureLayer(layer);
      wake();
    });
    resized.observe(layer);
    current.tick = (now) => {
      // During the brief dissolve the live canvas owns the clock and both layers use its pose.
      const frame = (onHandoff && poseRef.current) || step({
        dt: current.last ? (now - current.last) / 1000 : 0,
        scrollY: scrollY.get(),
        dock: dock.get(),
        signals: signals.current,
        screen,
        unit: screen.height / VIEW_HEIGHT,
        length: FLAT.length,
        maxOpen: FLAT.maxOpen,
      });
      current.last = now;
      if (!onHandoff) poseRef.current = frame;
      place(model, frame);
      openHalves(upper, lower, frame.open);
      const blend = onHandoff ? Math.max(0, 1 - (now - handoffStart) / 120) : 1;
      const nextOpacity = frame.opacity * blend;
      if (nextOpacity !== opacity) layer.style.opacity = String(nextOpacity);
      opacity = nextOpacity;
      if (onHandoff) {
        if (blend > 0) requestFrame();
        else onHandoff();
      } else if (frame.active) wake();
    };
    if (!onHandoff) drawRef.current = requestFrame;
    if (poseRef.current) current.tick(performance.now());
    else requestFrame();
    return () => {
      if (drawRef.current === requestFrame) drawRef.current = null;
      resized.disconnect();
      cancelAnimationFrame(current.raf);
      current.raf = 0;
      current.tick = null;
    };
  }, [dock, drawRef, onHandoff, poseRef, requestFrame, scrollY, signals, step, wake]);

  return (
    <div ref={layerRef} className="scissors-layer" style={{ opacity: 0 }} aria-hidden="true">
      <ShearsPreview modelRef={modelRef} upperRef={upperRef} lowerRef={lowerRef} />
    </div>
  );
}

// Reduced motion: a closed pair in the hero pose that scrolls away with the hero; no travel, no motion.
function StillShears() {
  const layerRef = useRef(null);
  const modelRef = useRef(null);

  useLayoutEffect(() => {
    const placeStill = () => {
      const screen = measureLayer(layerRef.current);
      place(modelRef.current, heroPose(screen, screen.height / VIEW_HEIGHT, FLAT.length, 0, 0, measureHeroBand()));
    };
    placeStill();
    window.addEventListener('resize', placeStill);
    return () => window.removeEventListener('resize', placeStill);
  }, []);

  return (
    <div ref={layerRef} className="scissors-layer" style={{ position: 'absolute' }} aria-hidden="true">
      <ShearsPreview modelRef={modelRef} />
    </div>
  );
}

/** Model renders for devices without (fast) WebGL; still: the reduced-motion variant. */
export default function ScissorsFallback({ still = false, controls, onHandoff = null }) {
  return still ? <StillShears /> : <MovingShears controls={controls} onHandoff={onHandoff} />;
}
