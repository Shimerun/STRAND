import { useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Euler, Quaternion, Vector3 } from 'three';
import { rig } from './rig.js';
import { createSheet } from './sheet.js';

const RIG_PRIORITY = -1; // runs before Shears reads openRef; negative keeps auto-rendering on

/**
 * Drives the 3D shears from the shared motion (rigMotion.js): writes the transform into groupRef, the roll
 * about the long axis into rollRef (a group inside it), the opening (degrees per half) into openRef, the fade
 * into layerRef and the projected tip into `rig`; while the hero is cut, the photo acts as a sheet (sheet.js)
 * with its shadow catcher in shadowRef. hold: null | 'open' | 'closed' — the debug helper pins the opening.
 */
export function useScissorsRig({ controls, active, maxOpen, length, layerRef, hold = null }) {
  const { signals, scrollY, dock, step, poseRef, drawRef, wake } = controls;
  const groupRef = useRef(null);
  const rollRef = useRef(null);
  const shadowRef = useRef(null);
  const openRef = useRef(0);
  const opacityRef = useRef(-1);
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const [sheet] = useState(() => createSheet());
  const [tmp] = useState(() => ({ tip: new Vector3(), euler: new Euler(), qHero: new Quaternion(), qTrack: new Quaternion() }));

  useLayoutEffect(() => {
    if (!active) return undefined;
    drawRef.current = invalidate;
    invalidate();
    return () => {
      if (drawRef.current === invalidate) drawRef.current = null;
    };
  }, [active, drawRef, invalidate]);

  useFrame(({ viewport, size, camera }, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const unit = viewport.factor; // CSS px per world unit at z = 0
    // The hidden first draw uses the poster's pose without advancing the shared motion twice.
    const frame = (!active && poseRef.current) || step({
      dt: delta,
      scrollY: scrollY.get(),
      dock: dock.get(),
      signals: signals.current,
      screen: size,
      unit,
      length,
      maxOpen,
    });

    group.position.set((frame.x - size.width / 2) / unit, (size.height / 2 - frame.y) / unit, 0);
    group.scale.setScalar(frame.length / unit / length);
    const { tip, euler, qHero, qTrack } = tmp;
    const { heroRotation: h, trackRotation: t } = frame;
    qHero.setFromEuler(euler.set(h.x, h.y, h.z));
    qTrack.setFromEuler(euler.set(t.x, t.y, t.z));
    group.quaternion.slerpQuaternions(qHero, qTrack, frame.dock);
    if (rollRef.current) rollRef.current.rotation.y = frame.roll;
    group.updateMatrixWorld();
    sheet({ group, paper: frame.paper, reach: frame.reach / unit, gl, shadow: shadowRef.current });

    if (hold === 'open') openRef.current = maxOpen;
    else if (hold === 'closed') openRef.current = 0;
    else openRef.current = frame.open;

    const { opacity } = frame;
    if (opacity !== opacityRef.current && layerRef.current) layerRef.current.style.opacity = String(opacity);
    opacityRef.current = opacity;

    if (!active) return;
    poseRef.current = frame;
    tip.set(0, length / 2, 0).applyMatrix4(group.matrixWorld).project(camera);
    rig.tipX = ((tip.x + 1) / 2) * size.width;
    rig.tipY = ((1 - tip.y) / 2) * size.height;

    if (frame.active) wake();
  }, RIG_PRIORITY);

  return { groupRef, rollRef, shadowRef, openRef, attach: sheet.attach };
}
