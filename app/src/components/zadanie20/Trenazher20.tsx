import { METODY_20, zadachiTrenazhera20 } from '@/content/teoriya20';
import { TRENAZHER_20 } from '@/content/zadanie20';
import { Trenazher20Klient } from './Trenazher20Klient';
import { zadachaView20 } from './vid20';

/**
 * Вкладка «Тренажёр»: все задачи глав, набранные на сервере, и выбор
 * методов и уровня в браузере.
 */
export function Trenazher20() {
  const zadachi = zadachiTrenazhera20().map(zadachaView20);
  return (
    <section className="z20-tr" aria-labelledby="z20-tr-title">
      <header className="kz-razdel__head">
        <h2 className="stk-h3" id="z20-tr-title">
          {TRENAZHER_20.title}
        </h2>
        <p className="stk-lead">{TRENAZHER_20.lead}</p>
      </header>
      <Trenazher20Klient
        zadachi={zadachi}
        metody={METODY_20.map((m, i) => ({ n: i + 1, title: m }))}
      />
    </section>
  );
}
