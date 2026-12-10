'use client';

/**
 * Подробный отчёт по ДЗ («Посмотреть подробнее»):
 *   учителю — /kabinet/dz2/otchet/?id=…&uchenik=…,
 *   ученику — /kabinet/domashki/otchet/?id=… (после сдачи).
 * Всё, что ученик делал в каждом элементе: условие, все попытки по
 * порядку, верный ответ, подсказки, время; сводка с номерами ошибок и
 * фильтр «Только ошибки». Устный счёт — подходы, примеры подхода грузятся
 * при раскрытии; карточки — «знаю / не знаю». Данные — dz2_otchet.
 */

import Link from 'next/link';
import { clsx } from 'clsx';
import { useEffect, useState, type ReactNode } from 'react';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { NeedLogin } from '@/components/dz/common';
import { DZ2 } from '@/content/dz2';
import { useSessionUser } from '@/lib/auth/session';
import { sanitizeHtml } from '@/lib/dz/sanitize';
import { DZ2_HREF, dz2ItogiHref } from '@/lib/dz2/links';
import { kodOshibki } from '@/lib/dz2/oshibka';
import {
  chastiVvoda,
  estOshibki,
  isxod,
  isxodVarianta,
  nomerZadachi,
  oshibka,
  primeryDlyaPokaza,
  svodka,
  yakorZadachi,
  type ElementOtcheta,
  type Isxod,
  type KartochkaOtcheta,
  type Otchet,
  type PodhodOtcheta,
  type PrimerOtcheta,
  type ZadachaOtcheta,
} from '@/lib/dz2/otchet';
import { risunokSrc, type ZapisOtveta } from '@/lib/dz2/uchenik';
import { displayAnswer, normalizeAnswer } from '@/lib/otvet';
import { dataRu, vremya } from '@/lib/zhurnal/vid';
import { nomerElementa } from './nomer';
import { tonStatusa } from './MoiDomashki';
import 'katex/dist/katex.min.css';
import '@/components/baza/generatorBazy.css';
import '@/components/baza/sootvetstvie.css';
import './dz2.css';

const t = DZ2.otchet;

function param(name: string): string | null {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(name);
}

function otvetKak(a: string): string {
  const n = normalizeAnswer(a);
  return n.ok ? displayAnswer(n.value) : a;
}

const sek = (s: number): string => vremya(s * 1000);

const TON_ISXODA: Record<Isxod, 'success' | 'warning' | 'error' | 'neutral' | 'info'> = {
  verno: 'success',
  'verno-ne-srazu': 'warning',
  neverno: 'error',
  pokazano: 'error',
  'v-rabote': 'warning',
  'ne-reshal': 'neutral',
};

type Zagruzka = { vid: 'gruzim' } | { vid: 'oshibka'; kod: string } | { vid: 'est'; o: Otchet };

