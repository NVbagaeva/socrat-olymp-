'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui';
import { PLANY } from '@/content/oge/kvartira/plany';
import { inputModeOf, proverit, type Proverka } from '@/lib/otvet/tipy';
import { variant } from '@/lib/oge/kvartira/zadachi';
import { Reshenie, TekstVoprosa, UslovieKvartiry } from './Uslovie';

type Itog = Proverka | null;

/**
 * Тренажёр «Квартира»: вариант из пяти вопросов (как задания 1–5 ОГЭ) на
 * случайной планировке с случайными номерами помещений. Ответ
 * проверяется по правилам бланка (lib/otvet/tipy.ts → proverit): в
 * задании 1 — цифры подряд, дальше — число с запятой. После проверки
 * можно открыть разбор; «Новый вариант» — другие числа и номера.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новый вариант» — случайное зерно.
 */
export function KvartiraTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [planId, setPlanId] = useState<string>('');
  const [vvod, setVvod] = useState<string[]>(['', '', '', '', '']);
  const [itogi, setItogi] = useState<Itog[]>([null, null, null, null, null]);
  const [razbor, setRazbor] = useState<boolean[]>([false, false, false, false, false]);

  const v = useMemo(() => variant(PLANY, zerno, planId === '' ? undefined : planId), [zerno, planId]);

  function novyy(id: string = planId) {
    setPlanId(id);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setVvod(['', '', '', '', '']);
    setItogi([null, null, null, null, null]);
    setRazbor([false, false, false, false, false]);
  }

  const zameniv = <T,>(a: readonly T[], i: number, x: T) => a.map((y, j) => (j === i ? x : y));
  const verno = itogi.filter((x) => x?.kind === 'right').length;

  return (
    <div className="kv-tren">
      <div className="kv-tren__panel">
        <label className="kv-tren__vybor">
          <span>Планировка</span>
          <select value={planId} onChange={(e) => novyy(e.target.value)}>
            <option value="">Любая — случайная</option>
            {PLANY.map((p) => (
              <option key={p.id} value={p.id}>
                {p.imya}
              </option>
            ))}
          </select>
        </label>
        <p className="kv-tren__schet" aria-live="polite">
          Верно: {verno} из 5
        </p>
        <Button variant="secondary" onClick={() => novyy()}>
          Новый вариант
        </Button>
      </div>

      <UslovieKvartiry plan={v.plan} nomera={v.nomera} />

      <ol className="kv-voprosy">
        {v.voprosy.map((q, i) => {
          const itog = itogi[i] ?? null;
          const id = `kv-otvet-${i}`;
          return (
            <li key={`${zerno}-${i}`} className="kv-vopros" data-itog={itog?.kind ?? 'net'}>
              <span className="kv-vopros__nomer" aria-hidden="true">
                {i + 1}
              </span>
              <div className="kv-vopros__telo">
                <TekstVoprosa v={q} />
                <form
                  className="kv-otvet"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setItogi(zameniv(itogi, i, proverit(vvod[i] ?? '', q.klyuch)));
                  }}
                >
                  <label htmlFor={id}>Ответ:</label>
                  <input
                    id={id}
                    className="kv-otvet__pole"
                    inputMode={inputModeOf(q.klyuch.tip)}
                    autoComplete="off"
                    value={vvod[i] ?? ''}
                    onChange={(e) => {
                      setVvod(zameniv(vvod, i, e.target.value));
                      if (itog !== null) setItogi(zameniv(itogi, i, null));
                    }}
                  />
                  <Button type="submit" size="sm">
                    Проверить
                  </Button>
                  <button
                    type="button"
                    className="kv-otvet__razbor"
                    aria-expanded={razbor[i] ?? false}
                    onClick={() => setRazbor(zameniv(razbor, i, !(razbor[i] ?? false)))}
                  >
                    {razbor[i] ? 'Скрыть разбор' : 'Разбор'}
                  </button>
                </form>
                <p className="kv-otvet__itog" aria-live="polite">
                  {itog === null
                    ? null
                    : itog.kind === 'right'
                      ? 'Верно!'
                      : itog.kind === 'wrong'
                        ? 'Неверно. Попробуйте ещё раз или откройте разбор.'
                        : itog.kind === 'format'
                          ? itog.hint
                          : `Значение верное, но в бланк пишут десятичную дробь: ${itog.decimal}.`}
                </p>
                {razbor[i] ? (
                  <div className="kv-vopros__razbor">
                    <Reshenie shagi={q.reshenie} />
                    <p className="kv-vopros__otvet">
                      Ответ: <strong>{q.klyuch.otvet}</strong>
                    </p>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
