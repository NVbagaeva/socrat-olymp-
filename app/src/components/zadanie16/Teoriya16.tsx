import { Badge, EmptyState } from '@/components/ui';
import { Tex } from '@/components/ui/Tex';
import { TeoriyaShell } from '@/components/tasks/teoriya/TeoriyaShell';
import { PROGRESS_16 } from '@/content/zadanie16';
import {
  BLOKI_16,
  GLAVY_16,
  PRIMER_OTVETA_16,
  punktyGlavy16,
  ZADANIY_V_RABOTE,
  type Glava16,
  type Kartochka16,
  type Opornaya16,
  type Rabota16 as RabotaData,
  type Ton16,
  type Variant16,
} from '@/content/teoriya16';
import { typeset } from '@/lib/tex';
import { YAKOR_16 } from '@/lib/zadanie16/teoriya-yakorya';
import { ZhivyeZnaki15 } from '@/components/zhivye/znaki15/Znaki15';
import { Chertezh16 } from './Chertezh16';
import { Krupno16 as Krupno, Otvet16 as Otvet, otvetHtml16 as otvetHtml } from './Formula16';
import { MetodIntervalov16 } from './MetodIntervalov16';
import { Rabota16 } from './Rabota16';
import { VkladkiGlavy16 } from './VkladkiGlavy16';
import { Razlozhenie16 } from './Razlozhenie16';

/** Значки меток карточек: книга, «!», лампочка, ось, предупреждение. */
export function Znachok16({ ton }: { ton: Ton16 }) {
  const d: Record<Ton16, string> = {
    opredelenie:
      'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20',
    vazhno: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16.5v.5',
    vyvod:
      'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
    primer:
      'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20',
    oshibka: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 9l6 6M15 9l-6 6',
    ogranicheniya:
      'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
    algoritm: 'M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11',
  };
  return (
    <svg className="z16-metka__ikonka" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d[ton]} />
    </svg>
  );
}

function Variant({ v, verno }: { v: Variant16; verno: boolean }) {
  return (
    <div className={verno ? 'z16-variant z16-variant--verno' : 'z16-variant z16-variant--neverno'}>
      <p className="z16-variant__metka">{verno ? BLOKI_16.verno : BLOKI_16.neverno}</p>
      <p className="z16-variant__title">
        <Tex text={v.title} />
      </p>
      {v.text === undefined ? null : (
        <p className="z16-card__text">
          <Tex text={v.text} />
        </p>
      )}
      {v.chertezh === undefined ? null : <Chertezh16 spec={v.chertezh} />}
      {v.otvet === undefined ? null : <Otvet tex={v.otvet} zacherknut={!verno} />}
    </div>
  );
}

