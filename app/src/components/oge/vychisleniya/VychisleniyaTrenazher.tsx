'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { zadachaTrenazhera } from '@/lib/oge/vychisleniya/generatory';
import { GRUPPY, TIPY, tipPoKodu, type KodTipa } from '@/lib/oge/vychisleniya/tipy';
import type { Proverka } from '@/lib/otvet/tipy';
import { UslovieVychisleniya } from './Uslovie';

/**
 * Тренажёр задания 6: задача выбранного типа (по умолчанию — любого из
 * двадцати), поле ответа по правилам бланка (OtvetForma → proverit),
 * разбор по действиям и счёт «Верно: N из M» — по задачам, которые
 * проверялись; у каждой задачи в счёт идёт последний итог проверки.
 *
 * Первый показ — зерно 1 (одинаково на сервере и в браузере: страница
 * не мигает при загрузке), «Новая задача» — случайное зерно.
 */
export function VychisleniyaTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [tip, setTip] = useState<KodTipa | ''>('');
  /** Номер задачи по порядку — ключ карточки и счёта. */
  const [nomer, setNomer] = useState(1);
  const [itogi, setItogi] = useState<Record<number, boolean>>({});

  const z = useMemo(() => zadachaTrenazhera(zerno, tip === '' ? undefined : tip), [zerno, tip]);

  function novaya(t: KodTipa | '' = tip) {
    setTip(t);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setNomer((n) => n + 1);
  }

  function itog(x: Proverka | null) {
    if (x === null || (x.kind !== 'right' && x.kind !== 'wrong')) return;
    setItogi((a) => ({ ...a, [nomer]: x.kind === 'right' }));
  }

  const vsego = Object.keys(itogi).length;
  const verno = Object.values(itogi).filter(Boolean).length;
  const sejchas = itogi[nomer];

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Тип задачи</span>
          <select
            className="input"
            value={tip}
            onChange={(e) => novaya(e.target.value as KodTipa | '')}
          >
            <option value="">Все типы</option>
            {GRUPPY.map((g) => (
              <optgroup key={g.kod} label={g.nazvanie}>
                {TIPY.filter((t) => t.gruppa === g.kod).map((t) => (
                  <option key={t.kod} value={t.kod}>
                    {t.nazvanie}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="oge-tren__schet" aria-live="polite">
          Верно: {verno} из {vsego}
        </p>
        <Button variant="secondary" onClick={() => novaya()}>
          Новая задача
        </Button>
      </div>

      <ol className="oge-voprosy vych-tren">
        <KartochkaVoprosa
          key={nomer}
          nomer={nomer}
          metka={tipPoKodu(z.tip).nazvanie}
          itog={sejchas === undefined ? 'net' : sejchas ? 'right' : 'wrong'}
        >
          <UslovieVychisleniya z={z} />
          <OtvetForma
            id="vych-otvet"
            klyuch={z.klyuch}
            reshenie={z.reshenie}
            otvet={z.otvet}
            onItog={itog}
          />
        </KartochkaVoprosa>
      </ol>
    </div>
  );
}
