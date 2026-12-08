'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa, TekstVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { pokazOtveta } from '@/lib/oge/chisla';
import { variant } from '@/lib/oge/stepeni-i-korni/generatory';
import { GRUPPY, TIPY, tipPoId, type TipId } from '@/lib/oge/stepeni-i-korni/tipy';
import type { Proverka } from '@/lib/otvet/tipy';

/**
 * Тренажёр задания 8: тип задачи («Все типы» — случайный), задача,
 * поле ответа с проверкой по правилам бланка и разбором, «Новая
 * задача» и счёт «Верно: N из M». В счёт задача идёт один раз — по
 * первой проверке; верной считается, если в итоге решена.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новая задача» — случайное зерно.
 */
export function Trenazher() {
  const [zerno, setZerno] = useState(1);
  const [tip, setTip] = useState<TipId | ''>('');
  const [schet, setSchet] = useState({ verno: 0, vsego: 0 });
  const [zachet, setZachet] = useState<'net' | 'wrong' | 'right'>('net');

  const z = useMemo(() => variant(zerno, tip === '' ? null : tip), [zerno, tip]);

  function novaya(t: TipId | '' = tip) {
    setTip(t);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setZachet('net');
  }

  function itog(x: Proverka | null) {
    if (x === null || (x.kind !== 'right' && x.kind !== 'wrong')) return;
    if (x.kind === 'right' && zachet !== 'right') {
      setSchet((s) => ({ verno: s.verno + 1, vsego: s.vsego + (zachet === 'net' ? 1 : 0) }));
      setZachet('right');
    } else if (x.kind === 'wrong' && zachet === 'net') {
      setSchet((s) => ({ ...s, vsego: s.vsego + 1 }));
      setZachet('wrong');
    }
  }

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Тип</span>
          <select
            className="input"
            value={tip}
            onChange={(e) => novaya(e.target.value as TipId | '')}
          >
            <option value="">Все типы</option>
            {GRUPPY.map((g) => (
              <optgroup key={g.id} label={g.nazvanie}>
                {TIPY.filter((t) => t.gruppa === g.id).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nazvanie}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="oge-tren__schet" aria-live="polite">
          Верно: {schet.verno} из {schet.vsego}
        </p>
        <Button variant="secondary" onClick={() => novaya()}>
          Новая задача
        </Button>
      </div>

      <ol className="oge-voprosy">
        <KartochkaVoprosa
          key={`${zerno}-${tip}`}
          nomer={schet.vsego + (zachet === 'net' ? 1 : 0)}
          metka={`Задание 8 · ${tipPoId(z.tip).nazvanie.toLowerCase()}`}
          itog={zachet === 'right' ? 'right' : zachet === 'wrong' ? 'wrong' : 'net'}
        >
          <TekstVoprosa s={z.tekst} />
          <OtvetForma
            id="sk-otvet"
            klyuch={z.klyuch}
            reshenie={z.reshenie}
            otvet={pokazOtveta(z.klyuch.otvet)}
            onItog={itog}
          />
        </KartochkaVoprosa>
      </ol>
    </div>
  );
}
