'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { Zadacha18 } from '@/lib/zadanie18/trenazher/bank';
import { razdelBase } from '@/lib/paths';
import { ZADANIE18 } from '@/content/zadanie18';

/** Адрес файла банка (app/zadaniya/planimetriya-dokazatelstvo/bank-18.json). */
export const BANK_18_URL = `${razdelBase(ZADANIE18.slug)}/bank-18.json`;

let zapros: Promise<Zadacha18[]> | null = null;

/** Банк качается один раз за визит; сбой сети в кеше не застревает. */
function zagruzitBank18(): Promise<Zadacha18[]> {
  zapros ??= fetch(BANK_18_URL)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Zadacha18[]>;
    })
    .catch((e: unknown) => {
      zapros = null;
      throw e;
    });
  return zapros;
}

/**
 * Тренажёр и генератор №18 без банка в HTML: банк приезжает файлом
 * сразу после загрузки страницы, до того — место под экран.
 */
export function Bank18Lazy({ children }: { children: (bank: Zadacha18[]) => ReactNode }) {
  const [bank, setBank] = useState<Zadacha18[] | null>(null);
  const [oshibka, setOshibka] = useState(false);
  useEffect(() => {
    let zhiv = true;
    zagruzitBank18()
      .then((b) => zhiv && setBank(b))
      .catch(() => zhiv && setOshibka(true));
    return () => {
      zhiv = false;
    };
  }, []);
  if (bank !== null) return <>{children(bank)}</>;
  return (
    <p className="t-body" style={{ minHeight: 480 }} role="status">
      {oshibka ? 'Не удалось загрузить задачи. Обновите страницу.' : 'Задачи загружаются…'}
    </p>
  );
}
