'use client';

/**
 * Отчёт «Посмотреть подробнее»: всё, что ученик делал в одной ДЗ.
 *   /kabinet/dz2/otchet/?id=…&u=…   — учитель, по своему ученику;
 *   /kabinet/domashki/otchet/?id=…  — ученик, свои ответы после сдачи.
 *
 * Данные — dz2_otchet (миграция 20261218140000_dz2_otchet.sql): права
 * проверяет база. Сверху — сводка («12 из 15 верно, ошибки в 1.3, 2.7»)
 * и «Только ошибки»; дальше по элементу ДЗ — то, что по его виду хранится:
 * задачи со всеми попытками, попытки варианта, карточки, подходы устного
 * счёта, отметка теории. Тяжёлое грузится по раскрытию: условия задач —
 * dz2_otchet_usloviya, примеры подхода — dz2_otchet_podhod. Логика сводки
 * и фильтра — lib/dz2/otchet.ts.
 */

import Link from 'next/link';
import { clsx } from 'clsx';
import { useCallback, useEffect, useState } from 'react';
import { Badge, Card, Checkbox, EmptyState } from '@/components/ui';
import { NeedLogin } from '@/components/dz/common';
import { DZ2 } from '@/content/dz2';
import { useSessionUser } from '@/lib/auth/session';
import { sanitizeHtml } from '@/lib/dz/sanitize';
import { podpisYacheyki } from '@/lib/dz2/itogi';
import { DZ2_HREF, dz2ItogiHref } from '@/lib/dz2/links';
import { kodOshibki } from '@/lib/dz2/oshibka';
import {
  hudshiyPriyom,
  ishod,
  ishodVarianta,
  kartyPoFiltru,
  metka,
  otvetPrimera,
  podhodyPoFiltru,
  primerKak,
  svodka,
  zadachiPoFiltru,
  zadachiVariantaPoFiltru,
  type Otchet as OtchetDz,
  type OtchetElement,
  type OtchetPodhod,
  type OtchetPrimer,
  type Uslovie,
} from '@/lib/dz2/otchet';
import { risunokSrc } from '@/lib/dz2/uchenik';
import { displayAnswer, normalizeAnswer } from '@/lib/otvet';
import { razdelitSvg } from '@/lib/stereo/zhivoy';
import { dataRu, vremya } from '@/lib/zhurnal/vid';
import { tonStatusa } from './MoiDomashki';
import { nomerElementa } from './nomer';
import 'katex/dist/katex.min.css';
/* Условия задач базы: рисунок, таблица соответствия. */
import '@/components/baza/generatorBazy.css';
import '@/components/baza/sootvetstvie.css';
import './dz2.css';

const t = DZ2.otchet;
const ti = DZ2.itogi;

/* KaTeX — только когда на экране есть карточки с формулами. Пока он
   грузится, текст карточки виден без набора формул. */
type TexKomponent = (p: { text: string }) => React.ReactElement;
function KartaTekst({ text }: { text: string }) {
  const [Tex, setTex] = useState<TexKomponent | null>(null);
  useEffect(() => {
    let alive = true;
    void import('@/components/ui/Tex').then((m) => {
      if (alive) setTex(() => m.Tex);
    });
    return () => {
      alive = false;
    };
  }, []);
  if (Tex !== null) return <Tex text={text} />;
  return (
    <span>
      {text.replace(/\$([^$]*)\$/g, (_m, f: string) =>
        f
          .replace(/\\[a-zA-Z]+/g, ' ')
          .replace(/[{}\\]/g, '')
          .trim(),
      )}
    </span>
  );
}

type Kto = 'uchitel' | 'uchenik';
type Zagruzka = { vid: 'gruzim' } | { vid: 'oshibka'; kod: string } | { vid: 'est'; o: OtchetDz };

function param(name: string): string | null {
  return typeof window === 'undefined'
    ? null
    : new URLSearchParams(window.location.search).get(name);
}

