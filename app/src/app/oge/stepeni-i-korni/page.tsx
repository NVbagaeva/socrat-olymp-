import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { Tekst } from '@/components/oge/Razbor';
import { TipyZadach } from '@/components/oge/stepeni-i-korni/TipyZadach';
import { Trenazher } from '@/components/oge/stepeni-i-korni/Trenazher';
import '@/components/oge/stepeni-i-korni/stepeni-i-korni.css';
import { OGE_GLAVNAYA } from '@/content/oge/seo';
import { OGE_STEPENI_I_KORNI as T } from '@/content/oge/stepeni-i-korni/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { TIPY } from '@/lib/oge/stepeni-i-korni/tipy';
import { ogStranicy } from '@/lib/og';

const ZADANIE = OGE_ZADANIYA.find((z) => z.kod === 'stepeni-i-korni')!;
const URL = ogeZadanieHref(ZADANIE);

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Короткие факты о задании — под заголовком. */
const FAKTY = [
  { chto: 'Часть 1', zachem: `задание ${ZADANIE.nomer}` },
  { chto: '1 балл', zachem: 'краткий ответ' },
  { chto: '2–3 минуты', zachem: 'на экзамене' },
  { chto: 'Число', zachem: 'целое или десятичная дробь' },
];

/** «Что запомнить»: правила, на которых держатся все типы задания. */
const PAMYATKA: readonly { z: string; formuly: readonly string[] }[] = [
  {
    z: 'Корни',
    formuly: [
      '\\sqrt{a}\\cdot\\sqrt{b} = \\sqrt{ab}',
      '\\frac{\\sqrt{a}}{\\sqrt{b}} = \\sqrt{\\frac{a}{b}}',
      '\\left(\\sqrt{a}\\right)^2 = a',
      '\\sqrt{x^2} = |x|',
      '\\sqrt{a^{2k}} = a^k',
    ],
  },
  {
    z: 'Степени',
    formuly: [
      'a^m\\cdot a^n = a^{m+n}',
      'a^m : a^n = a^{m-n}',
      '\\left(a^m\\right)^n = a^{mn}',
      '(ab)^n = a^nb^n',
      'a^{-n} = \\frac{1}{a^n}',
    ],
  },
  {
    z: 'Формулы умножения',
    formuly: ['(x - y)(x + y) = x^2 - y^2', '(x \\pm y)^2 = x^2 \\pm 2xy + y^2'],
  },
];

const OSHIBKI = [
  'Подставлять числа до упрощения: считать $5^{10}$ или $\\sqrt{65}$ вместо того, чтобы сократить.',
  'Терять модуль: $\\sqrt{(2\\sqrt{3} - 7)^2} = 7 - 2\\sqrt{3}$, корень не бывает отрицательным.',
  'Ошибаться в знаке показателя: $a^{-14} : a^{-16} = a^{-14-(-16)} = a^{2}$.',
  'Возводить в квадрат только корень: $(7\\sqrt{11})^2 = 49\\cdot11$, а не $7\\cdot11$.',
  'Терять удвоенное произведение: $(\\sqrt{14} - 3)^2 = 23 - 6\\sqrt{14}$, а не $14 + 9$.',
  'Писать в бланк обыкновенную дробь: $\\frac{1}{4}$ записывают как $0{,}25$.',
];

/**
 * Задание 8 ОГЭ «Квадратные корни и степени»: все типы задачника с
 * разобранными примерами, тренажёр на случайных задачах всех типов
 * и памятка с правилами и частыми ошибками.
 */
export default function StepeniIKorniPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
      ]}
      spisok={TIPY.map((t, i) => ({ name: `${i + 1}. ${t.nazvanie}` }))}
    >
      <ul className="sk-shapka" aria-label="Коротко о задании">
        {FAKTY.map((f) => (
          <li key={f.chto} className="sk-shapka__fakt stk-glass">
            <b>{f.chto}</b>
            <span>{f.zachem}</span>
          </li>
        ))}
      </ul>

      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#tipy">
          Типы задач · {TIPY.length}
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр
        </a>
        <a className="btn btn--secondary btn--sm" href="#pamyatka">
          Что запомнить
        </a>
      </nav>

      <section id="tipy" className="oge-razdel" aria-labelledby="sk-tipy-z">
        <h2 id="sk-tipy-z" className="oge-razdel__z">
          Типы задач
        </h2>
        <p className="oge-razdel__lid">
          Все виды выражений задания 8 из задачника, по группам. Откройте тип — там правило, ловушка
          и пример из задачника с разбором по шагам.
        </p>
        <TipyZadach />
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="sk-tren-z">
        <h2 id="sk-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Задачи тех же типов, числа каждый раз новые. Ответ проверяется по правилам бланка: целое
          число или десятичная дробь через запятую.
        </p>
        <Trenazher />
      </section>

      <section id="pamyatka" className="oge-razdel" aria-labelledby="sk-pam-z">
        <h2 id="sk-pam-z" className="oge-razdel__z">
          Что запомнить
        </h2>
        <div className="sk-pamyatka">
          {PAMYATKA.map((b) => (
            <div key={b.z} className="sk-pamyatka__blok stk-glass">
              <h3 className="sk-pamyatka__z">{b.z}</h3>
              <ul className="sk-pamyatka__formuly">
                {b.formuly.map((f) => (
                  <li key={f}>
                    <Tekst s={`$\\displaystyle ${f}$`} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <h3 className="sk-oshibki__z">Частые ошибки</h3>
        <ul className="sk-oshibki">
          {OSHIBKI.map((o) => (
            <li key={o}>
              <Tekst s={o} />
            </li>
          ))}
        </ul>
      </section>

    </OgeStranica>
  );
}
