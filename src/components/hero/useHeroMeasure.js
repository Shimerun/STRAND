import { useLayoutEffect } from 'react';
import { offsetIn, readPlanes, writePlanes } from './portalPlanes.js';

// CSS overlaps the hero and About. Measure the settled layout before paint for the moving layers.
export function useHeroMeasure({ sectionRef, frameRef, underlayRef, ready, enabled, onTallChange, width, height, pin, actionsRight, flight, scene }) {
  useLayoutEffect(() => {
    if (!ready) return undefined;
    const section = sectionRef.current;
    const frame = frameRef.current;
    const underlay = underlayRef.current;
    const content = frame.querySelector('[data-hero-content]');
    const actions = content.querySelector('[data-hero-actions]');
    const actionGroups = Array.from(actions.children);
    let measured = '';
    const measure = (entries) => {
      const sectionHeight = section.offsetHeight;
      const frameWidth = frame.offsetWidth;
      const frameHeight = frame.offsetHeight;
      const right = Math.max(...actionGroups.map(group => offsetIn(group, frame).left + group.offsetWidth));
      const fits = offsetIn(actions, content).top + actions.offsetHeight <= parseFloat(getComputedStyle(content).minHeight) + 1;
      const pinPx = Math.max(sectionHeight - frameHeight, 0);
      const restTop = section.offsetTop + pinPx;
      const key = `${frameWidth} ${frameHeight} ${sectionHeight} ${restTop} ${right} ${fits}`;
      if (key === measured && !entries.some(({ target }) => target === underlay)) return;
      measured = key;
      // Offsets are layout only: the transforms already on the planes never skew them.
      const planes = enabled && fits && underlay ? readPlanes(underlay, frameWidth, frameHeight) : null;
      // Text enlargement or a very short viewport must leave every action in the normal scroll flow.
      onTallChange(!fits);
      width.set(frameWidth);
      height.set(frameHeight);
      pin.set(pinPx);
      actionsRight.set(right);
      if (!planes) return;
      underlay.dataset.restTop = String(restTop);
      scene.current = planes;
      writePlanes(scene.current, flight.get());
    };
    // ResizeObserver runs after layout, so no geometry read forces layout inside React's commit.
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(frame);
    observer.observe(actions);
    if (underlay) observer.observe(underlay);
    actionGroups.forEach(group => observer.observe(group)); // inline actions can resize when the font loads
    return () => {
      observer.disconnect();
      if (!underlay) return;
      delete underlay.dataset.restTop;
      writePlanes(scene.current, null);
      scene.current = null;
    };
  }, [sectionRef, frameRef, underlayRef, ready, enabled, onTallChange, width, height, pin, actionsRight, flight, scene]);
}
