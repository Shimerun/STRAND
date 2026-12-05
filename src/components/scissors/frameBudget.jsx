import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BackSide, DoubleSide, FrontSide, Group, Mesh, MeshDepthMaterial, WebGLRenderTarget } from 'three';

// While the shears move: of each `window` frames drawn back to back (a gap over `gapMs` is a pause, not a frame),
// more than `share` over `slowMs` is a missed window.
const WATCH = { window: 90, gapMs: 250, slowMs: 34, share: 0.5, misses: 2 };
const SHADOW_SIDE = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide };

// Links every shader before the first frame: drawn first, the shears blocked the page for most of a second on a phone
// while the GPU compiled them in the middle of a frame (KHR_parallel_shader_compile lets the browser do it aside).
// Each program's uniforms are then read once, a task per program: on first use that read is a round trip to the GPU
// per uniform, and it too used to land in the first frame.
const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0));
export function Compile({ onReady }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    const shadowMaterials = [];
    // The studio's environment map is part of every program: wait for it (Studio bakes it a task later).
    const environment = async () => {
      while (alive && !scene.environment) await nextTask();
    };
    environment()
      .then(async () => {
        if (!alive) return;
        // compileAsync omits the shadow pass. Keep these programs until the first draw has used them.
        const shadows = new Group();
        scene.traverse((object) => {
          if (!object.isMesh || !object.castShadow) return;
          for (const material of [object.material].flat()) {
            const depth = new MeshDepthMaterial({
              map: material.map, alphaMap: material.alphaMap, alphaTest: material.alphaTest,
              side: material.shadowSide ?? SHADOW_SIDE[material.side],
              displacementMap: material.displacementMap, displacementScale: material.displacementScale, displacementBias: material.displacementBias,
            });
            shadowMaterials.push(depth);
            shadows.add(new Mesh(object.geometry, depth));
          }
        });
        const target = new WebGLRenderTarget(1, 1);
        const previous = gl.getRenderTarget();
        let compiling;
        try {
          gl.setRenderTarget(target);
          compiling = gl.compileAsync(shadows, camera, scene);
        } finally {
          gl.setRenderTarget(previous);
          target.dispose();
        }
        await compiling;
      })
      .then(() => alive && gl.compileAsync(scene, camera))
      .catch(() => undefined) // a failed compile surfaces again in the first frame, as before
      .then(async () => {
        for (const program of gl.info.programs ?? []) {
          if (!alive) return;
          program.getUniforms();
          await nextTask();
        }
      })
      .then(() => alive && onReady());
    return () => {
      alive = false;
      for (const material of shadowMaterials) material.dispose();
    };
  }, [gl, scene, camera, onReady]);
  return null;
}

// Swap in the next browser frame, after R3F has submitted the first WebGL draw.
export function Ready({ onReady }) {
  const invalidate = useThree((state) => state.invalidate);
  const frame = useRef(0);
  useFrame(() => {
    frame.current ||= requestAnimationFrame(onReady);
  });
  useLayoutEffect(() => {
    invalidate();
    return () => cancelAnimationFrame(frame.current);
  }, [invalidate]);
  return null;
}

// Only sample frames the rig actually paints. Lower mobile DPR before falling back.
export function FrameWatch({ adaptiveDpr, onSlow }) {
  const state = useRef({ frames: 0, slow: 0, misses: 0 });
  useFrame(({ gl, setDpr }, delta) => {
    const ms = delta * 1000;
    const s = state.current;
    if (ms > WATCH.gapMs || document.hidden) {
      s.frames = 0;
      s.slow = 0;
      s.misses = 0;
      return;
    }
    s.frames += 1;
    if (ms > WATCH.slowMs) s.slow += 1;
    if (s.frames < WATCH.window) return;
    s.misses = s.slow / s.frames > WATCH.share ? s.misses + 1 : 0;
    s.frames = 0;
    s.slow = 0;
    if (s.misses < WATCH.misses) return;
    s.misses = 0;
    if (adaptiveDpr && gl.getPixelRatio() > 1) setDpr(1);
    else onSlow();
  });
  return null;
}
