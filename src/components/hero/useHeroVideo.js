import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent } from 'framer-motion';

export function useHeroVideo(enabled, aim, frameVisibility) {
  const video = useRef(null);
  const flap = useRef(null);
  const [atTop, setAtTop] = useState(aim.get() === 0);
  const leftHero = useRef(false);
  const [manualPause, setManualPause] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const visible = enabled && !ended && !failed;
  useMotionValueEvent(frameVisibility, 'change', visibility => {
    if (visibility === 'hidden') leftHero.current = true;
  });
  useMotionValueEvent(aim, 'change', value => {
    // On the way back the image is whole again before the page reaches scroll position zero.
    const returning = value < aim.getPrevious() && value < 1;
    setAtTop(value === 0 || returning);
    if ((returning || value === 0) && leftHero.current) {
      leftHero.current = false;
      setEnded(false);
    }
  });

  // The moving flap uses the same frame as the paused video without a second player.
  function copyFrame() {
    const player = video.current;
    const canvas = flap.current;
    if (!canvas || !player || player.readyState < 2) return;
    canvas.width = player.videoWidth;
    canvas.height = player.videoHeight;
    canvas.getContext('2d')?.drawImage(player, 0, 0);
  }

  useEffect(() => {
    const player = video.current;
    if (!visible || !player) return;
    if (atTop && !manualPause) {
      void player.play().catch(error => {
        if (error.name === 'NotAllowedError') setManualPause(true);
      });
    } else {
      player.pause();
      if (!atTop) copyFrame();
    }
  }, [visible, atTop, manualPause]);

  return {
    video, flap, visible, atTop, playing, ended,
    toggle: () => setManualPause(paused => !paused),
    events: {
      onLoadedData: () => { if (!atTop) copyFrame(); },
      onPlaying: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => setEnded(true),
      onError: () => setFailed(true),
    },
  };
}
