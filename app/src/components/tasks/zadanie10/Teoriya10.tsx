import Link from 'next/link';
import { poGlavamTeorii, telaGlavy } from '@/lib/teoriya/glavy';
import type { ReactNode } from 'react';
import {
  Abzacy,
  RamkaFormula,
  RamkaOpredelenie,
  RamkaPrimer,
  RamkaVazhno,
  RamkaVyvod,
  type ShagPrimera,
} from '@/components/teoriya/Ramki';
import { EdinicyStepeni, KartinkaStepeni, ShagiRazbora } from '@/components/teoriya/EdinicyStepeni';
import { Tex } from '@/components/ui/Tex';
import { TeoriyaShell } from '@/components/tasks/teoriya/TeoriyaShell';
import {
  FIZIKA_10,
  RAZDELY_TEORII_10,
  type BlokTeorii10,
  type RazdelTeorii10,
} from '@/content/teoriya10';
import { GDE_NA_EGE10 } from '@/content/prikladnye10';
import { PROGRESS_10 } from '@/content/zadanie10';
import { BANK } from '@/lib/zadanie10/bank/index';
import {
  chertezhRazryada,
  paramsKondensatora,
  pochemuKondensatora,
  primerKondensatora,
} from '@/lib/zadanie10/teoriya-kondensator';
import { primerStefana } from '@/lib/zadanie10/teoriya-stepeni';
import { YAKOR_10 } from '@/lib/zadanie10/teoriya-yakorya';
import { GROUPS, PROTOTYPES, prototype } from '@/lib/zadanie10/prototypes';
import { Illyustraciya10 } from './Illyustraciya10';
import { Most10 } from './Most10';
import { Myach10 } from './myach/Myach10';
import { Raspad10 } from './raspad/Raspad10';
import '../teoriya/teoriya-steklo.css';

/** Задача банка по id (F001, P11-a02). */
function zadachaBanka(id: string) {
  const z = BANK.find((b) => b.id === id);
  if (z === undefined) {
    throw new Error(`теория №10: нет задачи ${id}`);
  }
  return z;
}

/**
 * Разобранный пример из банка: условие и шаги решателя — тот же
 * разбор, что в тренажёре и на листе учителя. Подпись шага —
 * без «Шаг N.», номер даёт список рамки.
 */
export function PrimerIzBanka({ title, zadacha }: { title: string; zadacha: string }) {
  const z = zadachaBanka(zadacha);
  const s = prototype(z.prototypeId).solve(z.params);
  const shagi: ShagPrimera[] = s.etapy.map((e) => ({
    label: e.title.replace(/^Шаг \d+\.\s*/, ''),
    paras: e.lines,
  }));
  return (
    <RamkaPrimer
      title={title}
      uslovie={`${z.source === 'fipi' ? `**Задача ФИПИ.** ` : '**Не из открытого банка.** '}${z.text}`}
      shagi={shagi}
    >
      {z.prototypeId === 'P01' ? <Most10 params={z.params} rezhim="uchitel" /> : null}
    </RamkaPrimer>
  );
}