/** Функций отчёта на сервере ещё нет (миграция не применена). */
function kodOtcheta(e: unknown): string {
  const m = e instanceof Error ? e.message : '';
  return /PGRST202|Could not find the function/.test(m) ? 'net_otcheta' : kodOshibki(e);
}

function otvetKak(a: string): string {
  const n = normalizeAnswer(a);
  return n.ok ? displayAnswer(n.value) : a;
}

function sekundy(s: number): string {
  return s <= 0 ? '—' : vremya(s * 1000);
}

/** Названия приёмов — из content/ustnyySchet (большой файл теории):
    грузится, только когда в ДЗ есть устный счёт. */
type Nazvaniya = Record<string, { nazvanie: string } | undefined>;
function useNazvaniyaPriyomov(): (id: string) => string {
  const [n, setN] = useState<Nazvaniya | null>(null);
  useEffect(() => {
    let alive = true;
    void import('@/content/ustnyySchet').then((m) => {
      if (alive) setN(m.USTNYY.priyomy as Nazvaniya);
    });
    return () => {
      alive = false;
    };
  }, []);
  return (id) => n?.[id]?.nazvanie ?? (n === null ? '…' : id);
}

export function Otchet({ kto }: { kto: Kto }) {
  const user = useSessionUser();
  const [z, setZ] = useState<Zagruzka>({ vid: 'gruzim' });
  const [tolkoOshibki, setTolkoOshibki] = useState(false);
  const uchitel = kto === 'uchitel';

  useEffect(() => {
    if (user === null || (uchitel && user.role !== 'tutor')) return;
    let alive = true;
    void (async (): Promise<Zagruzka> => {
      const id = param('id');
      const u = uchitel ? param('u') : null;
      if (id === null || id === '' || (uchitel && (u === null || u === ''))) {
        return { vid: 'oshibka', kod: 'forbidden' };
      }
      try {
        const api = await import('@/lib/dz2/api');
        return { vid: 'est', o: await api.dz2Otchet(id, u ?? undefined) };
      } catch (e) {
        return { vid: 'oshibka', kod: kodOtcheta(e) };
      }
    })().then((r) => {
      if (alive) setZ(r);
    });
    return () => {
      alive = false;
    };
  }, [user, uchitel]);

  if (user === null) return <NeedLogin text="Войдите в кабинет." />;
  if (uchitel && user.role !== 'tutor') {
    return <EmptyState title={DZ2.tolkoUchitel} description={DZ2.tolkoUchitelLead} />;
  }
  const nazad = (id: string | null) =>
    uchitel && id !== null ? (
      <Link className="dz2-nazad" href={dz2ItogiHref(id)}>
        {t.nazadUchitel}
      </Link>
    ) : (
      <Link className="dz2-nazad" href={DZ2_HREF.moi}>
        {t.nazadUchenik}
      </Link>
    );
  if (z.vid === 'gruzim') return <p className="auth-form__muted">{t.zagruzka}</p>;
  if (z.vid === 'oshibka') {
    return (
      <div className="dz2 dz2-u dz2-otchet" data-page="otchet-dz2" data-oshibka={z.kod}>
        {nazad(param('id'))}
        <EmptyState
          title={t.oshibka(z.kod, !uchitel)}
          description={uchitel ? ti.oshibkaLead : t.oshibkaLeadUchenik}
        />
      </div>
    );
  }

  const o = z.o;
  return (
    <div className="dz2 dz2-u dz2-otchet" data-page="otchet-dz2" data-dz2={o.id}>
      {nazad(o.id)}
      <header className="dz2-u-shapka">
        <div className="dz2-kartochka__verh">
          <Badge tone={tonStatusa(o.status as Parameters<typeof tonStatusa>[0])}>
            {ti.statusy[o.status] ?? o.status}
          </Badge>
          {o.kontrol ? <Badge tone="info">{t.kontrol}</Badge> : null}
        </div>
        <h1 className="t-h2 dz2-u-shapka__nazvanie">
          {o.name === undefined ? o.title : `${o.name}: ${o.title}`}
        </h1>
        <p className="t-caption">
          {[
            o.due_at === undefined ? ti.bezSroka : ti.srok(dataRu(o.due_at, true)),
            o.submitted_at === undefined ? null : DZ2.uchenik.sdano(dataRu(o.submitted_at, true)),
          ]
            .filter((x): x is string => x !== null)
            .join(' · ')}
        </p>
      </header>

      <SvodkaOtcheta o={o} />

      <div className="dz2-otchet__filtr">
        <Checkbox checked={tolkoOshibki} onChange={(e) => setTolkoOshibki(e.currentTarget.checked)}>
          {t.tolkoOshibki}
        </Checkbox>
      </div>

      {o.items.map((e) => (
        <ElementOtcheta key={e.id} o={o} e={e} oshibki={tolkoOshibki} />
      ))}
    </div>
  );
}