function Kartochka({ k }: { k: Kartochka16 }) {
  /* Якорь «Повторить теорию» из карточек по теории (#t16-…). */
  const id = k.yakor === undefined ? {} : { id: YAKOR_16.kartochka(k.yakor) };
  return (
    <section {...id} className={`z16-card z16-card--${k.ton} z16-shir--${k.shirina ?? 2}`}>
      <p className="z16-metka">
        <Znachok16 ton={k.ton} />
        {k.metka ?? BLOKI_16.metki[k.ton]}
      </p>
      {k.title === undefined ? null : (
        <h5 className="z16-card__title">
          <Tex text={k.title} />
        </h5>
      )}
      {k.text === undefined ? null : (
        <p className="z16-card__text">
          <Tex text={k.text} />
        </p>
      )}
      {k.tex === undefined ? null : <Krupno tex={k.tex} />}
      {k.plitki === undefined ? null : (
        <ul className="z16-plitki">
          {k.plitki.map((p) => (
            <li className="z16-plitka" key={p.tex}>
              <span
                className="z16-plitka__tex"
                dangerouslySetInnerHTML={{ __html: otvetHtml(p.tex) }}
              />
              <span className="z16-plitka__text">
                <Tex text={p.text} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {k.shagi === undefined ? null : (
        <ol className="z16-shagi">
          {k.shagi.map((s) => (
            <li key={s}>
              <Tex text={s} />
            </li>
          ))}
        </ol>
      )}
      {k.chertezh === undefined ? null : <Chertezh16 spec={k.chertezh} />}
      {k.mi === undefined ? null : <MetodIntervalov16 r={k.mi} />}
      {k.sravnenie === undefined ? null : (
        <div className="z16-sravnenie">
          <Variant v={k.sravnenie.neverno} verno={false} />
          <Variant v={k.sravnenie.verno} verno />
        </div>
      )}
      {k.podpis === undefined ? null : (
        <p className="z16-card__podpis">
          <Tex text={k.podpis} />
        </p>
      )}
      {k.otvet === undefined ? null : <Otvet tex={k.otvet} />}
      {k.itog === undefined ? null : (
        <p className="z16-card__itog">
          <Tex text={k.itog} />
        </p>
      )}
    </section>
  );
}

function Gotovitsya({ text }: { text: string }) {
  return <EmptyState className="z16-pusto" title={BLOKI_16.gotovitsya} description={text} />;
}

function Opornaya({ o }: { o: Opornaya16 }) {
  return (
    <section className="z16-card z16-card--primer">
      <p className="z16-card__text">
        <Tex text={o.uslovie} />
      </p>
      <h5 className="z16-card__title">{BLOKI_16.reshenie}</h5>
      {o.mi === undefined ? (
        <>
          <ol className="z16-shagi">
            {o.shagi.map((s) => (
              <li key={s}>
                <Tex text={s} />
              </li>
            ))}
          </ol>
          {o.chertezh === undefined ? null : <Chertezh16 spec={o.chertezh} />}
          <Otvet tex={o.otvet} />
        </>
      ) : (
        /* Шаги до схемы (ОДЗ, другой способ) — пунктами того же списка;
           чертёж — внутри последнего из них. */
        <MetodIntervalov16
          r={o.mi}
          pered={o.shagi.map((s, i) => (
            <li key={s}>
              <Tex text={s} />
              {i === o.shagi.length - 1 && o.chertezh !== undefined ? (
                <Chertezh16 spec={o.chertezh} />
              ) : null}
            </li>
          ))}
        />
      )}
    </section>
  );
}

function Rabota({ r, odna }: { r: RabotaData; odna: boolean }) {
  return (
    <section className="z16-rabota-blok">
      {odna ? null : <h5 className="z16-card__title">{r.title}</h5>}
      {r.zadaniya.length === 0 ? (
        <Gotovitsya text={BLOKI_16.gotovitsyaRabota(ZADANIY_V_RABOTE)} />
      ) : (
        <Rabota16
          primerHtml={typeset(PRIMER_OTVETA_16)}
          zadaniya={r.zadaniya.map((z) => ({
            id: z.id,
            uslovieHtml: typeset(z.uslovie),
            otvet: z.otvet,
            otvetHtml: otvetHtml(z.otvet),
          }))}
        />
      )}
    </section>
  );
}

/** Тело главы: вкладки «Теория» · «Разбор» · «Тренировочная работа». */
function Telo({ g, nomer }: { g: Glava16; nomer: number }) {
  if (g.skoro) {
    return (
      <div className="z16-glava z16-glava--skoro">
        <Badge tone="neutral">{BLOKI_16.skoro}</Badge>
        <p className="z16-glava__lead">{BLOKI_16.skoroText}</p>
      </div>
    );
  }
  const punkty = punktyGlavy16(g, nomer);
  const teoriya = (
    <div className="z16-punkty">
      {g.teoriya.map((t, i) => {
        const p = punkty[i];
        return (
          <div className="z16-punkt" key={t.id}>
            {p === undefined ? null : (
              <h4 className="z16-punkt__title" id={p.id}>
                <span className="z16-punkt__no">{p.no}</span>
                <Tex text={p.title} />
              </h4>
            )}
            {t.kartochki.length === 0 ? (
              <Gotovitsya text={BLOKI_16.gotovitsyaTeoriya} />
            ) : (
              <div className="z16-grid">
                {t.kartochki.map((k, j) => (
                  <Kartochka k={k} key={j} />
                ))}
              </div>
            )}
            {/* Живая сцена «Как меняется знак» — после алгоритма и кратности. */}
            {t.id === 'intervaly-algoritm' ? <ZhivyeZnaki15 /> : null}
            {/* Справочник разложения на множители — один раз, после метода интервалов. */}
            {t.id === 'intervaly-algoritm' ? <Razlozhenie16 /> : null}
          </div>
        );
      })}
    </div>
  );
  const razbor =
    g.opornye.length === 0 ? (
      <Gotovitsya text={BLOKI_16.gotovitsyaRazbor} />
    ) : (
      <div className="z16-punkty">
        {g.opornye.map((o) => (
          <Opornaya o={o} key={o.id} />
        ))}
      </div>
    );
  const raboty = (
    <div className="z16-punkty">
      {g.raboty.map((r) => (
        <Rabota r={r} odna={g.raboty.length === 1} key={r.id} />
      ))}
    </div>
  );
  return (
    <div className="z16-glava">
      {g.lead === undefined ? null : (
        <p className="z16-glava__lead">
          <Tex text={g.lead} />
        </p>
      )}
      <VkladkiGlavy16
        paneli={[
          { id: 'teoriya', label: BLOKI_16.teoriya, telo: teoriya },
          { id: 'razbor', label: BLOKI_16.razbor, telo: razbor },
          { id: 'rabota', label: BLOKI_16.rabota, telo: raboty },
        ]}
      />
    </div>
  );
}

/** Значок колонки содержания: прямая метода интервалов. */
function Dekor() {
  return (
    <Chertezh16
      className="z16-dekor"
      spec={{
        vid: 'pryamaya',
        tochki: [
          { x: -1, tex: 'a', zakrashena: true },
          { x: 1, tex: 'b', zakrashena: false },
        ],
        znaki: ['+', '-', '+'],
        shtrikh: [{ ot: 0, do: 1 }],
      }}
    />
  );
}

/**
 * Вкладка «Теория» задания №16 (макет docs/mockups/zadanie-16/
 * teoriya.png): главы подряд, содержание рядом — общая оболочка
 * теории (TeoriyaShell), та же, что у №2, №4 и №11. На телефоне
 * содержание открывается шторкой. Главы «Скоро» — с замком.
 * Тексты — content/teoriya16.ts.
 */
export function Teoriya16({ vkladka }: { vkladka: string }) {
  const tela = Object.fromEntries(
    GLAVY_16.map((g, i) => [g.id, <Telo g={g} nomer={i + 1} key={g.id} />]),
  );
  return (
    <TeoriyaShell
      taskNo={16}
      vkladka={vkladka}
      razdely={GLAVY_16.map((g) => ({
        id: g.id,
        title: g.title,
        ...(g.skoro ? { skoro: true } : {}),
      }))}
      tela={tela}
      dekor={{ kartinka: <Dekor />, note: 'Знаки — по промежуткам, ответ — по штриховке' }}
      trackKey={PROGRESS_16.teoriyaKey}
    />
  );
}

/**
 * Вкладки «Опорные задачи» и «Тренажёр»: разборы или работы всех
 * открытых глав — те же данные, что во вкладках глав теории. Номера
 * глав — как в теории.
 */
export function Praktika16({ vkladka, vid }: { vkladka: string; vid: 'opornye' | 'raboty' }) {
  const glavy = GLAVY_16.map((g, i) => ({ g, nomer: i + 1 })).filter(({ g }) =>
    vid === 'opornye' ? g.opornye.length > 0 : g.raboty.some((r) => r.zadaniya.length > 0),
  );
  return (
    <TeoriyaShell
      vkladka={vkladka}
      razdely={glavy.map(({ g, nomer }) => ({ id: g.id, title: g.title, nomer }))}
      tela={Object.fromEntries(
        glavy.map(({ g }) => [
          g.id,
          <div className="z16-punkty" key={g.id}>
            {vid === 'opornye'
              ? g.opornye.map((o) => <Opornaya key={o.id} o={o} />)
              : g.raboty
                  .filter((r) => r.zadaniya.length > 0)
                  .map((r) => <Rabota key={r.id} r={r} odna={false} />)}
          </div>,
        ]),
      )}
    />
  );
}
