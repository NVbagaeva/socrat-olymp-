'use client';

import { useMemo, useState } from 'react';
import { KartochkaVoprosa } from '@/components/oge/Razbor';
import { OtvetForma } from '@/components/oge/OtvetForma';
import { Button } from '@/components/ui';
import { GRUPPY, KATALOG, opisanie } from '@/lib/oge/chislovaya-pryamaya/katalog';
import type { KodTipa } from '@/lib/oge/chislovaya-pryamaya/tipy';
import { zadachaTrenazhera } from '@/lib/oge/chislovaya-pryamaya/zadachi';
import { pokazOtveta } from '@/lib/oge/chisla';
import type { Proverka } from '@/lib/otvet/tipy';
import { UslovieZadachi } from './Uslovie';

/**
 * Тренажёр задания 7: выбор типа («Все типы» — случайный тип каждой
 * задачи), задача, поле ответа с проверкой по правилам бланка
 * (OtvetForma → proverit), «Новая задача» и счёт «Верно: N из M» —
 * M задач, ответ на которые проверялся, N из них решены верно.
 *
 * Первый показ — зерно 1: одинаково на сервере и в браузере, страница
 * не мигает при загрузке. «Новая задача» — случайное зерно.
 */
export function PryamayaTrenazher() {
  const [zerno, setZerno] = useState(1);
  const [kod, setKod] = useState<KodTipa | ''>('');
  const [nomer, setNomer] = useState(1);
  const [itog, setItog] = useState<Proverka | null>(null);
  /* Итоги решённых задач: ключ — номер задачи в серии. */
  const [itogi, setItogi] = useState<Record<number, boolean>>({});

  const z = useMemo(() => zadachaTrenazhera(zerno, kod === '' ? undefined : kod), [zerno, kod]);

  function novaya(k: KodTipa | '' = kod) {
    setKod(k);
    setZerno(1 + Math.floor(Math.random() * 1e9));
    setNomer((n) => n + 1);
    setItog(null);
  }

  function zapomnit(x: Proverka | null) {
    setItog(x);
    if (x?.kind === 'right' || x?.kind === 'wrong') {
      const verno = x.kind === 'right';
      /* Верный ответ после ошибки засчитывается: задача решена. */
      setItogi((a) => ({ ...a, [nomer]: verno || a[nomer] === true }));
    }
  }

  const resheno = Object.keys(itogi).length;
  const verno = Object.values(itogi).filter(Boolean).length;

  return (
    <div className="oge-tren">
      <div className="oge-tren__panel">
        <label className="oge-tren__vybor">
          <span>Тип задачи</span>
          <select
            className="input"
            value={kod}
            onChange={(e) => novaya(e.target.value as KodTipa | '')}
          >
            <option value="">Все типы</option>
            {GRUPPY.map((g) => (
              <optgroup key={g.kod} label={g.nazvanie}>
                {KATALOG.filter((t) => t.gruppa === g.kod).map((t) => (
                  <option key={t.kod} value={t.kod}>
                    {t.nazvanie}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="oge-tren__schet" aria-live="polite">
          Верно: {verno} из {resheno}
        </p>
        <Button variant="secondary" onClick={() => novaya()}>
          Новая задача
        </Button>
      </div>

      <ol className="oge-voprosy">
        <KartochkaVoprosa
          key={`${zerno}-${kod}`}
          nomer={nomer}
          metka={opisanie(z.tip).nazvanie}
          itog={itog?.kind === 'right' ? 'right' : itog?.kind === 'wrong' ? 'wrong' : 'net'}
        >
          <UslovieZadachi z={z} />
          <OtvetForma
            id="chp-otvet"
            klyuch={z.klyuch}
            reshenie={z.reshenie}
            otvet={pokazOtveta(z.klyuch.otvet, z.klyuch.tip === 'cifry')}
            onItog={zapomnit}
          />
        </KartochkaVoprosa>
      </ol>
    </div>
  );
}
