import { Trenazher19Lazy } from './Trenazher19Lazy';

/**
 * Вкладка «Тренажёр» №19: банк заданий открытых глав на общей оболочке
 * сессии. Банк собирается в браузере (Trenazher19Lazy → bank19); выбор
 * тренировки, проверка и сохранение — Trenazher19Klient.
 */
export function Trenazher19({ vkladka, base }: { vkladka: string; base: string }) {
  return (
    <>
      <h2 className="t-h2 vtab__title">{vkladka}</h2>
      <Trenazher19Lazy base={base} />
    </>
  );
}