function Tablica({
  head,
  rows,
  title,
  podpis,
  id,
}: {
  head: string[];
  rows: string[][];
  title?: string;
  podpis?: string;
  id?: string;
}) {
  return (
    <div {...(id === undefined ? {} : { id })} className="z10-tablica">
      {title ? <p className="z10-tablica__title">{title}</p> : null}
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th scope="col" key={h}>
                <Tex text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.join('|')}>
              {r.map((c, i) => (
                <td key={`${i}-${c}`}>
                  <Tex text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {podpis ? (
        <p className="z10-tablica__podpis">
          <Tex text={podpis} />
        </p>
      ) : null}
    </div>
  );
}

/** Пример про конденсатор: шаги считает сервер из задачи банка. */
function PrimerKondensator({
  title,
  zadacha,
  zametka,
}: {
  title: string;
  zadacha: string;
  zametka?: boolean;
}) {
  const z = zadachaBanka(zadacha);
  const pr = primerKondensatora(paramsKondensatora(z.params), zametka ?? false);
  return (
    <RamkaPrimer
      title={title}
      uslovie={`${z.source === 'fipi' ? '**Задача ФИПИ.** ' : '**Не из открытого банка.** '}${z.text}`}
      shagi={pr.shagi}
      otvet={pr.otvet}
    />
  );
}

/** «Почему так»: «не менее t» → «не более U», таблица и график разряда. */
function PochemuKondensator({ zadacha, id }: { zadacha: string; id?: string }) {
  const p = paramsKondensatora(zadachaBanka(zadacha).params);
  const pq = pochemuKondensatora(p);
  return (
    <RamkaOpredelenie title="Почему так" {...(id === undefined ? {} : { id })}>
      <Abzacy paras={pq.paras} />
      <Tablica head={pq.head} rows={pq.rows} podpis={pq.podpis} />
      <figure className="z10-razryad-wrap">
        <div dangerouslySetInnerHTML={{ __html: chertezhRazryada(p) }} />
      </figure>
    </RamkaOpredelenie>
  );
}

/**
 * Пример из банка в блоке «Степени десяти»: звезда по закону Стефана —
 * Больцмана, степени считаются по шагам (lib/zadanie10/teoriya-stepeni).
 */
function PrimerStepeni({ zadacha }: { zadacha: string }) {
  const z = zadachaBanka(zadacha);
  const pr = primerStefana(z.params);
  return (
    <div className="ed-primer ed-primer--otkryt">
      <span className="ed-primer__metka">Пример из банка</span>
      <div className="ed-primer__telo">
        <ShagiRazbora
          title="Звезда: считаем степени по шагам"
          istochnik={z.source === 'fipi' ? 'Задача ФИПИ' : 'Не из открытого банка'}
          uslovie={z.text}
          shagi={pr.shagi}
          otvet={pr.otvet}
        >
          <KartinkaStepeni slot="kosmos" className="ed-razbor__kartinka" />
        </ShagiRazbora>
      </div>
    </div>
  );
}

/** «Физика в двух словах»: карточка на каждый сюжет, по группам. */
function FizikaKarty() {
  return (
    <div className="z10-fizika">
      {GROUPS.map((g) => (
        <section key={g.id} className="z10-fizika__gruppa">
          <h4 className="z10-fizika__title">
            Группа {g.id}. {g.title}
          </h4>
          <div className="z10-fizika__setka">
            {PROTOTYPES.filter((p) => p.group === g.id).map((p) => {
              const z = BANK.find((b) => b.prototypeId === p.id);
              const dano = z ? prototype(p.id).solve(z.params).dano : [];
              return (
                <article className="z10-fizika__karta" key={p.id} id={`fizika-${p.id}`}>
                  <Illyustraciya10 id={p.id} className="z10-fizika__ill" />
                  <h5>{p.title}</h5>
                  <p className="z10-fizika__formula">
                    <Tex text={`$${p.formula}$`} />
                  </p>
                  <p>
                    <Tex text={FIZIKA_10[p.id] ?? ''} />
                  </p>
                  <ul className="z10-fizika__bukvy">
                    {dano.map((r) => (
                      <li key={`${r.oboz}${r.smysl}`}>
                        <Tex text={`$${r.oboz}$ — ${r.smysl}${r.ed ? `, ${r.ed}` : ''}`} />
                      </li>
                    ))}
                  </ul>
                  {p.fipiNos ? null : <p className="z10-metka">не из открытого банка</p>}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Blok10({
  b,
  yakorya = false,
}: {
  b: BlokTeorii10;
  /** Ставить якоря рамок (#t10-…) — только во вкладке «Теория»: на ней они уникальны. */
  yakorya?: boolean;
}): ReactNode {
  const id = yakorya && b.yakor !== undefined ? { id: YAKOR_10.blok(b.yakor) } : {};
  switch (b.vid) {
    case 'opredelenie':
      return (
        <RamkaOpredelenie
          {...id}
          title={b.title ?? 'Определение'}
          {...(b.formula ? { formula: b.formula } : {})}
        >
          <Abzacy paras={b.paras} />
          {b.spisok ? (
            <ol className="z10-spisok">
              {b.spisok.map((s) => (
                <li key={s}>
                  <Tex text={s} />
                </li>
              ))}
            </ol>
          ) : null}
        </RamkaOpredelenie>
      );
    case 'formula':
      return (
        <RamkaFormula {...id} formula={b.formula} {...(b.podpis ? { podpis: b.podpis } : {})} />
      );
    case 'primer':
      return <PrimerIzBanka title={b.title} zadacha={b.zadacha} />;
    case 'primerRuchnoy':
      return (
        <RamkaPrimer
          title={b.title}
          {...(b.uslovie ? { uslovie: b.uslovie } : {})}
          shagi={b.shagi}
          {...(b.otvet ? { otvet: b.otvet } : {})}
        />
      );
    case 'vazhno':
      return (
        <RamkaVazhno {...id} title={b.title ?? 'Важно!'}>
          <Abzacy paras={b.paras} />
        </RamkaVazhno>
      );
    case 'vyvod':
      return (
        <RamkaVyvod {...id} title={b.title ?? 'Вывод'}>
          <Abzacy paras={b.paras} />
        </RamkaVyvod>
      );
    case 'tablica':
      return (
        <Tablica
          {...id}
          head={b.head}
          rows={b.rows}
          {...(b.title ? { title: b.title } : {})}
          {...(b.podpis ? { podpis: b.podpis } : {})}
        />
      );
    case 'zhivoy':
      return b.chto === 'myach' ? <Myach10 /> : <Raspad10 />;
    case 'most': {
      const z = zadachaBanka(b.zadacha);
      return <Most10 params={z.params} rezhim="uchenik" />;
    }
    case 'fizika':
      return <FizikaKarty />;
    case 'lovushka':
      return (
        <RamkaVazhno {...id} title={b.title}>
          <p className="ramka__p z10-lovushka__oshibka">
            <Tex text={`**Ошибка.** ${b.oshibka}`} />
          </p>
          <p className="ramka__p">
            <Tex text={`**Правильно.** ${b.pravilno}`} />
          </p>
        </RamkaVazhno>
      );
    case 'razvorot':
      /* Кнопка «Пример ▸»: без JavaScript, открытый пример виден сразу. */
      return (
        <details className="z10-razvorot" {...(b.otkryt ? { open: true } : {})}>
          <summary className="z10-razvorot__knopka">{b.knopka}</summary>
          <Blok10 b={b.blok} />
        </details>
      );
    case 'primerKondensator':
      return (
        <PrimerKondensator
          title={b.title}
          zadacha={b.zadacha}
          {...(b.zametka ? { zametka: true } : {})}
        />
      );
    case 'pochemuKondensator':
      return <PochemuKondensator zadacha={b.zadacha} {...id} />;
    case 'edinicy':
      return (
        <EdinicyStepeni
          chasti={b.chasti}
          {...(b.kratko ? { kratko: true } : {})}
          {...(b.izBanka ? { izBanka: <PrimerStepeni zadacha={b.izBanka} /> } : {})}
        />
      );
    default:
      return null;
  }
}

/** «Где на ЕГЭ»: прототипы раздела, ссылка — тренажёр с ними. */
export function GdeNaEge({ prototipy, trenazher }: { prototipy: string[]; trenazher: string }) {
  if (prototipy.length === 0) {
    return null;
  }
  return (
    <section className="z10-gde">
      <h4 className="z10-gde__title">{GDE_NA_EGE10.title}</h4>
      <p className="z10-gde__lead">{GDE_NA_EGE10.lead}</p>
      <ul className="z10-gde__spisok">
        {prototipy.map((id) => (
          <li key={id}>
            <Link className="z10-gde__chip" href={`${trenazher}?tipy=${id}`}>
              {prototype(id).title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Telo({ r, trenazher }: { r: RazdelTeorii10; trenazher: string }) {
  return (
    <div className="z10-teoriya teor-steklo">
      <p className="z10-teoriya__lead">
        <Tex text={r.lead} />
      </p>
      {r.bloki.map((b, i) => (
        <Blok10 b={b} yakorya key={`${r.id}-${i}`} />
      ))}
      <GdeNaEge prototipy={r.prototipy} trenazher={trenazher} />
    </div>
  );
}

/**
 * Вкладка «Теория» задания №10: девять разделов подряд, содержание
 * рядом (оболочка теории №4/№11). Разделы — в content/teoriya10.ts.
 */
export function Teoriya10({
  vkladka,
  base,
  glava,
}: {
  vkladka: string;
  base: string;
  glava?: string;
}) {
  const tela = Object.fromEntries(
    RAZDELY_TEORII_10.map((r) => [
      r.id,
      <Telo r={r} trenazher={`${base}/trenazher/`} key={r.id} />,
    ]),
  );
  const poG = poGlavamTeorii(`${base}/teoriya/`, RAZDELY_TEORII_10, glava);
  return (
    <TeoriyaShell
      taskNo={10}
      vkladka={vkladka}
      razdely={RAZDELY_TEORII_10.map((r) => ({ id: r.id, title: r.title }))}
      tela={telaGlavy(tela, poG.tekushchaya)}
      poGlavam={poG}
      dekor={{
        kartinka: <Most10 params={{ a: 0.0043, b: -0.74, c: 35, x: 70 }} rezhim="uchenik" />,
        note: 'Формула дана — найди букву и подставь числа',
      }}
      trackKey={PROGRESS_10.teoriyaKey}
    />
  );
}
