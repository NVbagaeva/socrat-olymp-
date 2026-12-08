'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { PLANY } from '@/content/oge/uchastok/plany';
import { pokazOtveta } from '@/lib/oge/chisla';
import { variant } from '@/lib/oge/uchastok/zadachi';
import type { Proverka } from '@/lib/otvet/tipy';
import { UslovieUchastka, VoprosUchastka } from './Uslovie';

/**
 * Тренажёр «Участок»: вариант из пяти вопросов (как задания 1–5 ОГЭ) на
 * случайном плане участка со случайными номерами объектов. Ответ
 * проверяется по правилам бланка (OtvetForma → proverit): в задании 1 —
 * цифры подряд, дальше — число с запятой. После проверки можно открыть
 * разбор; «Новый вариант» — другие числа и номера.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function UchastokTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [planId, setPlanId] = useState<string>('');
  const [itogi, setItogi] = useState<(Proverka | null)[]>([null, null, null, null, null]);

  const v = useMemo(
    () => variant(PLANY, zerno, planId === '' ? undefined : planId),
    [zerno, planId],
  );

  function novyy(id: string = planId) {
    setPlanId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setItogi([null, null, null, null, null]);
  }

  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>План участка</span>
          <select className="input" value={planId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любой — случайный</option>
            {PLANY.map((p) => (
              <option key={p.id} value={p.id}>
                {p.imya}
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

      <UslovieUchastka plan={v.plan} nomera={v.nomera} />

      <ol className="oge-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          return (
            <KartochkaVoprosa
              key={`${zerno}-${planId}-${i}`}
              nomer={i + 1}
              metka={`Задание ${i + 1}`}
              itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
            >
              <VoprosUchastka v={q} />
              <OtvetForma
                id={`uch-otvet-${i}`}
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