/* ── Сводка сверху ─────────────────────────────────────────────── */

function SvodkaOtcheta({ o }: { o: OtchetDz }) {
  const s = svodka(o);
  return (
    <Card className="dz2-otchet__svodka" data-svodka>
      <h2 className="t-h3 dz2-otchet__zag">{t.svodka}</h2>
      {s.zadach === 0 ? null : (
        <p className="dz2-otchet__glavnoe">
          <b>{t.zadachi(s.verno, s.zadach)}</b>
          {', '}
          <span className={clsx(s.oshibki.length > 0 && 'dz2-otchet__krasnoe')} data-oshibki>
            {s.oshibki.length === 0 ? t.bezOshibok : t.oshibki(s.oshibki)}
          </span>
        </p>
      )}
      <p className="t-caption dz2-otchet__stroka">
        {[
          s.neSrazu.length === 0 ? null : t.neSrazu(s.neSrazu),
          s.neReshal === 0 ? null : t.neReshal(s.neReshal),
          s.podskazok === 0 ? null : t.sPodskazkoy(s.podskazok),
          s.ustnyy === null ? null : t.ustnyy(s.ustnyy.verno, s.ustnyy.vsego),
          s.kartochki === null ? null : t.kartochki(s.kartochki.znayu, s.kartochki.vsego),
          s.sekund === 0 ? null : t.vremya(sekundy(s.sekund)),
        ]
          .filter((x): x is string => x !== null)
          .join(' · ')}
      </p>
      {s.zadach === 0 ? null : <p className="t-caption">{t.metki}</p>}
    </Card>
  );
}

/* ── Элемент ДЗ ────────────────────────────────────────────────── */

function ElementOtcheta({ o, e, oshibki }: { o: OtchetDz; e: OtchetElement; oshibki: boolean }) {
  const nomer = nomerElementa({
    task_no: e.task_no ?? null,
    ...(e.uroven === undefined ? {} : { uroven: e.uroven }),
    baza_no: e.baza_no ?? null,
  });
  const podpis = podpisYacheyki(
    { ...e, task_no: e.task_no ?? null, goal_n: e.goal_n ?? null },
    e.progress,
  );
  return (
    <Card className="dz2-otchet__element" data-kind={e.kind} data-item={e.id}>
      <h2 className="dz2-otvety__element-zag">
        <span className="dz2-element__vid">
          {e.position}. {DZ2.uchenik.vidy[e.kind]}
          {nomer === null ? '' : ` · ${nomer}`}
        </span>
        <span className="dz2-element__nazvanie">{e.title}</span>
        <span className="t-caption">
          {podpis}
          {e.progress.completed ? ` · ${ti.yacheyka.gotovo}` : ''}
        </span>
      </h2>
      {e.kind === 'opornye' || e.kind === 'trenazher' ? (
        <ZadachiElementa o={o} e={e} oshibki={oshibki} />
      ) : e.kind === 'variant' ? (
        <VariantElementa o={o} e={e} oshibki={oshibki} />
      ) : e.kind === 'kartochki' ? (
        <KartyElementa o={o} e={e} oshibki={oshibki} />
      ) : e.kind === 'ustnyy' ? (
        <UstnyyElementa o={o} e={e} oshibki={oshibki} />
      ) : e.kind === 'teoriya' ? (
        <>
          <p data-teoriya>
            {e.completed_at !== undefined
              ? t.teoriya.prochitano(dataRu(e.completed_at, true))
              : e.progress.completed
                ? t.teoriya.bezDaty
                : t.teoriya.net}
          </p>
          <p className="t-caption">{t.teoriya.lead}</p>
        </>
      ) : (
        <p className="t-caption">{t.chast2}</p>
      )}
    </Card>
  );
}

