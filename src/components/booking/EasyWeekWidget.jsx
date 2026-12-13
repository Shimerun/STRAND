import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { site } from '../../data/site.js';
import { lockScroll, unlockScroll } from '../../lib/scroll.js';
import CloseButton from '../CloseButton.jsx';

const OpenEasyWeek = createContext(null);
const LOAD_HINT_MS = 12_000;

function httpsUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export const useOpenEasyWeek = () => useContext(OpenEasyWeek);

export function EasyWeekProvider({ bookingUrl, children }) {
  const providerOrigin = httpsUrl(bookingUrl)?.origin;
  const canOpen = providerOrigin && typeof window !== 'undefined' && typeof window.HTMLDialogElement?.prototype.showModal === 'function';
  const [booking, setBooking] = useState(null);
  const close = useCallback(() => setBooking(null), []);
  const open = useCallback((event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const opener = event.currentTarget;
    const url = httpsUrl(opener.href);
    if (!url || url.origin !== providerOrigin) return;

    const frameUrl = new URL(url);
    if (!frameUrl.searchParams.has('ref')) frameUrl.searchParams.set('ref', 'embed_widget');

    event.preventDefault();
    setBooking({ url: url.href, frameUrl: frameUrl.href, opener });
  }, [providerOrigin]);

  return (
    <OpenEasyWeek.Provider value={canOpen ? open : null}>
      {children}
      {booking && createPortal(<EasyWeekDialog booking={booking} providerOrigin={providerOrigin} onClose={close} />, document.body)}
    </OpenEasyWeek.Provider>
  );
}

function EasyWeekDialog({ booking: { url, frameUrl, opener }, providerOrigin, onClose }) {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const frameRef = useRef(null);
  const titleId = useId();
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [redirect, setRedirect] = useState(null);
  const copy = site.ui.bookingWidget;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    // A profile or menu can already own the scroll lock when booking opens.
    const ownsLock = document.documentElement.style.overflow !== 'hidden';
    const onMessage = (event) => {
      if (event.origin !== providerOrigin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type !== 'redirect') return;
      const destination = httpsUrl(event.data.url);
      if (destination) setRedirect(destination.href);
    };

    window.addEventListener('message', onMessage);
    if (ownsLock) lockScroll();
    dialog.showModal();
    closeRef.current.focus({ preventScroll: true });

    return () => {
      window.removeEventListener('message', onMessage);
      dialog.close();
      if (ownsLock) unlockScroll();
      if (opener.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
    };
  }, [opener, providerOrigin]);

  useEffect(() => {
    if (loaded) return undefined;
    const timer = window.setTimeout(() => setSlow(true), LOAD_HINT_MS);
    return () => window.clearTimeout(timer);
  }, [loaded]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      data-lenis-prevent
      className="easyweek-dialog fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-bg p-0 text-text backdrop:bg-bg/85 sm:h-[min(50rem,calc(100dvh-2rem))] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:rounded-lg sm:border sm:border-edge"
    >
      <div className="safe-area-x flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 pb-1 pt-[max(0.25rem,var(--safe-top))] sm:py-2 sm:px-6">
          <h2 id={titleId} className="text-xl leading-tight sm:text-2xl">{site.ui.form.title}</h2>
          <CloseButton ref={closeRef} onClick={onClose} />
        </div>
        <div className="relative min-h-0 flex-1">
          {!loaded && !redirect && (
            <p role="status" className="pointer-events-none absolute left-1/2 top-1/2 z-10 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded bg-bg/95 px-4 py-3 text-center text-sm text-concrete">
              {slow ? copy.loadSlow : copy.loading}
            </p>
          )}
          <iframe ref={frameRef} src={frameUrl} title={copy.frameTitle} referrerPolicy="origin"
            onLoad={() => setLoaded(true)} tabIndex={0} className="block h-full w-full border-0" />
        </div>
        <div aria-live="polite" className="shrink-0 border-t border-line px-5 pb-[env(safe-area-inset-bottom)] sm:px-6 sm:pb-0">
          <a href={redirect ?? url} className={`inline-flex min-h-11 items-center text-sm underline underline-offset-4 ${redirect ? 'font-bold text-text' : 'font-medium text-concrete hover:text-text'}`}>
            {redirect ? copy.continue : copy.openDirect}
          </a>
        </div>
      </div>
    </dialog>
  );
}
