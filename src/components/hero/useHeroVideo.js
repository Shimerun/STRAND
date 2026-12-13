import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent } from 'framer-motion';
import { site } from '../../data/site.js';
import { assetUrl } from '../../lib/assetUrl.js';

const H264_SRC = assetUrl(site.images.heroVideo);
const AV1_SRC = assetUrl(site.images.heroVideoAv1);
const AV1_CONFIG = {
  type: 'file',
  video: {
    contentType: 'video/mp4; codecs="av01.0.08M.10"',
    width: 1920,
    height: 1080,
    bitrate: 2_200_000,
    framerate: 25,
  },
};

async function preferredSource() {
  try {
    const info = await navigator.mediaCapabilities?.decodingInfo?.(AV1_CONFIG);
    if (info?.supported && info.smooth && info.powerEfficient) return AV1_SRC;
  } catch {
    return H264_SRC;
  }
  return H264_SRC;
}

function play(player, onBlocked) {
  void player.play().catch(error => {
    if (error.name === 'NotAllowedError') onBlocked();
  });
}

export function useHeroVideo(enabled, aim) {
  const video = useRef(null);
  const flap = useRef(null);
  const [atTop, setAtTop] = useState(aim.get() === 0);
  const [manualPause, setManualPause] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [src, setSrc] = useState(null);
  const visible = enabled && Boolean(src) && !failed;
  useMotionValueEvent(aim, 'change', value => setAtTop(value === 0));

  useEffect(() => {
    if (!enabled || src) return;
    let active = true;
    void preferredSource().then(nextSource => {
      if (active) setSrc(nextSource);
    });
    return () => { active = false; };
  }, [enabled, src]);

  // The moving flap uses the same frame as the paused video without a second player.
  function copyFrame() {
    const player = video.current;
    const canvas = flap.current;
    if (!canvas || !player || player.readyState < 2) return;
    if (canvas.width !== player.videoWidth) canvas.width = player.videoWidth;
    if (canvas.height !== player.videoHeight) canvas.height = player.videoHeight;
    canvas.getContext('2d')?.drawImage(player, 0, 0);
  }

  const blockAutoplay = () => setManualPause(true);

  useEffect(() => {
    const player = video.current;
    if (!visible || !player) return;
    const syncPlayback = () => {
      if (atTop && !manualPause && !document.hidden) play(player, blockAutoplay);
      else player.pause();
    };
    syncPlayback();
    if (!atTop) copyFrame();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [visible, atTop, manualPause, src]);

  return {
    video, flap, src, visible, atTop, playing,
    toggle: () => setManualPause(paused => !paused),
    events: {
      onLoadedData: () => { if (!atTop) copyFrame(); },
      onSeeked: () => { if (!atTop) copyFrame(); },
      onPlaying: () => setPlaying(true),
      onPause: () => setPlaying(false),
      // WebKit can pause at the wrap point of a native loop even while the hero is still in view.
      onEnded: ({ currentTarget }) => {
        if (aim.get() === 0 && !manualPause && !document.hidden) play(currentTarget, blockAutoplay);
      },
      onError: () => {
        setPlaying(false);
        if (src === AV1_SRC) setSrc(H264_SRC);
        else setFailed(true);
      },
    },
  };
}
