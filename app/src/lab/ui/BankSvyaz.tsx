'use client';

import { useContext, useEffect, useSyncExternalStore } from 'react';
import { usePolnyyDostup } from '@/lib/tarify/dostup';
import { uchitel } from '../bank/pravila';
import { ustanovit } from '../bank/rol';
import { istochnik, katalog } from '../bank/istochniki';
import { zadacha } from '../bank/zadacha';
import { CollabContext } from './CollabUi';

const nichego = () => () => {};

/**
 * Роль и доступ для задач из банка (bank/rol.ts): учитель — ведущий
 * комнаты или доска без совместной работы; полный доступ — правилом
 * генератора (usePolnyyDostup). Ничего не рисует.
 */
export function BankSvyaz() {
  const c = useContext(CollabContext)?.collab ?? null;
  const vedushchiy = useSyncExternalStore(
    (l) => (c ? c.onChange(l) : nichego()),
    () => (c ? c.host : true),
    () => true,
  );
  const polnyy = usePolnyyDostup();
  useEffect(() => {
    ustanovit({ uchitel: uchitel(c !== null, vedushchiy), polnyy });
  }, [c, vedushchiy, polnyy]);
  useEffect(() => {
    // Для автотестов (scripts/check-lab-bank.mjs): банк доски без окна выбора.
    (window as unknown as { __labBank?: unknown }).__labBank = { katalog, istochnik, zadacha };
  }, []);
  useEffect(() => {
    const f = () => ustanovit({ probnye: Date.now() });
    window.addEventListener('budetege:probnye', f);
    window.addEventListener('storage', f);
    return () => {
      window.removeEventListener('budetege:probnye', f);
      window.removeEventListener('storage', f);
    };
  }, []);
  return null;
}
