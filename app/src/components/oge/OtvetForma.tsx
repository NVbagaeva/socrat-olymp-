'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { inputModeOf, proverit, type Klyuch, type Proverka } from '@/lib/otvet/tipy';
import { Reshenie } from './Razbor';

/**
 * Поле ответа тренажёра ОГЭ: ввод, «Проверить» по правилам бланка
 * (lib/otvet/tipy.ts → proverit), «Разбор» и строка итога. Своё
 * состояние — у каждой формы; тренажёр узнаёт итог через onItog
 * (счёт «Верно: N из 5»). Новый вариант — новый key у карточки, и
 * форма начинается с чистого листа.
 */
export function OtvetForma({
  id,
  klyuch,
  reshenie,
  otvet,
  onItog,
}: {
  /** id поля: уникален на странице. */
  id: string;
  klyuch: Klyuch;
  reshenie: readonly string[];
  /** Ответ для показа в разборе: «20 190», «23,04». */
  otvet: string;
  onItog?: (itog: Proverka | null) => void;
}) {
  const [vvod, setVvod] = useState('');
  const [itog, setItog] = useState<Proverka | null>(null);
  const [razbor, setRazbor] = useState(false);

  function zadat(x: Proverka | null) {
    setItog(x);
    onItog?.(x);
  }

  return (
    <>
      <form
        className="oge-otvet"
        data-itog={itog?.kind ?? 'net'}
        onSubmit={(e) => {
          e.preventDefault();
          zadat(proverit(vvod, klyuch));
        }}
      >
        <label htmlFor={id}>Ответ:</label>
        <input
          id={id}
          className="input oge-otvet__pole"
          inputMode={inputModeOf(klyuch.tip)}
          autoComplete="off"
          value={vvod}
          onChange={(e) => {
            setVvod(e.target.value);
            if (itog !== null) zadat(null);
          }}
        />
        <Button type="submit" size="sm">
          Проверить
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={razbor}
          onClick={() => setRazbor(!razbor)}
        >
          {razbor ? 'Скрыть разбор' : 'Разбор'}
        </Button>
      </form>
      <p className="oge-otvet__itog" data-itog={itog?.kind ?? 'net'} aria-live="polite">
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
      {razbor ? <Reshenie shagi={reshenie} otvet={otvet} /> : null}
    </>
  );
}
