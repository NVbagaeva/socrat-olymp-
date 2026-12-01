'use client';

/**
 * Журнал класса по датам — как классный журнал: строки — ученики, столбцы —
 * дни периода (больше месяца — недели с понедельника). В клетке — сколько
 * задач ученик решил, цвет — доля верных (та же шкала, что у карты по
 * заданиям). Нажатие на клетку открывает, что ученик решал в этот день
 * (неделю): лента задач со ссылками на каждую. Справа — итоги за период.
 * Имена закреплены слева, таблица на телефоне прокручивается вбок.
 */

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { Modal } from '@/components/ui';
import { PROGRESS } from '@/content/progressUchitel';
import type { DenKlassa, KlassUchenik, ZadachaView } from '@/lib/zhurnal/api';
import { progressUchenikHref, progressZadachaHref } from '@/lib/zhurnal/links';
import { sdvig, stupen, vremya, zadach } from '@/lib/zhurnal/vid';
import { errorCode, zhurnalApi } from './common';
import { Lenta } from './Lenta';

const t = PROGRESS.klass;

/** До скольких дней столбец — день; дальше — неделя. */
const DNEY_PO_DNYAM = 31;

const MESYACY = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];
const MESYACY_ZAG = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];
const DNI_NEDELI = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

interface Stolbets {
  /** Первый и последний день (включительно), ГГГГ-ММ-ДД. */
  from: string;
  to: string;
  /** Подпись в шапке: число дня или «2.12». */
  podpis: string;
  /** День недели под числом (только по дням). */
  den?: string;
  vykhodnoy: boolean;
  /** Месяц первого дня: группа в верхней строке шапки. */
  mesyac: number;
  /** Для подсказки и окна: «28 ноя» или «2–8 дек». */
  nazvanie: string;
}

