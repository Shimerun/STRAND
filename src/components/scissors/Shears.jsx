import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';
import { Box3, LoopOnce, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { DETAILED_SCISSORS } from './modelVariant.js';

export const CONFIG = {
  ORIENTATION: [0, 0, -Math.PI / 2], // Euler radians: blades point +Y, rings -Y, shears flat in the XY plane
  SCALE: 4,               // long axis in world units
  PIVOT: null,            // [x,y,z] in model space (screw / point between the halves); null = bounding-box centre
  MAX_OPEN: 30,           // max degrees PER HALF; I tune this by eye so the blades never cross
};

// The desktop preview preserves normals and UVs during mesh simplification and uses 512px textures.
// The existing 128 KB mobile model is small enough to load directly behind its poster.
const MODEL_FILE = DETAILED_SCISSORS ? 'scissors.glb' : 'scissors-mobile.glb';
const MODEL_URL = `${import.meta.env.BASE_URL}models/${MODEL_FILE}`;
const FIRST_MODEL_URL = DETAILED_SCISSORS ? `${import.meta.env.BASE_URL}models/scissors-preview.glb` : MODEL_URL;
const enableMeshopt = (loader) => loader.setMeshoptDecoder(MeshoptDecoder);
const SAMPLES = 120;

// Bounding box in the model's own space, independent of where the scene is mounted.
function modelBox(root) {
  root.updateWorldMatrix(true, true);
  const toRoot = new Matrix4().copy(root.matrixWorld).invert();
  const relative = new Matrix4();
  const box = new Box3();
  const part = new Box3();
  root.traverse((object) => {
    if (!object.isMesh) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    part.copy(object.geometry.boundingBox).applyMatrix4(relative.multiplyMatrices(toRoot, object.matrixWorld));
    box.union(part);
  });
  const size = box.getSize(new Vector3());
  return { center: box.getCenter(new Vector3()).toArray(), maxSize: Math.max(size.x, size.y, size.z) };
}

// Maps "degrees open per half" to a time on the clip: samples each half's rotation away from
// its pose at t = 0 (closed) up to the most open moment, then inverts that curve.
function buildSnipTimeline(clip) {
  const interpolants = clip.tracks.filter((track) => track.name.endsWith('.quaternion')).map((track) => track.createInterpolant());
  if (!interpolants.length) return null;
  const start = interpolants.map((interpolant) => new Quaternion().fromArray(interpolant.evaluate(0)));
  const current = new Quaternion();
  const times = [];
  const angles = [];
  for (let i = 0; i <= SAMPLES; i += 1) {
    const time = (clip.duration * i) / SAMPLES;
    let angle = 0;
    interpolants.forEach((interpolant, j) => {
      angle = Math.max(angle, start[j].angleTo(current.fromArray(interpolant.evaluate(time))));
    });
    times.push(time);
    angles.push(MathUtils.radToDeg(angle));
  }
  const openIndex = angles.indexOf(Math.max(...angles));

  return {
    maxDeg: angles[openIndex],
    timeFor(deg) {
      if (deg <= 0) return 0;
      for (let i = 1; i <= openIndex; i += 1) {
        if (angles[i] >= deg) {
          const span = angles[i] - angles[i - 1] || 1;
          return times[i - 1] + ((deg - angles[i - 1]) / span) * (times[i] - times[i - 1]);
        }
      }
      return times[openIndex];
    },
  };
}

function ShearsModel({ model, config, openRef, onInfo, attach }) {
  const { scene, animations } = model;
  const { actions, mixer } = useAnimations(animations, scene);
  const clip = animations[0];
  const timeline = useMemo(() => (clip ? buildSnipTimeline(clip) : null), [clip]);
  const box = useMemo(() => modelBox(scene), [scene]);
  const pivot = config.PIVOT ?? box.center;

  useLayoutEffect(() => {
    attach(scene);
  }, [attach, scene]);

  useLayoutEffect(() => {
    const action = clip && actions[clip.name];
    if (!action) return undefined;
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true; // the rig scrubs action.time, the clip never plays by itself
    return () => action.stop();
  }, [actions, clip]);

  useEffect(() => {
    onInfo?.({ clipMaxDeg: timeline?.maxDeg ?? null });
  }, [onInfo, timeline]);

  // <primitive> objects are not disposed by R3F. Free the model's GPU resources; three re-uploads them if the
  // cached scene is mounted again (StrictMode, HMR), so the loader cache is kept.
  useEffect(() => () => {
    scene.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      [object.material].flat().forEach((material) => {
        Object.values(material).forEach((value) => value?.isTexture && value.dispose());
        material.dispose();
      });
    });
  }, [scene]);

  useFrame(() => {
    const action = clip && actions[clip.name];
    if (!action || !timeline) return;
    action.time = timeline.timeFor(MathUtils.clamp(openRef.current, 0, config.MAX_OPEN));
    mixer.update(0);
  });

  return (
    <group rotation={config.ORIENTATION} scale={config.SCALE / box.maxSize}>
      <primitive object={scene} position={[-pivot[0], -pivot[1], -pivot[2]]} />
    </group>
  );
}

// Request the detailed mesh only after the lightweight mesh has actually drawn.
// Keep drawing the preview, including scroll/snips, while the transfer is pending or fails.
let detailRequest;
function loadDetail() {
  if (!detailRequest) {
    const loader = new GLTFLoader();
    enableMeshopt(loader);
    detailRequest = loader.loadAsync(MODEL_URL).catch(() => {
      detailRequest = undefined;
      return null;
    });
  }
  return detailRequest;
}

export default function Shears({ active, ...props }) {
  const preview = useLoader(GLTFLoader, FIRST_MODEL_URL, enableMeshopt);
  const [detail, setDetail] = useState(null);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    if (!active || !DETAILED_SCISSORS) return undefined;
    let mounted = true;
    loadDetail().then((model) => {
      if (mounted && model) setDetail(model);
    });
    return () => { mounted = false; };
  }, [active]);
  useLayoutEffect(() => {
    if (detail) invalidate();
  }, [detail, invalidate]);
  const model = detail ?? preview;
  return <ShearsModel key={model.scene.uuid} model={model} {...props} />;
}

useLoader.preload(GLTFLoader, FIRST_MODEL_URL, enableMeshopt);
