'use client';
import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 767.98px)';

/** Узкий экран (телефон): панели доски собираются компактнее. Совпадает с границей в lab.css. */
export function usePhone(): boolean {
  return useSyncExternalStore(
    (l) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener('change', l);
      return () => m.removeEventListener('change', l);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
