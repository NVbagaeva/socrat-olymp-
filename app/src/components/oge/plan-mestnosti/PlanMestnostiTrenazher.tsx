'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { KARTY } from '@/content/oge/plan-mestnosti/karty';
import { pokazOtveta } from '@/lib/oge/chisla';
import { variant } from '@/lib/oge/plan-mestnosti/zadachi';
import type { Proverka } from '@/lib/otvet/tipy';
import { UsloviePlana, VoprosPlana } from './Uslovie';

/**
 * Тренажёр «План местности»: вариант из пяти вопросов (как задания 1–5
 * ОГЭ) на случайной карте со случайными номерами пунктов и скоростями.
 * Ответ проверяется по правилам бланка (OtvetForma → proverit): в
 * задании 1 — цифры подряд, дальше — число с запятой. После проверки
 * можно открыть разбор; «Новый вариант» — другие числа и номера.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function PlanMestnostiTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [kartaId, setKartaId] = useState<string>('');
  const [itogi, setItogi] = useState<(Proverka | null)[]>([null, null, null, null, null]);

  const v = useMemo(
    () => variant(KARTY, zerno, kartaId === '' ? undefined : kartaId),
    [zerno, kartaId],
  );

  function novyy(id: string = kartaId) {
    setKartaId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setItogi([null, null, null, null, null]);
  }

  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Карта</span>
          <select className="input" value={kartaId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любая — случайная</option>
            {KARTY.map((k) => (
              <option key={k.id} value={k.id}>
                {k.imya}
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

      <UsloviePlana karta={v.karta} nomera={v.nomera} skorosti={v.skorosti} />

      <ol className="oge-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          return (
            <KartochkaVoprosa
              key={`${zerno}-${kartaId}-${i}`}
              nomer={i + 1}
              metka={`Задание ${i + 1}`}
              itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
            >
              <VoprosPlana v={q} />
              <OtvetForma
                id={`pm-otvet-${i}`}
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
