import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KvartiraTrenazher } from '@/components/oge/kvartira/KvartiraTrenazher';
import { Reshenie, TekstVoprosa, UslovieKvartiry } from '@/components/oge/kvartira/Uslovie';
import { PLAN_FIPI, PLANY } from '@/content/oge/kvartira/plany';
import { NOMERA_FIPI, RAZBOR } from '@/content/oge/kvartira/razbor';
import { OGE_GLAVNAYA, OGE_KVARTIRA as T, OGE_PRAKTIKA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { chislo } from '@/lib/oge/kvartira/chisla';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';
import '@/components/oge/kvartira/kvartira.css';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'kvartira');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

/** Ответ для показа: «20 190», «23,04». */
function pokaz(otvet: string): string {
  const n = Number(otvet.replace(',', '.'));
  return Number.isFinite(n) && /^\d{5,}$/.test(otvet) ? chislo(n) : otvet;
}

/**
 * Задания 1–5, сюжет «Квартира»: разбор задачи ФИПИ (план банка, вопросы
 * и ответы задачника) и тренажёр на шести планировках.
 */
export default function KvartiraPage() {
  return (
    <OgeStranica
      d={T}
      url={URL}
      crumbs={[
        { label: 'Главная', href: '/' },
        { label: OGE_GLAVNAYA.crumb, href: OGE_HREF },
        { label: OGE_PRAKTIKA.crumb, href: ogeZadanieHref(BLOK) },
      ]}
      spisok={RAZBOR.map((p, i) => ({ name: `${i + 1}. ${p.vopros.tekst}` }))}
    >
      <nav className="kv-oglavlenie" aria-label="На странице">
        <a href="#razbor">Разбор задачи ФИПИ</a>
        <a href="#trenazher">Тренажёр · {PLANY.length} планировок</a>
      </nav>

      <section id="razbor" className="kv-razdel" aria-labelledby="kv-razbor-z">
        <h2 id="kv-razbor-z" className="kv-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="kv-razdel__lid">
          План из открытого банка ФИПИ и десять вопросов к нему — все виды, что встречаются в
          заданиях 1–5.
        </p>
        <UslovieKvartiry plan={PLAN_FIPI} nomera={NOMERA_FIPI} />
        <ol className="kv-voprosy kv-voprosy--razbor">
          {RAZBOR.map((p, i) => (
            <li key={i} className="kv-vopros">
              <span className="kv-vopros__nomer" aria-hidden="true">
                {i + 1}
              </span>
              <div className="kv-vopros__telo">
                <p className="kv-vopros__zadanie">Задание {p.zadanie}</p>
                <TekstVoprosa v={p.vopros} />
                <div className="kv-vopros__razbor">
                  <Reshenie shagi={p.vopros.reshenie} />
                  <p className="kv-vopros__otvet">
                    Ответ: <strong>{pokaz(p.vopros.klyuch.otvet)}</strong>
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="kv-razdel" aria-labelledby="kv-tren-z">
        <h2 id="kv-tren-z" className="kv-razdel__z">
          Тренажёр
        </h2>
        <p className="kv-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Планировка, номера помещений и числа каждый
          раз новые.
        </p>
        <KvartiraTrenazher />
      </section>

      <p className="kv-istochnik">
        Задача ФИПИ и разборы — по «Задачнику ОГЭ 2026» Е. А. Ширяевой. Остальные планировки
        нарисованы для сайта.
      </p>
    </OgeStranica>
  );
}
