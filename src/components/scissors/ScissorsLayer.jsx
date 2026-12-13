import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../../lib/useMediaQuery.js';
import { hasWebGL, isLowEndDevice, isWebGLOff, rememberWebGLOff } from '../../lib/webgl.js';
import ErrorBoundary from '../ErrorBoundary.jsx';
import CutReveal from './CutReveal.jsx';
import ScissorsFallback from './ScissorsFallback.jsx';
import { createRigMotion } from './rigMotion.js';
import { useScissorsSignals } from './useScissorsSignals.js';

// Yield between module evaluations so the deferred renderer still leaves time for input.
const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));
const Scissors3D = lazy(() =>
  import('three')
    .then(nextTask)
    .then(() => import('@react-three/fiber'))
    .then(nextTask)
    .then(() => import('./Scissors3D.jsx')),
);

const MODE = { webgl: 'webgl', flat: 'flat' };
const SCROLL_QUIET_MS = 220;

function pickMode() {
  if (navigator.connection?.saveData || isLowEndDevice() || isWebGLOff() || !hasWebGL()) return MODE.flat;
  return MODE.webgl;
}

/**
 * Signature shears: WebGL when the device can afford it, otherwise the model's rendered halves. Reduced motion (followed
 * live) unmounts both for the still pair, which stops their frames and listeners.
 */
function MovingScissors() {
  const [mode, setMode] = useState(null);
  const [ready, setReady] = useState(false);
  const [posterFinished, setPosterFinished] = useState(false);
  const [step] = useState(createRigMotion);
  const poseRef = useRef(null);
  const drawRef = useRef(null);
  const draw = useCallback(() => drawRef.current?.(), []);
  const controls = { ...useScissorsSignals(draw, poseRef), step, poseRef, drawRef };
  // The poster follows the first swipe. Start renderer evaluation only after that swipe settles.
  useEffect(() => {
    let idle = 0;
    let timer = 0;
    let lastScroll = -Infinity;
    let scheduled = false;
    let finished = false;
    const markScroll = () => { lastScroll = performance.now(); };
    const choose = () => {
      if (finished || document.hidden) return;
      const wait = SCROLL_QUIET_MS - (performance.now() - lastScroll);
      if (wait > 0) {
        clearTimeout(timer);
        timer = window.setTimeout(choose, wait);
        return;
      }
      finished = true;
      window.removeEventListener('scroll', markScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      setMode(pickMode());
    };
    const onVisibility = () => { if (scheduled && !document.hidden) choose(); };
    const whenIdle = () => {
      scheduled = true;
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(choose, { timeout: 2000 });
      else timer = window.setTimeout(choose, 200);
    };
    window.addEventListener('scroll', markScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (document.readyState === 'complete') whenIdle();
    else window.addEventListener('load', whenIdle, { once: true });
    return () => {
      window.removeEventListener('load', whenIdle);
      window.removeEventListener('scroll', markScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      if (idle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  const finishPoster = useCallback(() => setPosterFinished(true), []);
  const toFlat = useCallback(() => setMode(MODE.flat), []);
  const toFlatForSession = useCallback(() => {
    rememberWebGLOff();
    setMode(MODE.flat);
  }, []);

  return (
    <>
      <CutReveal />
      {mode === MODE.webgl && (
        <ErrorBoundary onError={toFlat}>
          <Suspense fallback={null}>
            <Scissors3D controls={controls} active={ready} onReady={onReady} onLost={toFlat} onSlow={toFlatForSession} />
          </Suspense>
        </ErrorBoundary>
      )}
      {(mode === MODE.flat || !posterFinished) && (
        <ScissorsFallback controls={controls} onHandoff={mode === MODE.webgl && ready ? finishPoster : null} />
      )}
    </>
  );
}

export default function ScissorsLayer() {
  const reduce = usePrefersReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Give the interactive hero a paint before measuring and mounting the decorative rig.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setMounted(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  if (!mounted) return null;
  return reduce ? <ScissorsFallback still /> : <MovingScissors />;
}
