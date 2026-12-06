import { Details } from '@/components/ui';
import { Tex } from '@/components/ui/Tex';
import { TeoriyaShell } from '@/components/tasks/teoriya/TeoriyaShell';
import {
  DELIMOST,
  GLAVY_13,
  ROL_YARLYK,
  TEORIYA_13,
  type Blok,
  type Primer,
  type TablitsaRuchnaya,
} from '@/content/teoriya13';
import { katex } from '@/lib/graph/katex';
import { generate } from '@/lib/zadanie13/generate';
import { kletkiUsloviya, otvetText } from '@/lib/zadanie13/html';
import { reshenieHtml } from '@/lib/zadanie13/reshenieHtml';
import { TABLE_HEAD } from '@/lib/zadanie13/tablica';
import { YAKOR_13 } from '@/lib/zadanie13/teoriya-yakorya';
import { zadachaVarianta17 } from '@/lib/zadanie13/zadachaVarianta';
import Link from 'next/link';
import { ZhivoyKredit16 } from '@/components/zhivye/kredit16/Kredit16';
import { DveShemy, LesenkaAnn, LesenkaDif } from './Risunki13';
import { ZadachaVarianta13Telo } from './ZadachaVarianta13';
import '../teoriya/teoriya-steklo.css';

/** Формула крупно (display), набранная на сервере. */
function Krupno({ tex, className }: { tex: string; className?: string }) {
  const html = katex.renderToString(tex, { throwOnError: true, displayMode: true });
  return <div className={className ?? 'z13-formula'} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Формула в ячейке таблицы: строчная, без переноса. */
function Yacheyka({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, { throwOnError: true });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

function PrimerBlok({ primer }: { primer: Primer }) {
  return (
    <Details title="Пример" className="z13-primer">
      <p className="z13-primer__uslovie">
        <Tex text={primer.uslovie} />
      </p>
      <ol className="z13-shagi">
        {primer.shagi.map((s) => (
          <li key={s.title}>
            <b className="z13-shagi__title">
              <Tex text={`${s.title}.`} />
            </b>{' '}
            <Tex text={s.text} />
            {s.tex ? <Krupno tex={s.tex} /> : null}
          </li>
        ))}
      </ol>
      {primer.otvet ? (
        <p className="z13-otvet">
          Ответ: <Tex text={primer.otvet} />
        </p>
      ) : null}
    </Details>
  );
}

/** Примерная ширина формулы в знаках: у дроби — по длинному этажу. */
function shirinaTex(tex: string): number {
  let s = tex;
  const drob = /\\d?frac\{([^{}]*)\}\{([^{}]*)\}/;
  while (drob.test(s)) {
    s = s.replace(drob, (_, a: string, b: string) => (a.length >= b.length ? a : b));
  }
  return s.replace(/\\[a-zA-Z]+/g, '·').replace(/[{}\s^_]/g, '').length;
}

/**
 * Таблица шире телефона: сумма самых длинных формул по столбцам.
 * Такая на узком экране раскладывается карточками по строкам.
 */
const SHIROKAYA_ZNAKOV = 26;
function shirokaya(labels: string[], rows: string[][]): boolean {
  const stolbcov = Math.max(0, ...rows.map((r) => r.length));
  let summa = Math.max(0, ...labels.map(shirinaTex));
  for (let j = 0; j < stolbcov; j++) {
    summa += Math.max(0, ...rows.map((r) => shirinaTex(r[j] ?? '')));
  }
  return summa > SHIROKAYA_ZNAKOV;
}

function Tablitsa({
  head,
  labels,
  rows,
  itog,
  podpis,
}: {
  head: string[];
  labels: string[];
  rows: string[][];
  itog?: string[];
  podpis?: string;
}) {
  return (
    <figure
      className={shirokaya(labels, rows) ? 'z13-tablitsa z13-tablitsa--shirokaya' : 'z13-tablitsa'}
    >
      <div className="z13-tablitsa__scroll">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th scope="row" data-period={head[0]}>
                  <Yacheyka tex={labels[i] ?? ''} />
                </th>
                {row.map((c, j) => (
                  <td key={j} data-label={head[j + 1]}>
                    <Yacheyka tex={c} />
                  </td>
                ))}
              </tr>
            ))}
            {itog ? (
              <tr className="z13-tablitsa__itog">
                <th scope="row">Итого</th>
                {itog.map((c, j) => (
                  <td key={j} data-label={head[j + 1]}>
                    {c ? <Yacheyka tex={c} /> : null}
                  </td>
                ))}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {podpis ? (
        <figcaption>
          <Tex text={podpis} />
        </figcaption>
      ) : null}
    </figure>
  );
}

function TablitsaRuchnayaBlok({ t }: { t: TablitsaRuchnaya }) {
  const h = TABLE_HEAD[t.scheme];
  return (
    <Tablitsa
      head={[h.period[t.period], ...h.cols]}
      labels={t.labels}
      rows={t.rows}
      {...(t.itog ? { itog: t.itog } : {})}
      {...(t.podpis ? { podpis: t.podpis } : {})}
    />
  );
}

/** Разобранная задача из движка: условие, таблица, решение по шагам. */
export function Razbor({
  title,
  prototypeId,
  seed,
}: {
  title: string;
  prototypeId: string;
  seed: string;
}) {
  const t = generate(prototypeId, seed);
  return (
    <section className="z13-razbor">
      <h4 className="z13-razbor__title">
        <Tex text={title} />
      </h4>
      <div className="z13-razbor__uslovie">
        {t.condition.split('\n').map((line) => (
          <p key={line}>
            <Tex text={line} />
          </p>
        ))}
        {t.conditionTable ? <Tablitsa {...kletkiUsloviya(t.conditionTable)} /> : null}
        {t.source === 'own' ? <p className="z13-razbor__metka">не из открытого банка</p> : null}
      </div>
      <Details title="Решение по шагам" className="z13-primer">
        {/* Решение — общей разметкой, той же, что в опорных задачах и на листе учителя. */}
        <div
          className="z13-reshenie"
          dangerouslySetInnerHTML={{ __html: reshenieHtml(t.solution, t.tableModel) }}
        />
        <p className="z13-otvet">Ответ: {otvetText(t.answer, t.units)}</p>
      </Details>
    </section>
  );
}

/**
 * Задача прежнего №17 из варианта: условие, решение по этапам и ответ —
 * из данных вариантов, набираются на сборке.
 */
async function Varianta({ title, k, v }: { title: string; k: number; v: number | null }) {
  const z = await zadachaVarianta17({ k, v });
  return (
    <section className="z13-razbor z13-razbor--varianta">
      <h4 className="z13-razbor__title">
        <Tex text={title} />
      </h4>
      <ZadachaVarianta13Telo z={z} />
    </section>
  );
}

function Risunok({ risunok }: { risunok: 'dve-shemy' | 'lesenka-dif' | 'lesenka-ann' }) {
  if (risunok === 'dve-shemy') return <DveShemy />;
  if (risunok === 'lesenka-dif') return <LesenkaDif />;
  return <LesenkaAnn />;
}

function BlokView({ b }: { b: Blok }) {
  /* Якорь «Повторить теорию» из карточек по теории (#t13-…). */
  const id = b.yakor === undefined ? {} : { id: YAKOR_13.blok(b.yakor) };
  switch (b.vid) {
    case 'kartochka':
      return (
        <section {...id} className={`z13-card z13-card--${b.rol}`}>
          <header className="z13-card__head">
            <span className="z13-card__yarlyk">{ROL_YARLYK[b.rol]}</span>
            <h4 className="z13-card__title">
              <Tex text={b.title} zagolovok />
            </h4>
          </header>
          <div className="z13-card__body">
            <p>
              <Tex text={b.text} />
            </p>
            {b.tex ? <Krupno tex={b.tex} /> : null}
            {b.spisok ? (
              <ul className="z13-card__spisok">
                {b.spisok.map((s) => (
                  <li key={s}>
                    <Tex text={s} />
                  </li>
                ))}
              </ul>
            ) : null}
            {b.pochemu ? (
              <p className="z13-card__pochemu">
                <b>Почему это работает.</b> <Tex text={b.pochemu} />
              </p>
            ) : null}
            {b.primer ? <PrimerBlok primer={b.primer} /> : null}
          </div>
        </section>
      );
    case 'tablitsa':
      return (
        <section {...id} className="z13-blok">
          <h4 className="z13-blok__title">
            <Tex text={b.title} />
          </h4>
          <TablitsaRuchnayaBlok t={b.tablitsa} />
        </section>
      );
    case 'proporciya':
      return (
        <section {...id} className="z13-blok z13-proporciya">
          <h4 className="z13-blok__title">{b.title}</h4>
          <div className="z13-proporciya__zapis">
            {b.stroki.map(([l, r]) => (
              <div key={l} className="z13-proporciya__stroka">
                <Yacheyka tex={l} />
                <span aria-hidden="true">—</span>
                <Yacheyka tex={r} />
              </div>
            ))}
          </div>
          <Krupno tex={b.vyvod} />
        </section>
      );
    case 'risunok':
      return (
        <figure {...id} className="z13-blok z13-risunok">
          <h4 className="z13-blok__title">{b.title}</h4>
          <Risunok risunok={b.risunok} />
          <figcaption>
            <Tex text={b.podpis} />
          </figcaption>
        </figure>
      );
    case 'razbor':
      return <Razbor title={b.title} prototypeId={b.prototypeId} seed={b.seed} />;
    case 'priznaki':
      return (
        <section {...id} className="z13-blok">
          <h4 className="z13-blok__title">{b.title}</h4>
          <ul className="z13-priznaki">
            {b.stroki.map((s) => (
              <li key={s.tip}>
                <p className="z13-priznaki__vizhu">
                  <Tex text={s.vizhu} />
                </p>
                <p className="z13-priznaki__tip">
                  <b>{s.tip}</b> — <Tex text={s.pochemu} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      );
    case 'opredeli':
      return (
        <section {...id} className="z13-blok">
          <h4 className="z13-blok__title">{b.title}</h4>
          <ol className="z13-opredeli">
            {b.zadachi.map((z) => (
              <li key={z.text}>
                <p>
                  <Tex text={z.text} />
                </p>
                <Details title="Показать схему и признак" className="z13-primer">
                  <p>
                    <b>{z.tip}.</b> <Tex text={z.priznak} />
                  </p>
                </Details>
              </li>
            ))}
          </ol>
        </section>
      );
    case 'varianta':
      return <Varianta title={b.title} k={b.k} v={b.v} />;
    case 'ssylka':
      return (
        <section {...id} className="z13-card z13-card--slovami z13-ssylka">
          <header className="z13-card__head">
            <h4 className="z13-card__title">
              <Tex text={b.title} zagolovok />
            </h4>
          </header>
          <div className="z13-card__body">
            <p>
              <Tex text={b.text} />
            </p>
            <ul className="z13-ssylka__spisok">
              {b.ssylki.map((s) => (
                <li key={s.href}>
                  <Link href={s.href}>{s.label} →</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      );
    case 'delimost':
      return (
        <div {...id}>
          <Details title="Признаки делимости" className="z13-primer z13-delimost">
            <ul>
              {DELIMOST.map((d) => (
                <li key={d.na}>
                  <b>На {d.na}:</b> {d.pravilo}
                </li>
              ))}
            </ul>
          </Details>
        </div>
      );
  }
}

/**
 * Вкладка «Теория» задания №13: главы подряд, липкое содержание рядом
 * (общая оболочка TeoriyaShell, та же, что у №2, №4 и №11).
 * Страница серверная: формулы и разборы движка собираются на сборке.
 */
export function Teoriya13({ vkladka }: { vkladka: string }) {
  const tela = Object.fromEntries(
    GLAVY_13.map((g) => [
      g.id,
      <div className="z13-glava" key={g.id}>
        <p className="z13-glava__lead">
          <Tex text={g.lead} />
        </p>
        {g.podrazdely.map((p) => (
          <section className="z13-podrazdel" id={p.id} key={p.id}>
            <h3 className="z13-podrazdel__title">{p.title}</h3>
            {p.bloki.map((b, i) => (
              <BlokView b={b} key={i} />
            ))}
            {/* Живая сцена «Как гасится кредит» — к рисунку двух схем. */}
            {p.id === 'dve-shemy-risunok' ? <ZhivoyKredit16 /> : null}
          </section>
        ))}
      </div>,
    ]),
  );
  return (
    <div className="z13-teoriya teor-steklo">
      <TeoriyaShell
        taskNo={13}
        vkladka={vkladka}
        razdely={GLAVY_13.map((g) => ({
          id: g.id,
          title: g.title.replace(/\$/g, ''),
          podpunkty: g.podrazdely.map((p) => ({ id: p.id, title: p.title })),
        }))}
        tela={tela}
        dekor={{ kartinka: <LesenkaDif />, note: TEORIYA_13.dekor }}
        trackKey={TEORIYA_13.trackKey}
      />
    </div>
  );
}
