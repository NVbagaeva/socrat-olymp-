'use client';

import { useRef } from 'react';
import { kind20, punktId20, trenazher20 } from '@/lib/zadanie20/progress';
import type { ZadachaView20 } from './vid20';
import { Zadacha20, type IshodPunkta20 } from './Zadacha20';

/** Исход пункта → запись в прогресс тренажёра (общий журнал раздела). */
export function useZapisPunkta20() {
  const start = useRef(Date.now());
  return (z: ZadachaView20, bukva: string, ishod: IshodPunkta20) => {
    const seconds = Math.round((Date.now() - start.current) / 1000);
    start.current = Date.now();
    trenazher20.recordAttempt({
      kind: kind20(z.metodGlavnyy),
      taskId: punktId20(z.id, bukva),
      right: ishod !== 'reshenie',
      clean: ishod === 'verno',
      seconds,
      itog: ishod === 'reshenie' ? 'revealed' : 'right',
    });
  };
}

/** Задачи главы списком: каждая — с проверкой по пунктам. */
export function SpisokZadach20({ zadachi }: { zadachi: ZadachaView20[] }) {
  const zapisat = useZapisPunkta20();
  return (
    <ol className="z20-spisok">
      {zadachi.map((z, i) => (
        <li key={z.id}>
          <Zadacha20 z={z} no={i + 1} onIshod={(b, ishod) => zapisat(z, b, ishod)} />
        </li>
      ))}
    </ol>
  );
}
