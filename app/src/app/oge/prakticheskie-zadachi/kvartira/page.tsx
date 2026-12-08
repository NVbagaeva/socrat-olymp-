import type { Metadata } from 'next';
import { OgeStranica } from '@/components/oge/OgeStranica';
import { KvartiraTrenazher } from '@/components/oge/kvartira/KvartiraTrenazher';
import { KartochkaVoprosa, Reshenie } from '@/components/oge/Razbor';
import { UslovieKvartiry, VoprosKvartiry } from '@/components/oge/kvartira/Uslovie';
import { PLAN_FIPI, PLANY } from '@/content/oge/kvartira/plany';
import { NOMERA_FIPI, RAZBOR } from '@/content/oge/kvartira/razbor';
import { OGE_GLAVNAYA, OGE_KVARTIRA as T, OGE_PRAKTIKA } from '@/content/oge/seo';
import { OGE_HREF, OGE_ZADANIYA, ogeZadanieHref } from '@/content/oge/zadaniya';
import { pokazOtveta } from '@/lib/oge/chisla';
import { ogStranicy } from '@/lib/og';
import { ogeHref } from '@/lib/paths';

const BLOK = OGE_ZADANIYA[0]!;
const URL = ogeHref(BLOK.kod, 'kvartira');

export const metadata: Metadata = {
  title: T.title,
  description: T.description,
  openGraph: ogStranicy(T.title, T.description),
  alternates: { canonical: URL },
};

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
      <nav className="oge-oglavlenie" aria-label="На странице">
        <a className="btn btn--secondary btn--sm" href="#razbor">
          Разбор задачи ФИПИ
        </a>
        <a className="btn btn--secondary btn--sm" href="#trenazher">
          Тренажёр · {PLANY.length} планировок
        </a>
      </nav>

      <section id="razbor" className="oge-razdel" aria-labelledby="kv-razbor-z">
        <h2 id="kv-razbor-z" className="oge-razdel__z">
          Разбор задачи ФИПИ
        </h2>
        <p className="oge-razdel__lid">
          План из открытого банка ФИПИ и десять вопросов к нему — все виды, что встречаются в
          заданиях 1–5.
        </p>
        <UslovieKvartiry plan={PLAN_FIPI} nomera={NOMERA_FIPI} />
        <ol className="oge-voprosy">
          {RAZBOR.map((p, i) => (
            <KartochkaVoprosa key={i} nomer={i + 1} metka={`Задание ${p.zadanie}`}>
              <VoprosKvartiry v={p.vopros} />
              <Reshenie
                shagi={p.vopros.reshenie}
                otvet={pokazOtveta(p.vopros.klyuch.otvet, p.vopros.klyuch.tip === 'cifry')}
              />
            </KartochkaVoprosa>
          ))}
        </ol>
      </section>

      <section id="trenazher" className="oge-razdel" aria-labelledby="kv-tren-z">
        <h2 id="kv-tren-z" className="oge-razdel__z">
          Тренажёр
        </h2>
        <p className="oge-razdel__lid">
          Пять вопросов — как задания 1–5 на экзамене. Планировка, номера помещений и числа каждый
          раз новые.
        </p>
        <KvartiraTrenazher />
      </section>

      <p className="oge-istochnik">
        Задача ФИПИ и разборы — по «Задачнику ОГЭ 2026» Е. А. Ширяевой. Остальные планировки
        нарисованы для сайта.
      </p>
    </OgeStranica>
  );
}
