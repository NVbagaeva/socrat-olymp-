'use client';

import { useSyncExternalStore } from 'react';
import { generatorBezLimita, generatorOtkryt, probnyhOstalos } from '@/lib/tarify/dostup';
import { dostupNomera, type Dostup } from './pravila';

/**
 * Роль и доступ на доске — вне React-дерева объектов: контекстную
 * панель (contextActions) рисует ContextBar без доступа к комнате.
 * Значения ставит BankSvyaz (ui/BankSvyaz.tsx) внутри LabApp.
 */
interface Sostoyanie {
  /** Учитель: ведущий комнаты или доска без совместной работы. */
  uchitel: boolean;
  /** Полный доступ аккаунта (usePolnyyDostup): тариф или владелец. */
  polnyy: boolean;
  /** Меняется, когда потратили пробную генерацию. */
  probnye: number;
}

let tek: Sostoyanie = { uchitel: true, polnyy: false, probnye: 0 };
const slushateli = new Set<() => void>();

export function ustanovit(patch: Partial<Sostoyanie>): void {
  const next = { ...tek, ...patch };
  if (next.uchitel === tek.uchitel && next.polnyy === tek.polnyy && next.probnye === tek.probnye)
    return;
  tek = next;
  slushateli.forEach((f) => f());
}

export const sostoyanieDoski = (): Sostoyanie => tek;

function podpiska(f: () => void) {
  slushateli.add(f);
  return () => {
    slushateli.delete(f);
  };
}

export function useSostoyanieDoski(): Sostoyanie {
  return useSyncExternalStore(podpiska, sostoyanieDoski, sostoyanieDoski);
}

/** Доступ к области генератора сейчас — правилом генератора. */
export function dostupScope(scope: string): Dostup {
  return dostupNomera({
    polnyy: tek.polnyy,
    bezLimita: generatorBezLimita(scope),
    otkrytBezTarifa: generatorOtkryt(scope),
    probnyh: probnyhOstalos(scope),
  });
}
