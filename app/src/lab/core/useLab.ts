'use client';
import { createContext, useContext, useSyncExternalStore } from 'react';
import type { LabState, LabStore } from './store';

export const LabContext = createContext<LabStore | null>(null);

export function useStore(): LabStore {
  const s = useContext(LabContext);
  if (!s) throw new Error('LabContext не задан');
  return s;
}

export function useLab<T>(sel: (s: LabState) => T): T {
  const store = useStore();
  return useSyncExternalStore(
    store.subscribe,
    () => sel(store.getState()),
    () => sel(store.getState()),
  );
}
