from pathlib import Path
import sys
root=Path(sys.argv[1])
p=root/'src/lib/useMediaQuery.js'
p.write_text('''import { useSyncExternalStore } from 'react';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const queries = new Map();
const serverMatch = () => false;
const noSubscription = () => () => {};

function createQuery(query) {
  const media = window.matchMedia(query);
  const listeners = new Set();
  const notify = () => listeners.forEach((listener) => listener());
  return {
    snapshot: () => media.matches,
    subscribe(listener) {
      if (!listeners.size) media.addEventListener('change', notify);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) media.removeEventListener('change', notify);
      };
    },
  };
}

export function useMediaQuery(query) {
  if (typeof window !== 'undefined' && !queries.has(query)) queries.set(query, createQuery(query));
  const store = queries.get(query);
  return useSyncExternalStore(store?.subscribe ?? noSubscription, store?.snapshot ?? serverMatch, serverMatch);
}

export const usePrefersReducedMotion = () => useMediaQuery(REDUCED_MOTION_QUERY);
''',encoding='utf8',newline='\n')