export function OtchetDz({ rol }: { rol: 'uchitel' | 'uchenik' }) {
  const user = useSessionUser();
  const [z, setZ] = useState<Zagruzka>({ vid: 'gruzim' });
  const [tolkoOshibki, setTolkoOshibki] = useState(false);

  useEffect(() => {
    if (user === null) return;
    const id = param('id');
    const uchenik = rol === 'uchitel' ? param('uchenik') : null;
    let alive = true;
    void (async () => {
      if (id === null || id === '' || (rol === 'uchitel' && (uchenik === null || uchenik === ''))) {
        if (alive) setZ({ vid: 'oshibka', kod: 'forbidden' });
        return;
      }
      try {
        const o = await (await import('@/lib/dz2/api')).dz2Otchet(id, uchenik);
        if (alive) setZ({ vid: 'est', o });
      } catch (e) {
        if (alive) setZ({ vid: 'oshibka', kod: kodOshibki(e) });
      }
    })();
    return () => {
      alive = false;
    };
  }, [user, rol]);

  if (user === null) return <NeedLogin text="Войдите в кабинет." />;
  const id = param('id') ?? '';
  const nazad =
    rol === 'uchitel' ? (
      <Link className="dz2-nazad" href={id === '' ? DZ2_HREF.spisok : dz2ItogiHref(id)}>
        {t.nazadItogi}
      </Link>
    ) : (
      <Link className="dz2-nazad" href={DZ2_HREF.moi}>
        {t.nazadMoi}
      </Link>
    );

  if (z.vid === 'gruzim') {
    return (
      <div className="dz2 dz2-u dz2-otchet" aria-busy="true">
        {nazad}
        <p className="auth-form__muted">{t.zagruzka}</p>
      </div>
    );
  }
  if (z.vid === 'oshibka') {
    return (
      <div className="dz2 dz2-u dz2-otchet">
        {nazad}
        <EmptyState title={t.oshibka(z.kod)} description={t.oshibkaLead} />
      </div>
    );
  }

  const o = z.o;
  const s = svodka(o);
  const imya = o.uchenik.name ?? '—';
  const elementy = tolkoOshibki ? o.items.filter(estOshibki) : o.items;

  return (
    <div className="dz2 dz2-u dz2-otchet" data-page="otchet-dz2" data-dz2={o.id}>
      {nazad}
      <header className="dz2-u-shapka">
        <div className="dz2-kartochka__verh">
          <Badge tone={tonStatusa(o.status)}>{DZ2.itogi.statusy[o.status] ?? o.status}</Badge>
          {o.kontrol ? <Badge tone="info">{t.kontrol}</Badge> : null}
        </div>
        <h1 className="t-h2 dz2-u-shapka__nazvanie">{o.title}</h1>
        <p className="t-caption">
          {[
            o.rol === 'uchitel' ? t.zagolovok(imya) : t.moyZagolovok,
            o.submitted_at === undefined ? null : t.sdano(dataRu(o.submitted_at, true)),
            o.due_at === undefined ? null : t.srok(dataRu(o.due_at, true)),
          ]
            .filter((x): x is string => x !== null)
            .join(' · ')}
        </p>
      </header>

      <Card className="dz2-otchet__svodka" data-svodka>
        {s.vsego === 0 ? null : (
          <p className="dz2-otchet__svodka-glavnoe">
            <b>{t.verno(s.verno, s.vsego)}</b>
            {s.oshibki.length === 0 ? (
              <span> · {t.bezOshibok}</span>
            ) : (
              <>
                {' · '}
                {t.oshibkiV}{' '}
                {s.oshibki.map((x, i) => (
                  <span key={x.yakor}>
                    {i === 0 ? '' : ', '}
                    <a className="dz2-otchet__oshibka-ssylka" href={`#${x.yakor}`}>
                      №{x.nomer}
                    </a>
                  </span>
                ))}
              </>
            )}
          </p>
        )}
        <p className="t-caption dz2-otchet__svodka-meta">
          {[
            s.sPodskazkoy > 0 ? t.sPodskazkoy(s.sPodskazkoy) : null,
            s.neReshal > 0 ? t.neReshal(s.neReshal) : null,
            s.sekund > 0 ? t.vremya(sek(s.sekund)) : null,
          ]
            .filter((x): x is string => x !== null)
            .join(' · ')}
        </p>
        <div>
          <Button
            size="sm"
            variant={tolkoOshibki ? 'primary' : 'secondary'}
            aria-pressed={tolkoOshibki}
            onClick={() => setTolkoOshibki((x) => !x)}
          >
            {tolkoOshibki ? t.vse : t.tolkoOshibki}
          </Button>
        </div>
      </Card>

      {elementy.length === 0 ? <p>{t.netOshibokVElemente}</p> : null}
      <ol className="dz2-otchet__elementy">
        {elementy.map((e) => (
          <li key={e.id} className="dz2-otchet__element" data-item={e.id} data-kind={e.kind}>
            <Card>
              <p className="dz2-otvety__element-zag">
                <span className="dz2-element__vid">
                  {e.position}. {DZ2.uchenik.vidy[e.kind]}
                  {nomerElementa(e) === null ? '' : ` · ${nomerElementa(e)}`}
                </span>
                <span className="dz2-element__nazvanie">{e.title}</span>
              </p>
              <TeloElementa e={e} tolkoOshibki={tolkoOshibki} />
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}

function TeloElementa({ e, tolkoOshibki }: { e: ElementOtcheta; tolkoOshibki: boolean }) {
  switch (e.kind) {
    case 'opornye':
    case 'trenazher':
      return <Zadachi e={e} tolkoOshibki={tolkoOshibki} />;
    case 'variant':
      return <Variant e={e} tolkoOshibki={tolkoOshibki} />;
    case 'kartochki':
      return <Kartochki e={e} tolkoOshibki={tolkoOshibki} />;
    case 'teoriya':
      return (
        <>
          <p>{e.completed_at === undefined ? t.neProchitano : t.prochitano(dataRu(e.completed_at, true))}</p>
          <p className="t-caption">{t.teoriyaPoyasnenie}</p>
        </>
      );
    case 'ustnyy':
      return <Ustnyy e={e} tolkoOshibki={tolkoOshibki} />;
    default:
      return <p className="t-caption">{t.chast2}</p>;
  }
}

/* ── Опорные и тренажёр ────────────────────────────────────────── */

function Popytki({ zapisi }: { zapisi: readonly ZapisOtveta[] }) {
  if (zapisi.length === 0) return <p className="t-caption">{t.netPopytok}</p>;
  return (
    <ol className="dz2-otchet__popytki" aria-label={t.popytki}>
      {zapisi.map((a, j) => (
        <li
          key={j}
          className={clsx(
            'dz2-otchet__popytka',
            a.vid !== 'answer' ? 'is-format' : a.ok ? 'is-da' : 'is-net',
          )}
        >
          <span className="dz2-otchet__popytka-n">{j + 1}.</span> {otvetKak(a.a)}
          {a.vid === 'format' ? <span className="t-caption"> · {t.zapisFormat}</span> : null}
          {a.vid === 'fraction' ? <span className="t-caption"> · {t.zapisDrob}</span> : null}
        </li>
      ))}
    </ol>
  );
}

function Zadachi({ e, tolkoOshibki }: { e: ElementOtcheta; tolkoOshibki: boolean }) {
  const zadachi = (e.tasks ?? []).filter((z) => !tolkoOshibki || oshibka(isxod(z)));
  if ((e.tasks ?? []).length === 0) return <p className="t-caption">{DZ2.itogi.bezZadach}</p>;
  return (
    <ol className="dz2-otvety__zadachi">
      {zadachi.map((z) => (
        <Zadacha key={z.id} e={e} z={z} />
      ))}
    </ol>
  );
}

function Zadacha({ e, z }: { e: ElementOtcheta; z: ZadachaOtcheta }) {
  const i = isxod(z);
  const src = risunokSrc(z.risunok);
  const zapisi = z.answers ?? [];
  return (
    <li
      id={yakorZadachi(e, z.position)}
      className={clsx('dz2-otvety__zadacha dz2-otchet__zadacha', oshibka(i) && 'is-oshibka')}
      data-task={z.id}
      data-isxod={i}
    >
      <p className="dz2-otchet__zadacha-verh">
        <span className="dz2-otvety__nomer">{t.zadacha(nomerZadachi(e, z.position))}</span>
        <Badge tone={TON_ISXODA[i]}>{t.isxody[i]}</Badge>
      </p>
      <Popytki zapisi={zapisi} />
      {zapisi.length >= 20 ? <p className="t-caption">{t.pervye20}</p> : null}
      <p className="t-caption dz2-otvety__meta">
        {[
          z.answer_key === undefined ? t.klyuchSkryt : t.vernyy(displayAnswer(z.answer_key)),
          t.popytok(z.attempts),
          z.hint_steps > 0 ? t.podskazok(z.hint_steps) : null,
          z.seconds > 0 ? t.vremyaZadachi(sek(z.seconds)) : null,
        ]
          .filter((x): x is string => x !== null)
          .join(' · ')}
      </p>
      <details className="dz2-otchet__uslovie">
        <summary>{t.uslovie}</summary>
        <div
          className="dz2-u-zadacha__uslovie"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(z.question_html) }}
        />
        {src === null ? null : (
          // Картинка условия — своя, из /images/ (risunokSrc).
          <img className="dz2-u-zadacha__risunok" src={src} alt="" loading="lazy" />
        )}
      </details>
    </li>
  );
}

/* ── Вариант ───────────────────────────────────────────────────── */

function Variant({ e, tolkoOshibki }: { e: ElementOtcheta; tolkoOshibki: boolean }) {
  const popytki = e.variant ?? [];
  if (popytki.length === 0) return <p className="t-caption">{t.netPopytokVarianta}</p>;
  return (
    <div className="dz2-otchet__varianty">
      {popytki.map((p, n) => (
        <div key={p.id} className="dz2-otchet__variant">
          <p className="dz2-otchet__variant-zag">
            <b>{t.popytkaVarianta(n + 1, p.variant)}</b>
            {' · '}
            {[
              dataRu(p.started_at, true),
              p.finished_at === undefined ? t.neZavershena : null,
              p.primary === undefined || p.max === undefined ? null : t.bally(p.primary, p.max),
              p.seconds === undefined || p.seconds === 0 ? null : sek(p.seconds),
              p.late ? t.s_opozdaniem : null,
            ]
              .filter((x): x is string => x !== null)
              .join(' · ')}
          </p>
          {p.tasks === undefined ? null : (
            <ol className="dz2-otvety__zadachi">
              {p.tasks
                .filter((x) => !tolkoOshibki || isxodVarianta(x) === 'neverno')
                .map((x) => {
                  const i = isxodVarianta(x);
                  /* Якорь — у последней попытки: на неё ведёт сводка. */
                  const posledn = n === popytki.length - 1 || popytki.slice(n + 1).every((y) => y.tasks === undefined);
                  return (
                    <li
                      key={x.position}
                      {...(posledn ? { id: yakorZadachi(e, x.position) } : {})}
                      className={clsx('dz2-otvety__zadacha dz2-otchet__zadacha', i === 'neverno' && 'is-oshibka')}
                      data-isxod={i}
                    >
                      <p className="dz2-otchet__zadacha-verh">
                        <span className="dz2-otvety__nomer">{t.zadacha(nomerZadachi(e, x.position))}</span>
                        <Badge tone={TON_ISXODA[i]}>{t.isxody[i]}</Badge>
                      </p>
                      <ol className="dz2-otchet__popytki" aria-label={t.popytki}>
                        {x.answer === undefined ? null : (
                          <li className={clsx('dz2-otchet__popytka', x.right ? 'is-da' : 'is-net')}>
                            <span className="dz2-otchet__popytka-n">1.</span> {displayAnswer(x.answer)}
                          </li>
                        )}
                        {x.second === undefined ? null : (
                          <li className={clsx('dz2-otchet__popytka', x.second_right === true ? 'is-da' : 'is-net')}>
                            <span className="dz2-otchet__popytka-n">2.</span> {displayAnswer(x.second)}
                          </li>
                        )}
                      </ol>
                      <p className="t-caption dz2-otvety__meta">
                        {[
                          t.vernyy(displayAnswer(x.key)),
                          x.hinted ? t.podskazkaVarianta : null,
                          x.seconds > 0 ? t.vremyaZadachi(sek(x.seconds)) : null,
                        ]
                          .filter((y): y is string => y !== null)
                          .join(' · ')}
                      </p>
                      <details className="dz2-otchet__uslovie">
                        <summary>{t.uslovie}</summary>
                        <div
                          className="dz2-u-zadacha__uslovie"
                          dangerouslySetInnerHTML={{ __html: sanitizeHtml(x.statement) }}
                        />
                      </details>
                    </li>
                  );
                })}
            </ol>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Карточки ──────────────────────────────────────────────────── */

/** Лицо карточки по id — колоды грузятся только для этого блока. */
function useLicaKartochek(taskNo: number | null, est: boolean): Map<string, string> | null {
  const [lica, setLica] = useState<Map<string, string> | null>(null);
  useEffect(() => {
    if (!est || taskNo === null) return;
    let alive = true;
    void import('@/content/kartochki')
      .then(({ KOLODY }) => {
        const k = KOLODY.find((x) => x.task === taskNo);
        if (alive && k !== undefined) setLica(new Map(k.kartochki.map((c) => [c.id, c.front])));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [taskNo, est]);
  return lica;
}

function Kartochki({ e, tolkoOshibki }: { e: ElementOtcheta; tolkoOshibki: boolean }) {
  const vse = e.kartochki ?? [];
  const lica = useLicaKartochek(e.task_no, vse.length > 0);
  const [Tex, setTex] = useState<null | ((p: { text: string }) => ReactNode)>(null);
  useEffect(() => {
    if (vse.length === 0) return;
    let alive = true;
    void import('@/components/ui/Tex').then((m) => {
      if (alive) setTex(() => m.Tex);
    });
    return () => {
      alive = false;
    };
  }, [vse.length]);
  const need = e.progress.need ?? 0;
  const starye = Math.max(0, e.progress.done - vse.length);
  const list = vse.filter((k) => !tolkoOshibki || !k.znayu || k.oshibok > 0);
  return (
    <>
      <p>
        {t.kartochkiItog(Math.min(e.progress.done, need || e.progress.done), need)}
        {e.completed_at === undefined ? null : ` · ${t.vypolneno(dataRu(e.completed_at, true))}`}
      </p>
      {starye > 0 ? <p className="t-caption">{t.kartochkiStarye(starye)}</p> : null}
      {vse.length === 0 && starye === 0 ? <p className="t-caption">{t.kartochkiNet}</p> : null}
      {list.length === 0 ? null : (
        <ul className="dz2-otchet__kartochki">
          {list.map((k: KartochkaOtcheta) => {
            const front = lica?.get(k.card_id);
            return (
              <li
                key={k.card_id}
                className={clsx('dz2-otchet__kartochka', (!k.znayu || k.oshibok > 0) && 'is-oshibka')}
              >
                <span className="dz2-otchet__kartochka-lico">
                  {front === undefined ? k.card_id : Tex === null ? front.replace(/\$/g, '') : <Tex text={front} />}
                </span>
                <Badge tone={k.znayu ? 'success' : 'error'}>{k.znayu ? t.znayu : t.neZnayu}</Badge>
                {k.raz > 1 ? <span className="t-caption">{t.raz(k.raz, k.oshibok)}</span> : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ── Устный счёт ───────────────────────────────────────────────── */

type NazvaniyaPriyomov = (id: string) => string;

function useNazvaniyaPriyomov(est: boolean): NazvaniyaPriyomov {
  const [f, setF] = useState<NazvaniyaPriyomov>(() => (id: string) => id);
  useEffect(() => {
    if (!est) return;
    let alive = true;
    void import('@/content/ustnyySchet')
      .then(({ USTNYY }) => {
        const p = USTNYY.priyomy as Record<string, { nazvanie: string } | undefined>;
        if (alive) setF(() => (id: string) => p[id]?.nazvanie ?? id);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [est]);
  return f;
}

function Ustnyy({ e, tolkoOshibki }: { e: ElementOtcheta; tolkoOshibki: boolean }) {
  const u = e.ustnyy ?? { podhody: [], priyomy: [], bez_podrobnostey: 0 };
  const nazvanie = useNazvaniyaPriyomov(u.priyomy.length > 0);
  const vremennaya = e.progress.cel === 'vremya';
  const podhody = u.podhody.filter((p) => !tolkoOshibki || p.verno < p.vsego);
  return (
    <>
      <p>
        {DZ2.itogi.yacheyka[e.progress.completed ? 'gotovo' : e.progress.done > 0 ? 'nachato' : 'net']}
        {e.completed_at === undefined ? null : ` · ${t.vypolneno(dataRu(e.completed_at, true))}`}
      </p>
      {u.priyomy.length === 0 ? null : (
        <div className="dz2-otchet__priyomy">
          <p className="dz2-otchet__podzag">{t.priyomyZag}</p>
          <ul>
            {u.priyomy.map((p) => (
              <li key={p.priyom} className={clsx(p.oshibok > 0 && 'is-oshibka')}>
                <span>{nazvanie(p.priyom)}</span>
                <span className="t-caption"> · {t.priyomStroka(p.oshibok, p.vsego)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {u.bez_podrobnostey > 0 ? (
        <p className="t-caption" data-starye>
          {t.ustnyyStarye(vremennaya ? sek(u.bez_podrobnostey) : String(u.bez_podrobnostey))}
        </p>
      ) : null}
      {u.podhody.length === 0 && u.bez_podrobnostey === 0 ? <p className="t-caption">{t.netPodhodov}</p> : null}
      {podhody.length === 0 ? null : (
        <>
          <p className="dz2-otchet__podzag">{t.podhodyZag}</p>
          <ul className="dz2-otchet__podhody">
            {podhody.map((p) => (
              <Podhod key={p.id} p={p} nazvanie={nazvanie} tolkoOshibki={tolkoOshibki} />
            ))}
          </ul>
        </>
      )}
    </>
  );
}

type Primery = { vid: 'net' } | { vid: 'gruzim' } | { vid: 'oshibka' } | { vid: 'est'; list: PrimerOtcheta[] };

function Podhod({
  p,
  nazvanie,
  tolkoOshibki,
}: {
  p: PodhodOtcheta;
  nazvanie: NazvaniyaPriyomov;
  tolkoOshibki: boolean;
}) {
  const [primery, setPrimery] = useState<Primery>({ vid: 'net' });
  const [vse, setVse] = useState(false);

  /* Примеры подхода — только при раскрытии (их бывает сотни). */
  function gruzit() {
    if (primery.vid === 'gruzim' || primery.vid === 'est') return;
    setPrimery({ vid: 'gruzim' });
    void (async () => {
      try {
        const list = await (await import('@/lib/dz2/api')).dz2UstnyyPrimery(p.id);
        setPrimery({ vid: 'est', list });
      } catch {
        setPrimery({ vid: 'oshibka' });
      }
    })();
  }

  return (
    <li className={clsx('dz2-otchet__podhod', p.verno < p.vsego && 'is-oshibka')} data-podhod={p.id}>
      <details
        onToggle={(ev) => {
          if ((ev.currentTarget as HTMLDetailsElement).open) gruzit();
        }}
      >
        <summary>
          <span>{t.podhod(dataRu(p.created_at, true))}</span>
          <span className="t-caption">{t.podhodItog(p.verno, p.vsego, sek(p.sek))}</span>
        </summary>
        {primery.vid === 'gruzim' || primery.vid === 'net' ? (
          <p className="t-caption">{t.gruzimPrimery}</p>
        ) : primery.vid === 'oshibka' ? (
          <p className="t-caption">{t.oshibkaPrimerov}</p>
        ) : (
          <SpisokPrimerov
            list={primery.list}
            uroven={p.uroven}
            nazvanie={nazvanie}
            tolkoOshibki={tolkoOshibki}
            vse={vse}
            onVse={() => setVse(true)}
          />
        )}
      </details>
    </li>
  );
}

type Vopros = (x: PrimerOtcheta) => string | null;

/** Пример так, как его видел ученик: собирается приёмом из данных (генераторы — лениво). */
function useVoprosy(uroven: 1 | 2 | 3): Vopros | null {
  const [f, setF] = useState<Vopros | null>(null);
  useEffect(() => {
    let alive = true;
    void Promise.all([import('@/lib/ustnyySchet/registry'), import('@/lib/ustnyySchet/vyvod')])
      .then(([reg, vyvod]) => {
        if (!alive) return;
        setF(() => (x: PrimerOtcheta) => {
          if (!reg.estPriyom(x.priyom)) return null;
          try {
            return vyvod.voprosHtml(reg.priyom(x.priyom).iz(x.d, uroven, x.v));
          } catch {
            return null;
          }
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [uroven]);
  return f;
}

function SpisokPrimerov({
  list,
  uroven,
  nazvanie,
  tolkoOshibki,
  vse,
  onVse,
}: {
  list: PrimerOtcheta[];
  uroven: 1 | 2 | 3;
  nazvanie: NazvaniyaPriyomov;
  tolkoOshibki: boolean;
  vse: boolean;
  onVse: () => void;
}) {
  const vopros = useVoprosy(uroven);
  const { pokazat, skryto } = primeryDlyaPokaza(list, tolkoOshibki, vse);
  return (
    <>
      <ol className="dz2-otchet__primery">
        {pokazat.map((x) => {
          const html = vopros?.(x) ?? null;
          return (
            <li key={x.pos} className={clsx('dz2-otchet__primer', x.verno ? 'is-da' : 'is-oshibka')}>
              <span className="dz2-otchet__primer-n">{x.pos}.</span>
              {html === null ? (
                <span className="dz2-otchet__primer-v">{x.expr}</span>
              ) : (
                <span className="dz2-otchet__primer-v" dangerouslySetInnerHTML={{ __html: html }} />
              )}
              <span className={clsx('dz2-otchet__primer-o', x.verno ? 'is-da' : 'is-net')}>
                <span className="t-caption">{t.vvel}:</span>{' '}
                {x.vvod === '' ? t.pustoyVvod : chastiVvoda(x.vvod).map(displayAnswer).join('; ')}
              </span>
              {x.verno || x.otvet === undefined ? null : (
                <span className="dz2-otchet__primer-o">
                  <span className="t-caption">{t.nado}:</span> {chastiVvoda(x.otvet).map(displayAnswer).join('; ')}
                </span>
              )}
              <span className="t-caption dz2-otchet__primer-meta">
                {nazvanie(x.priyom)} · {t.sekNaPrimer((x.ms / 1000).toFixed(1).replace('.', ','))}
              </span>
            </li>
          );
        })}
      </ol>
      {skryto > 0 ? (
        <Button size="sm" variant="secondary" onClick={onVse}>
          {t.pokazatVse(skryto)}
        </Button>
      ) : null}
    </>
  );
}
