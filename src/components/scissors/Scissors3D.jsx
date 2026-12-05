import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import ContextWatch from '../WebGLContextWatch.jsx';
import { Compile, FrameWatch, Ready } from './frameBudget.jsx';
import { CAMERA } from './pose.js';
import { DETAILED_SCISSORS } from './modelVariant.js';
import Shears, { CONFIG } from './Shears.jsx';
import { SHEET_Z } from './sheet.js';
import Studio from './Studio.jsx';
import { useScissorsRig } from './useScissorsRig.js';

// Dev-only helper: the dynamic import is dead code in production builds.
const ScissorsDebug = import.meta.env.DEV ? lazy(() => import('./ScissorsDebug.jsx')) : null;
const isDebug = () => import.meta.env.DEV && new URLSearchParams(window.location.search).has('debug');

const SHADOW_PLANE = [40, 40]; // world units, wider than any viewport
// Pixel density of the full-screen canvas, which redraws on every scroll frame while the shears move. Below
// desktop the shears are at most ~240px long, so 1.25 looks the same as 1.75 and halves the pixels per frame.
const DPR = DETAILED_SCISSORS ? [1, 1.75] : [1, 1.25];
const EXPOSURE = 1.05;
// PCF, which three 0.187 draws anyway: R3F's default (soft) was switched to it on the first frame, after the shaders
// had been compiled for soft, and every program was linked again in the middle of that frame.
const SHADOWS = 'percentage';
function Rig({ controls, active, config, hold, layerRef, showAxes, onInfo }) {
  const { groupRef, rollRef, shadowRef, openRef, attach } = useScissorsRig({ controls, active, maxOpen: config.MAX_OPEN, length: config.SCALE, layerRef, hold });

  return (
    <>
      <group ref={groupRef}>
        <group ref={rollRef}>
          <Shears active={active} config={config} openRef={openRef} onInfo={onInfo} attach={attach} />
        </group>
        {showAxes && <axesHelper args={[2.5]} />}
      </group>
      {/* Shadow catcher on the hero photo while it is cut; transparent everywhere else. */}
      <mesh ref={shadowRef} position={[0, 0, SHEET_Z]} receiveShadow visible={false}>
        <planeGeometry args={SHADOW_PLANE} />
        <shadowMaterial transparent depthWrite={false} opacity={0} />
      </mesh>
    </>
  );
}

/** The lightweight poster stays visible until this canvas has rendered a frame. */
export default function Scissors3D({ controls, active, onReady, onLost, onSlow }) {
  const [debug] = useState(isDebug);
  const [config, setConfig] = useState(CONFIG);
  const [hold, setHold] = useState(debug ? 'open' : null);
  const [info, setInfo] = useState(null);
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);
  const layerRef = useRef(null);

  return (
    <>
      <div ref={layerRef} className="scissors-layer" style={{ opacity: 0, visibility: active ? 'visible' : 'hidden' }} aria-hidden="true">
        <Canvas
          frameloop={compiled ? 'demand' : 'never'}
          shadows={SHADOWS}
          dpr={DPR}
          camera={CAMERA}
          gl={{ antialias: true, alpha: true }}
          resize={{ scroll: false }}
          style={{ pointerEvents: 'none' }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping;
            gl.toneMappingExposure = EXPOSURE;
            gl.localClippingEnabled = true; // sheet.js: the blade under the hero photo
          }}
        >
          <ContextWatch onLost={onLost} />
          <Studio />
          <Suspense fallback={null}>
            <Rig controls={controls} active={active} config={config} hold={hold} layerRef={layerRef} showAxes={debug} onInfo={debug ? setInfo : undefined} />
            {!active && <Compile onReady={onCompiled} />}
            {compiled && !active && <Ready onReady={onReady} />}
            {active && !debug && <FrameWatch adaptiveDpr={!DETAILED_SCISSORS} onSlow={onSlow} />}
          </Suspense>
        </Canvas>
      </div>
      {debug && ScissorsDebug && (
        <Suspense fallback={null}>
          <ScissorsDebug config={config} onChange={setConfig} hold={hold} onHold={setHold} info={info} />
        </Suspense>
      )}
    </>
  );
}