function utc(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function plus(day: string, n: number): string {
  return sdvig(day, -n);
}

export function stolbtsy(from: string, to: string): Stolbets[] {
  const dney = Math.round((utc(to).getTime() - utc(from).getTime()) / 86400000) + 1;
  const out: Stolbets[] = [];
  if (dney <= DNEY_PO_DNYAM) {
    for (let i = 0; i < dney; i += 1) {
      const day = plus(from, i);
      const d = utc(day);
      const wd = d.getUTCDay();
      out.push({
        from: day,
        to: day,
        podpis: String(d.getUTCDate()),
        den: DNI_NEDELI[wd],
        vykhodnoy: wd === 0 || wd === 6,
        mesyac: d.getUTCMonth(),
        nazvanie: `${d.getUTCDate()} ${MESYACY[d.getUTCMonth()]}`,
      });
    }
    return out;
  }
  /* Недели с понедельника; первая и последняя обрезаны периодом. */
  let start = from;
  while (start <= to) {
    const d = utc(start);
    const doVoskr = (7 - d.getUTCDay()) % 7;
    const end = plus(start, doVoskr) > to ? to : plus(start, doVoskr);
    const e = utc(end);
    out.push({
      from: start,
      to: end,
      podpis: `${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
      vykhodnoy: false,
      mesyac: d.getUTCMonth(),
      nazvanie:
        start === end
          ? `${d.getUTCDate()} ${MESYACY[d.getUTCMonth()]}`
          : `${d.getUTCDate()}${d.getUTCMonth() === e.getUTCMonth() ? '' : ` ${MESYACY[d.getUTCMonth()]}`}–${e.getUTCDate()} ${MESYACY[e.getUTCMonth()]}`,
    });
    start = plus(end, 1);
  }
  return out;
}

interface Kletka {
  solved: number;
  right: number;
  active_ms: number;
}

const PUSTO: Kletka = { solved: 0, right: 0, active_ms: 0 };

function summa(a: Kletka, b: Kletka): Kletka {
  return {
    solved: a.solved + b.solved,
    right: a.right + b.right,
    active_ms: a.active_ms + b.active_ms,
  };
}

const protsent = (k: Kletka) => (k.solved === 0 ? null : Math.round((100 * k.right) / k.solved));

interface Otkryto {
  uchenik: KlassUchenik;
  st: Stolbets;
  k: Kletka;
}

export function ZhurnalDaty({
  classId,
  ucheniki,
  dni,
  from,
  to,
  taskNo,
  segodnya,
}: {
  classId: string;
  ucheniki: readonly KlassUchenik[];
  dni: readonly DenKlassa[];
  from: string;
  to: string;
  taskNo: number | null;
  /** Сегодня по Москве: столбец подсвечен. */
  segodnya: string;
}) {
  const st = useMemo(() => stolbtsy(from, to), [from, to]);
  const poDnyam = st.length > 0 && st.every((s) => s.from === s.to);
  /* Ученик → столбец → клетка; по дням — прямо по дню. */
  const kletki = useMemo(() => {
    const m = new Map<string, Kletka[]>();
    const indeks = new Map<string, number>();
    st.forEach((s, i) => {
      for (let d = s.from; d <= s.to; d = plus(d, 1)) indeks.set(d, i);
    });
    for (const d of dni) {
      const i = indeks.get(d.day);
      if (i === undefined) continue;
      const ryad = m.get(d.id) ?? st.map(() => PUSTO);
      ryad[i] = summa(ryad[i] ?? PUSTO, d);
      m.set(d.id, ryad);
    }
    return m;
  }, [dni, st]);
  const [otkryto, setOtkryto] = useState<Otkryto | null>(null);
  /* Как бумажный журнал, открытый на последней странице: сразу видны
     последние дни и итоги; раньше — прокруткой влево. */
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current;
    if (el !== null) el.scrollLeft = el.scrollWidth;
  }, [st]);

  /* Шапка: месяцы над числами. */
  const mesyacy: { mesyac: number; n: number }[] = [];
  for (const s of st) {
    const last = mesyacy.at(-1);
    if (last !== undefined && last.mesyac === s.mesyac) last.n += 1;
    else mesyacy.push({ mesyac: s.mesyac, n: 1 });
  }

  return (
    <>
      {poDnyam ? null : <p className="t-caption pu-lead">{t.nedeli}</p>}
      {/* Телефон: карточка на ученика — итоги и дни с решениями, без прокрутки. */}
      <ul className="pu-mkarty">
        {ucheniki.map((u) => {
          const ryad = kletki.get(u.id) ?? st.map(() => PUSTO);
          const itog = ryad.reduce(summa, PUSTO);
          const p = protsent(itog);
          const aktivnye = st
            .map((s, i) => ({ s, k: ryad[i] ?? PUSTO }))
            .filter((x) => x.k.solved > 0)
            .reverse();
          return (
            <li key={u.id} className="pu-obzor__u">
              <Link className="pu-obzor__imya" href={progressUchenikHref(u.id, classId)}>
                {u.name}
              </Link>
              <dl className="pu-obzor__chisla">
                <div>
                  <dt>Решено</dt>
                  <dd>{itog.solved}</dd>
                </div>
                <div>
                  <dt>Верно</dt>
                  <dd>{p === null ? '—' : `${p} %`}</dd>
                </div>
                <div>
                  <dt>Время</dt>
                  <dd>{itog.solved === 0 ? '—' : vremya(itog.active_ms)}</dd>
                </div>
              </dl>
              {aktivnye.length === 0 ? (
                <span className="t-caption muted">За период ничего не решал.</span>
              ) : (
                <div className="pu-mkarty__dni">
                  {aktivnye.map(({ s, k }) => (
                    <button
                      key={s.from}
                      type="button"
                      className={clsx(
                        'pu-mkarty__den',
                        `pu-cell--${stupen(k.right, k.solved)}`,
                        k.solved < 3 && 'pu-cell--malo',
                      )}
                      onClick={() => setOtkryto({ uchenik: u, st: s, k })}
                    >
                      {s.nazvanie}: {k.solved}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="pu-karta-wrap pu-zh-wrap" ref={wrap}>
        <table className="pu-zh">
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="pu-zh__imya">
                {t.uchenik}
              </th>
              {mesyacy.map((m, i) => (
                <th
                  key={`${m.mesyac}-${i}`}
                  scope="colgroup"
                  colSpan={m.n}
                  className="pu-zh__mesyac"
                >
                  <span className="pu-zh__mesyac-tekst">{MESYACY_ZAG[m.mesyac]}</span>
                </th>
              ))}
              <th scope="col" rowSpan={2} className="pu-zh__itog pu-zh__itog--pervyy">
                {t.itogo}
              </th>
              <th scope="col" rowSpan={2} className="pu-zh__itog">
                {t.verno}
              </th>
              <th scope="col" rowSpan={2} className="pu-zh__itog">
                {t.vremya}
              </th>
              <th scope="col" rowSpan={2} className="pu-zh__itog">
                {t.dney}
              </th>
            </tr>
            <tr>
              {st.map((s) => (
                <th
                  key={s.from}
                  scope="col"
                  className={clsx(
                    'pu-zh__den',
                    s.vykhodnoy && 'is-vykhodnoy',
                    segodnya >= s.from && segodnya <= s.to && 'is-segodnya',
                  )}
                  title={s.nazvanie}
                >
                  <span className="pu-zh__chislo">{s.podpis}</span>
                  {s.den === undefined ? null : <span className="pu-zh__nedelya">{s.den}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ucheniki.map((u) => {
              const ryad = kletki.get(u.id) ?? st.map(() => PUSTO);
              const itog = ryad.reduce(summa, PUSTO);
              const p = protsent(itog);
              return (
                <tr key={u.id}>
                  <th scope="row" className="pu-zh__imya">
                    <Link href={progressUchenikHref(u.id, classId)}>{u.name}</Link>
                  </th>
                  {st.map((s, i) => {
                    const k = ryad[i] ?? PUSTO;
                    const pk = protsent(k);
                    const podpis = t.kletka(u.name, s.nazvanie, k.solved, pk, vremya(k.active_ms));
                    return (
                      <td
                        key={s.from}
                        className={clsx(
                          'pu-zh__kletka',
                          s.vykhodnoy && 'is-vykhodnoy',
                          segodnya >= s.from && segodnya <= s.to && 'is-segodnya',
                        )}
                      >
                        {k.solved === 0 ? (
                          <span className="pu-zh__net" title={podpis} aria-label={podpis}>
                            ·
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={clsx(
                              'pu-zh__otmetka',
                              `pu-cell--${stupen(k.right, k.solved)}`,
                              k.solved < 3 && 'pu-cell--malo',
                            )}
                            title={podpis}
                            aria-label={podpis}
                            onClick={() => setOtkryto({ uchenik: u, st: s, k })}
                          >
                            {k.solved}
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td className="pu-zh__itog pu-zh__itog--pervyy">{itog.solved}</td>
                  <td
                    className={clsx(
                      'pu-zh__itog',
                      p !== null && `pu-zh__p pu-zh__p--${stupen(itog.right, itog.solved)}`,
                    )}
                  >
                    {p === null ? '—' : `${p}%`}
                  </td>
                  <td className="pu-zh__itog">
                    {itog.solved === 0 ? '—' : vremya(itog.active_ms)}
                  </td>
                  <td className="pu-zh__itog">{ryad.filter((k) => k.solved > 0).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="pu-legenda t-caption">
        {(['slabo', 'sredne', 'khorosho', 'otlichno'] as const).map((k, i) => (
          <span key={k}>
            <i className={`pu-cell pu-cell--${i + 1}`} aria-hidden /> {t.legenda[k]}
          </span>
        ))}
      </p>
      {otkryto === null ? null : (
        <OknoDnya
          classId={classId}
          otkryto={otkryto}
          taskNo={taskNo}
          onClose={() => setOtkryto(null)}
        />
      )}
    </>
  );
}

/** Что ученик решал в этот день (неделю): лента задач со ссылками. */
function OknoDnya({
  classId,
  otkryto,
  taskNo,
  onClose,
}: {
  classId: string;
  otkryto: Otkryto;
  taskNo: number | null;
  onClose: () => void;
}) {
  const { uchenik, st, k } = otkryto;
  const [zadachi, setZadachi] = useState<ZadachaView[] | null>(null);
  const [oshibka, setOshibka] = useState(false);
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const api = await zhurnalApi();
        const got = await api.uchitelLenta(uchenik.id, { from: st.from, to: st.to, taskNo });
        if (alive) setZadachi(got);
      } catch (e) {
        if (alive && errorCode(e) !== 'aborted') setOshibka(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [uchenik.id, st.from, st.to, taskNo]);
  return (
    <Modal
      open
      onClose={onClose}
      title={t.den.zagolovok(uchenik.name, st.nazvanie)}
      description={t.den.itog(zadach(k.solved), protsent(k), vremya(k.active_ms))}
      footer={
        <Link
          className="btn btn--secondary btn--sm"
          href={progressUchenikHref(uchenik.id, classId)}
        >
          {t.den.podrobnee}
        </Link>
      }
    >
      {oshibka ? (
        <p>{PROGRESS.oshibka}</p>
      ) : zadachi === null ? (
        <p className="pu-zagruzka">{t.den.zagruzka}</p>
      ) : (
        <Lenta
          zadachi={zadachi}
          href={(z) => progressZadachaHref(uchenik.id, z.id)}
          bezDney={st.from === st.to}
        />
      )}
    </Modal>
  );
}
