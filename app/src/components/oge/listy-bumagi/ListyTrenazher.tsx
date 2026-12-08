'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { RASKLADKI } from '@/content/oge/listy-bumagi/raskladki';
import { variant } from '@/lib/oge/listy-bumagi/zadachi';
import { pokazOtveta } from '@/lib/oge/chisla';
import type { Proverka } from '@/lib/otvet/tipy';
import { UslovieListov, VoprosListov } from './Uslovie';

/**
 * Тренажёр «Листы бумаги»: вариант из пяти вопросов (как задания 1–5
 * ОГЭ) — случайная таблица из четырёх форматов, раскладка листа А0 на
 * рисунке и вопросы всех видов задачника. Ответ проверяется по правилам
 * бланка (OtvetForma → proverit): в задании 1 — цифры подряд, дальше —
 * число с запятой.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function ListyTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [raskladkaId, setRaskladkaId] = useState<string>('');
  const [itogi, setItogi] = useState<(Proverka | null)[]>([null, null, null, null, null]);

  const v = useMemo(
    () => variant(RASKLADKI, zerno, raskladkaId === '' ? undefined : raskladkaId),
    [zerno, raskladkaId],
  );

  function novyy(id: string = raskladkaId) {
    setRaskladkaId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setItogi([null, null, null, null, null]);
  }

  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Рисунок</span>
          <select className="input" value={raskladkaId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любой — случайный</option>
            {RASKLADKI.map((r) => (
              <option key={r.id} value={r.id}>
                {r.imya}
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

      <UslovieListov raskladka={v.raskladka} uslovie={v.uslovie} />

      <ol className="oge-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          return (
            <KartochkaVoprosa
              key={`${zerno}-${raskladkaId}-${i}`}
              nomer={i + 1}
              metka={`Задание ${i + 1}`}
              itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
            >
              <VoprosListov v={q} />
              <OtvetForma
                id={`lb-otvet-${i}`}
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
