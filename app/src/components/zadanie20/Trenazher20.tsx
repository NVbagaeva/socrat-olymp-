import { METODY_20 } from '@/content/teoriya20';
import { TRENAZHER_20 } from '@/content/zadanie20';
import { Trenazher20Lazy } from './Trenazher20Lazy';

/**
 * Вкладка «Тренажёр»: задачи глав собираются в браузере (Trenazher20Lazy),
 * выбор методов и уровня — Trenazher20Klient.
 */
export function Trenazher20() {
  return (
    <section className="z20-tr" aria-labelledby="z20-tr-title">
      <header className="kz-razdel__head">
        <h2 className="stk-h3" id="z20-tr-title">
          {TRENAZHER_20.title}
        </h2>
        <p className="stk-lead">{TRENAZHER_20.lead}</p>
      </header>
      <Trenazher20Lazy metody={METODY_20.map((m, i) => ({ n: i + 1, title: m }))} />
    </section>
  );
}