/** Условия элемента: грузятся один раз, при первом раскрытии задачи. */
function useUsloviya(o: OtchetDz, e: OtchetElement) {
  const [u, setU] = useState<Uslovie[] | 'gruzim' | 'oshibka' | null>(null);
  const zagruzit = useCallback(() => {
    if (u !== null && u !== 'oshibka') return;
    setU('gruzim');
    void (async () => {
      try {
        const api = await import('@/lib/dz2/api');
        setU(await api.dz2OtchetUsloviya(o.id, o.kto === 'uchitel' ? o.student : undefined, e.id));
      } catch {
        setU('oshibka');
      }
    })();
  }, [u, o, e.id]);
  return { u, zagruzit };
}

function UslovieBlok({ u, html, risunok }: { u: unknown; html?: string; risunok?: string | null }) {
  if (u === 'gruzim' || u === null) return <p className="t-caption">{t.zagruzka}</p>;
  if (u === 'oshibka') return <p className="t-caption">{t.oshibka('unknown', false)}</p>;
  const src = risunok === undefined || risunok === null ? null : risunokSrc(risunok);
  return (
    <>
      {html === undefined ? null : (
        <div
          className="dz2-u-zadacha__uslovie"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
        />
      )}
      {src === null ? null : (
        // Картинка условия — своя, из /images/ (risunokSrc).
        <img className="dz2-u-zadacha__risunok" src={src} alt="" loading="lazy" />
      )}
    </>
  );
}

/* ── Задачи ДЗ: опорные и тренажёр ─────────────────────────────── */

function ZadachiElementa({ o, e, oshibki }: { o: OtchetDz; e: OtchetElement; oshibki: boolean }) {
  const { u, zagruzit } = useUsloviya(o, e);
  const zadachi = zadachiPoFiltru(e, oshibki);
  if ((e.tasks ?? []).length === 0) return <p className="t-caption">{ti.bezZadach}</p>;
  if (zadachi.length === 0) return <p className="t-caption">{t.vFiltreNichego}</p>;
  const usl = Array.isArray(u) ? new Map(u.map((x) => [x.id, x])) : null;
  return (
    <ol className="dz2-otvety__zadachi">
      {zadachi.map((z) => {
        const i = ishod(z);
        const zapisi = z.answers ?? [];
        const x = usl?.get(z.id);
        return (
          <li
            key={z.id}
            className={clsx('dz2-otvety__zadacha dz2-otchet__zadacha', `is-${i}`)}
            data-task={z.id}
            data-ishod={i}
          >
            <div className="dz2-otchet__stroka-zadachi">
              <span className="dz2-otvety__nomer">{t.zadacha(metka(e, z))}</span>
              <span className={`dz2-otchet__ishod dz2-otchet__ishod--${i}`}>{t.ishod[i]}</span>
            </div>
            <p className="dz2-otchet__otvety">
              <span className="t-caption">{t.otvety} </span>
              {zapisi.length === 0
                ? t.netOtvetov
                : zapisi.map((a, j) => (
                    <span
                      key={j}
                      className={clsx(
                        'dz2-u-otvety__otvet',
                        a.vid !== 'answer' ? 'is-format' : a.ok ? 'is-da' : 'is-net',
                      )}
                      title={a.vid === 'answer' ? undefined : t.vidZapisi[a.vid]}
                    >
                      {otvetKak(a.a)}
                      {a.vid === 'answer' ? null : <small> ({t.vidZapisi[a.vid]})</small>}
                    </span>
                  ))}
            </p>
            <p className="t-caption dz2-otvety__meta">
              {[
                z.answer_key === undefined ? t.vernyySkryt : t.vernyy(displayAnswer(z.answer_key)),
                t.popytok(z.attempts),
                z.hint_steps > 0 ? t.podskazok(z.hint_steps) : t.bezPodskazok,
                ti.minut(z.seconds),
              ].join(' · ')}
            </p>
            <details
              className="dz2-otchet__uslovie"
              onToggle={(ev) => {
                if (ev.currentTarget.open) zagruzit();
              }}
            >
              <summary>{t.uslovie}</summary>
              <UslovieBlok
                u={u}
                {...(x?.question_html === undefined ? {} : { html: x.question_html })}
                risunok={x?.risunok ?? null}
              />
            </details>
          </li>
        );
      })}
    </ol>
  );
}

