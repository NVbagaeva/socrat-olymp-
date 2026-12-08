'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { NABORY } from '@/content/oge/pechi/nabory';
import { pokazOtveta } from '@/lib/oge/chisla';
import { variant } from '@/lib/oge/pechi/zadachi';
import type { Proverka } from '@/lib/otvet/tipy';
import { UsloviePechey, VoprosPechey } from './Uslovie';

/**
 * Тренажёр «Печь для бани»: вариант из пяти вопросов (как задания 1–5
 * ОГЭ) на одном из шести наборов — парилка, таблица печей, кабель.
 * Доставка, скидки, порядок в таблице задания 1 и арка задания 5 —
 * случайные. Ответ проверяется по правилам бланка (OtvetForma →
 * proverit): в задании 1 — цифры подряд, дальше — число с запятой.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function PechiTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [naborId, setNaborId] = useState<string>('');
  const [itogi, setItogi] = useState<(Proverka | null)[]>([null, null, null, null, null]);

  const v = useMemo(
    () => variant(NABORY, zerno, naborId === '' ? undefined : naborId),
    [zerno, naborId],
  );

  function novyy(id: string = naborId) {
    setNaborId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setItogi([null, null, null, null, null]);
  }

  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Вариант сюжета</span>
          <select className="input" value={naborId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любой — случайный</option>
            {NABORY.map((n) => (
              <option key={n.id} value={n.id}>
                {n.imya}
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

      <UsloviePechey nabor={v.nabor} />

      <ol className="oge-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          return (
            <KartochkaVoprosa
              key={`${zerno}-${naborId}-${i}`}
              nomer={i + 1}
              metka={`Задание ${i + 1}`}
              itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
            >
              <VoprosPechey v={q} />
              <OtvetForma
                id={`pe-otvet-${i}`}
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
