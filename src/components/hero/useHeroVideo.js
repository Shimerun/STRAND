import { useEffect, useRef, useState } from 'react';
import { useMotionValueEvent } from 'framer-motion';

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
  const visible = enabled && !failed;
  useMotionValueEvent(aim, 'change', value => setAtTop(value === 0));

  // The moving flap uses the same frame as the paused video without a second player.
  function copyFrame() {
    const player = video.current;
    const canvas = flap.current;
    if (!canvas || !player || player.readyState < 2) return;
    canvas.width = player.videoWidth;
    canvas.height = player.videoHeight;
    canvas.getContext('2d')?.drawImage(player, 0, 0);
  }

  const blockAutoplay = () => setManualPause(true);

  useEffect(() => {
    const player = video.current;
    if (!visible || !player) return;
    if (atTop && !manualPause) {
      play(player, blockAutoplay);
    } else {
      player.pause();
      if (!atTop) copyFrame();
    }
  }, [visible, atTop, manualPause]);

  return {
    video, flap, visible, atTop, playing,
    toggle: () => setManualPause(paused => !paused),
    events: {
      onLoadedData: () => { if (!atTop) copyFrame(); },
      onSeeked: () => { if (!atTop) copyFrame(); },
      onPlaying: () => setPlaying(true),
      onPause: () => setPlaying(false),
      // WebKit can pause at the wrap point of a native loop even while the hero is still in view.
      onEnded: ({ currentTarget }) => {
        if (aim.get() === 0 && !manualPause) play(currentTarget, blockAutoplay);
      },
      onError: () => setFailed(true),
    },
  };
}
