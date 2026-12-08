'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { SYUZHETY } from '@/content/oge/tarify/syuzhety';
import { pokazOtveta } from '@/lib/oge/chisla';
import { variant } from '@/lib/oge/tarify/zadachi';
import type { Proverka } from '@/lib/otvet/tipy';
import { UslovieTarifov, VoprosTarifov } from './Uslovie';

/**
 * Тренажёр «Тарифы»: вариант из пяти вопросов (как задания 1–5 ОГЭ) на
 * случайном сюжете — график расхода, тариф, вопросы и числа новые.
 * Ответ проверяется по правилам бланка (OtvetForma → proverit): в
 * задании 1 — цифры подряд, дальше — число. После проверки можно
 * открыть разбор; «Новый вариант» — другие вопросы и числа.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function TarifyTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [syuzhetId, setSyuzhetId] = useState<string>('');
  const [itogi, setItogi] = useState<(Proverka | null)[]>([null, null, null, null, null]);

  const v = useMemo(
    () => variant(SYUZHETY, zerno, syuzhetId === '' ? undefined : syuzhetId),
    [zerno, syuzhetId],
  );

  function novyy(id: string = syuzhetId) {
    setSyuzhetId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setItogi([null, null, null, null, null]);
  }

  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Сюжет</span>
          <select className="input" value={syuzhetId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любой — случайный</option>
            {SYUZHETY.map((s) => (
              <option key={s.id} value={s.id}>
                {s.imya}
              </option>
            ))}
          </select>
        </label>
        <p className="oge-tren__schet" aria-live="polite">
          Верно: {verno} из 5
        </p>
        <Button variant="secondary" onClick={() => novyy()}>
          Новый вариант
        </Button>
      </div>

      <UslovieTarifov s={v.syuzhet} />

      <ol className="oge-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          return (
            <KartochkaVoprosa
              key={`${zerno}-${syuzhetId}-${i}`}
              nomer={i + 1}
              metka={`Задание ${i + 1}`}
              itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
            >
              <VoprosTarifov v={q} />
              <OtvetForma
                id={`tf-otvet-${i}`}
                klyuch={q.klyuch}
                reshenie={q.reshenie}
                otvet={pokazOtveta(q.klyuch.otvet, q.klyuch.tip === 'cifry')}
                onItog={(x) => setItogi((a) => a.map((y, j) => (j === i ? x : y)))}
              />
            </KartochkaVoprosa>
          );
        })}
      </ol>
    </div>
  );
}