/* ── Вариант ───────────────────────────────────────────────────── */

function VariantElementa({ o, e, oshibki }: { o: OtchetDz; e: OtchetElement; oshibki: boolean }) {
  const { u, zagruzit } = useUsloviya(o, e);
  const popytki = e.popytki ?? [];
  if (popytki.length === 0) return <p className="t-caption">{t.variant.pusto}</p>;
  const usl = Array.isArray(u) ? new Map(u.map((x) => [`${x.variant}|${x.position}`, x])) : null;
  return (
    <>
      <p className="t-caption">{t.variant.lead}</p>
      {popytki.map((p, n) => {
        const zadachi = zadachiVariantaPoFiltru(p, oshibki);
        return (
          <section key={p.id} className="dz2-otchet__popytka" data-popytka={p.id}>
            <h3 className="dz2-otchet__podzag">
              {t.variant.popytka(n + 1, dataRu(p.finished_at, true))}
              {p.primary === undefined || p.max === undefined
                ? ''
                : ` · ${t.variant.bally(p.primary, p.max)}`}
              {p.seconds === undefined ? '' : ` · ${sekundy(p.seconds)}`}
              {p.late === true ? ` · ${t.variant.opozdanie}` : ''}
            </h3>
            {zadachi.length === 0 ? (
              <p className="t-caption">{t.vFiltreNichego}</p>
            ) : (
              <ol className="dz2-otvety__zadachi">
                {zadachi.map((z) => {
                  const i = ishodVarianta(z);
                  const x = usl?.get(`${p.variant}|${z.position}`);
                  const fig = x?.figure === undefined ? null : razdelitSvg(x.figure).svg;
                  return (
                    <li
                      key={z.position}
                      className={clsx('dz2-otvety__zadacha dz2-otchet__zadacha', `is-${i}`)}
                      data-ishod={i}
                    >
                      <div className="dz2-otchet__stroka-zadachi">
                        <span className="dz2-otvety__nomer">
                          {t.zadacha(metka(e, z))} · {t.variant.zadanie(z.ege_no)}
                        </span>
                        <span className={`dz2-otchet__ishod dz2-otchet__ishod--${i}`}>
                          {t.ishod[i]}
                        </span>
                      </div>
                      <p className="dz2-otchet__otvety">
                        <span className="t-caption">{t.otvety} </span>
                        {z.answer === undefined ? (
                          t.netOtvetov
                        ) : (
                          <span
                            className={clsx('dz2-u-otvety__otvet', z.right ? 'is-da' : 'is-net')}
                          >
                            {otvetKak(z.answer)}
                          </span>
                        )}
                        {z.second === undefined ? null : (
                          <span
                            className={clsx(
                              'dz2-u-otvety__otvet',
                              z.second_right === true ? 'is-da' : 'is-net',
                            )}
                          >
                            {t.variant.vtoroy(otvetKak(z.second))}
                          </span>
                        )}
                      </p>
                      <p className="t-caption dz2-otvety__meta">
                        {[
                          z.key === undefined ? t.vernyySkryt : t.vernyy(displayAnswer(z.key)),
                          z.hinted === true ? t.variant.podskazka : t.bezPodskazok,
                          ti.minut(z.seconds ?? 0),
                        ].join(' · ')}
                      </p>
                      <details
                        className="dz2-otchet__uslovie"
                        onToggle={(ev) => {
                          if (ev.currentTarget.open) zagruzit();
                        }}
                      >
                        <summary>{t.uslovie}</summary>
                        <UslovieBlok
                          u={u}
                          {...(x?.statement === undefined ? {} : { html: x.statement })}
                        />
                        {fig === null ? null : (
                          <span
                            className="dz2-otchet__figura"
                            dangerouslySetInnerHTML={{ __html: fig }}
                          />
                        )}
                      </details>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </>
  );
}

/* ── Карточки ──────────────────────────────────────────────────── */

function KartyElementa({ o, e, oshibki }: { o: OtchetDz; e: OtchetElement; oshibki: boolean }) {
  const vse = e.karty ?? [];
  const karty = kartyPoFiltru(e, oshibki);
  const bez = Math.max(0, e.progress.done - vse.length);
  return (
    <>
      {bez > 0 && o.podrobno_s.kartochki !== undefined ? (
        <p className="t-caption" data-bez-podrobnostey>
          {t.karty.stariye(bez, dataRu(o.podrobno_s.kartochki))}
        </p>
      ) : null}
      {vse.length === 0 ? (
        bez > 0 ? null : (
          <p className="t-caption">{t.karty.pusto}</p>
        )
      ) : karty.length === 0 ? (
        <p className="t-caption">{t.vFiltreNichego}</p>
      ) : (
        <ul className="dz2-otchet__karty">
          {karty.map((k) => (
            <li
              key={k.card_id}
              className={clsx('dz2-otchet__karta', k.ne_znayu > 0 && 'is-neverno')}
              data-karta={k.card_id}
            >
              <span className="dz2-otchet__karta-tekst">
                {k.tekst === undefined || k.tekst === '' ? (
                  t.karty.bezTeksta
                ) : (
                  <KartaTekst text={k.tekst} />
                )}
              </span>
              <span className="t-caption">
                {[
                  k.znayu > 0 ? t.karty.znayu(k.znayu) : null,
                  k.ne_znayu > 0 ? t.karty.neZnayu(k.ne_znayu) : null,
                  k.posledniy ? t.karty.posledniyDa : t.karty.posledniyNet,
                ]
                  .filter((x): x is string => x !== null)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ── Устный счёт ───────────────────────────────────────────────── */

function UstnyyElementa({ o, e, oshibki }: { o: OtchetDz; e: OtchetElement; oshibki: boolean }) {
  const u = t.ustnyyR;
  const podhody = podhodyPoFiltru(e, oshibki);
  const bez = e.bez_podrobnostey ?? 0;
  const hudshiy = hudshiyPriyom(e);
  const priyomy = e.priyomy ?? [];
  const nazvaniePriyoma = useNazvaniyaPriyomov();
  return (
    <>
      {bez > 0 && o.podrobno_s.ustnyy !== undefined ? (
        <p className="t-caption" data-bez-podrobnostey>
          {u.bezPodrobnostey(
            e.progress.cel === 'vremya' ? u.plusSek(bez) : u.plusVerno(bez),
            dataRu(o.podrobno_s.ustnyy),
          )}
        </p>
      ) : null}
      {hudshiy === null ? null : (
        <p className="dz2-otchet__krasnoe" data-hudshiy>
          {u.hudshiy(nazvaniePriyoma(hudshiy.priyom), hudshiy.oshibok, hudshiy.vsego)}
        </p>
      )}
      {priyomy.length === 0 ? null : (
        <section>
          <h3 className="dz2-otchet__podzag">{u.priyomy}</h3>
          <ul className="dz2-otchet__priyomy">
            {priyomy.map((p) => (
              <li key={p.priyom} className={clsx(p.oshibok > 0 && 'is-neverno')}>
                <span>{nazvaniePriyoma(p.priyom)}</span>
                <span className="t-caption">{u.priyom(p.vsego, p.oshibok, vremya(p.ms))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {(e.podhody ?? []).length === 0 ? (
        bez > 0 ? null : (
          <p className="t-caption">{u.pusto}</p>
        )
      ) : (
        <section>
          <h3 className="dz2-otchet__podzag">{u.podhody}</h3>
          {podhody.length === 0 ? (
            <p className="t-caption">{t.vFiltreNichego}</p>
          ) : (
            podhody.map((p) => <PodhodOtcheta key={p.id} p={p} oshibki={oshibki} />)
          )}
        </section>
      )}
    </>
  );
}

/** Подход свёрнут; примеры грузятся при первом раскрытии. */
function PodhodOtcheta({ p, oshibki }: { p: OtchetPodhod; oshibki: boolean }) {
  const u = t.ustnyyR;
  const [primery, setPrimery] = useState<OtchetPrimer[] | 'gruzim' | 'oshibka' | null>(null);
  const otkryt = () => {
    if (primery !== null && primery !== 'oshibka') return;
    setPrimery('gruzim');
    void (async () => {
      try {
        setPrimery(await (await import('@/lib/dz2/api')).dz2OtchetPodhod(p.id));
      } catch {
        setPrimery('oshibka');
      }
    })();
  };
  const spisok = Array.isArray(primery)
    ? oshibki
      ? primery.filter((x) => !x.verno)
      : primery
    : [];
  return (
    <details
      className={clsx('dz2-otchet__podhod', p.verno < p.vsego && 'is-neverno')}
      data-podhod={p.id}
      onToggle={(ev) => {
        if (ev.currentTarget.open) otkryt();
      }}
    >
      <summary>
        <span>{u.podhod(dataRu(p.created_at, true), p.verno, p.vsego)}</span>
        <span className="t-caption">
          {u.rezhim[p.rezhim]} · {u.dlilsya(sekundy(p.sek))}
        </span>
      </summary>
      {primery === null || primery === 'gruzim' ? (
        <p className="t-caption">{t.zagruzka}</p>
      ) : primery === 'oshibka' ? (
        <p className="t-caption">{t.oshibka('unknown', false)}</p>
      ) : spisok.length === 0 ? (
        <p className="t-caption">{t.vFiltreNichego}</p>
      ) : (
        <ol className="dz2-otchet__primery">
          {spisok.map((x) => {
            const otvet = otvetPrimera(x);
            return (
              <li
                key={x.pos}
                className={clsx('dz2-otchet__primer', x.verno ? 'is-verno' : 'is-neverno')}
                data-primer={x.pos}
              >
                <span className="dz2-otchet__primer-tekst">{primerKak(x)}</span>
                <span className={clsx('dz2-u-otvety__otvet', x.verno ? 'is-da' : 'is-net')}>
                  {x.vvod === '' ? u.netVvoda : x.vvod}
                </span>
                {x.verno ? null : (
                  <span className="t-caption">
                    {otvet === null ? u.neVychislilsya : t.vernyy(otvet)}
                  </span>
                )}
                <span className="t-caption">{vremya(x.ms)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </details>
  );
}
