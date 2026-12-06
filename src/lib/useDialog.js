import { useEffect, useState } from 'react';
import { lockScroll, takePendingFocus, unlockScroll } from './scroll.js';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

// Back to `el` only while it is still there and shown (a card in a row that has since been re-rendered, or a work
// at a width that hides it, is not).
const canTakeFocus = (el) => Boolean(el?.isConnected && el.getClientRects().length > 0);

// What a dialog laid over the page leaves behind it: the siblings of the dialog and of each of its ancestors up to
// <body>, so the whole page but the dialog's own branch.
function pageBehind(root) {
  const behind = [];
  for (let node = root; node.parentElement && node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) if (sibling !== node && sibling.tagName !== 'SCRIPT') behind.push(sibling);
  }
  return behind;
}

/**
 * Modal dialog behaviour for `rootRef`: locks the page scroll, focuses `initialRef` (or the root), keeps Tab
 * inside, makes the page behind it inert, closes on Escape and hands focus back to the opener, or on to the section
 * a link in it went to (scroll.js takePendingFocus). `opener`: the element that opened it; a tap does not always
 * focus it (Safari), so document.activeElement is only the fallback. Returns the root's keydown handler.
 */
export function useDialog(rootRef, initialRef, onClose, { opener: givenOpener = null, manageScroll = true } = {}) {
  // Captured at first render: under StrictMode the effect re-runs after focus has already moved.
  const [opener] = useState(() => givenOpener ?? document.activeElement);

  useEffect(() => {
    const root = rootRef.current;
    if (manageScroll) lockScroll();
    // A dialog portaled to <body> (profile, lightbox) leaves the whole page behind it; one inside the page
    // (the menu) leaves its siblings up the tree. Neither can then be reached with Tab or a screen reader.
    const behind = root ? pageBehind(root).filter((el) => !el.inert) : [];
    behind.forEach((el) => (el.inert = true));
    takePendingFocus(); // a stale one from before the dialog opened
    (initialRef?.current ?? root)?.focus();
    return () => {
      behind.forEach((el) => (el.inert = false));
      if (manageScroll) unlockScroll();
      // Runs after the exit animation, with the page interactive again: focus could not move there before. The
      // section was scrolled to already, so it takes focus where it is.
      const section = takePendingFocus();
      if (canTakeFocus(section)) return section.focus({ preventScroll: true });
      // Not when an action in the dialog already sent focus on: it would be pulled back.
      const active = document.activeElement;
      const lost = !active || active === document.body || root?.contains(active);
      if (lost && canTakeFocus(opener)) opener.focus({ preventScroll: true });
    };
  }, [rootRef, initialRef, opener, manageScroll]);

  return (event) => {
    if (event.key === 'Escape') return onClose();
    if (event.key !== 'Tab') return;
    // Only what is shown: a control hidden at this width (display: none) can never take focus, and the wrap
    // would wait for it while Tab walks out of the dialog.
    const focusable = [...rootRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
    if (!focusable.length) return;
    // WebKit can skip links under its default Tab preference. Step through every visible control explicitly.
    const current = focusable.indexOf(document.activeElement);
    const next = current < 0 ? (event.shiftKey ? focusable.length - 1 : 0)
      : (current + (event.shiftKey ? -1 : 1) + focusable.length) % focusable.length;
    event.preventDefault();
    focusable[next].focus();
  };
}
