'use client';

/**
 * /admin/polzovateli/ — все зарегистрированные и их последний заход.
 * Права решает база (admin_polzovateli — только администратор).
 * На широком экране — таблица, на узком — карточки.
 */

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar, Badge, Button, EmptyState, Input, Select } from '@/components/ui';
import type { BadgeTone } from '@/components/ui';
import { POLZOVATELI as T } from '@/content/polzovateli';
import { AUTH_HREF } from '@/lib/auth/config';
import { initialsOf, useSessionUser } from '@/lib/auth/session';
import {
  adminPolzovateli,
  PolzovateliError,
  type Polzovatel,
  type PolzovatelRol,
} from '@/lib/polzovateli/api';
import './polzovateli.css';

type Sost =
  | { vid: 'gruzim' }
  | { vid: 'gotovo'; spisok: Polzovatel[] }
  | { vid: 'ne_admin' }
  | { vid: 'oshibka' };

type Kolonka = 'imya' | 'rol' | 'zaregistrirovan' | 'posledniy';
type Poryadok = { po: Kolonka; vniz: boolean };

const STRANICA = 50;
const DEN = 24 * 60 * 60 * 1000;
const ZONA = 'Europe/Moscow';

const ROL_TON: Record<PolzovatelRol, BadgeTone> = {
  admin: 'warning',
  tutor: 'info',
  student: 'success',
};

/* ── Даты по Москве ───────────────────────────────────────────── */

const dataFmt = new Intl.DateTimeFormat('ru-RU', {
  timeZone: ZONA,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const polnayaFmt = new Intl.DateTimeFormat('ru-RU', {
  timeZone: ZONA,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
const vremyaFmt = new Intl.DateTimeFormat('ru-RU', {
  timeZone: ZONA,
  hour: '2-digit',
  minute: '2-digit',
});
const denFmt = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }); // ГГГГ-ММ-ДД

/** Номер календарного дня по Москве — чтобы «сегодня» и «вчера» были честными. */
const nomerDnya = (d: Date) => Math.round(Date.parse(denFmt.format(d)) / DEN);

function skolko(n: number, odin: string, dva: string, pyat: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `${n} ${odin}`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${dva}`;
  return `${n} ${pyat}`;
}

/** «сегодня в 14:20», «вчера в 9:05», «3 дня назад», «2 мес. назад». */
function kogda(iso: string, seychas: Date): string {
  const d = new Date(iso);
  const dney = nomerDnya(seychas) - nomerDnya(d);
  if (dney <= 0) {
    const minut = Math.floor((seychas.getTime() - d.getTime()) / 60000);
    if (minut < 1) return 'только что';
    if (minut < 60) return `${skolko(minut, 'минуту', 'минуты', 'минут')} назад`;
    return `сегодня в ${vremyaFmt.format(d)}`;
  }
  if (dney === 1) return `вчера в ${vremyaFmt.format(d)}`;
  if (dney < 7) return `${skolko(dney, 'день', 'дня', 'дней')} назад`;
  if (dney < 30) return `${skolko(Math.floor(dney / 7), 'неделю', 'недели', 'недель')} назад`;
  if (dney < 365) return `${Math.floor(dney / 30)} мес. назад`;
  return dataFmt.format(d);
}

type Aktivnost = 'svezh' | 'nedavno' | 'davno' | 'nikogda';

function aktivnost(p: Polzovatel, seychas: number): Aktivnost {
  if (!p.posledniy_zahod) return 'nikogda';
  const proshlo = seychas - Date.parse(p.posledniy_zahod);
  if (proshlo <= DEN) return 'svezh';
  if (proshlo <= 7 * DEN) return 'nedavno';
  return 'davno';
}

const vremya = (iso?: string) => (iso ? Date.parse(iso) : -Infinity);

function sravnit(a: Polzovatel, b: Polzovatel, po: Kolonka): number {
  switch (po) {
    case 'imya':
      return a.imya.localeCompare(b.imya, 'ru');
    case 'rol':
      return T.rol[a.rol].localeCompare(T.rol[b.rol], 'ru');
    case 'zaregistrirovan':
      return vremya(a.zaregistrirovan) - vremya(b.zaregistrirovan);
    case 'posledniy':
      return vremya(a.posledniy_zahod) - vremya(b.posledniy_zahod);
  }
}

/* ── CSV ──────────────────────────────────────────────────────── */

function skachatCsv(spisok: Polzovatel[]) {
  const pole = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const stroki = [
    ['Имя', 'Почта', 'Роль', 'Класс', 'Регистрация', 'Последний заход', 'Почта подтверждена'],
    ...spisok.map((p) => [
      p.imya,
      p.email,
      T.rol[p.rol],
      p.klass ? String(p.klass) : '',
      polnayaFmt.format(new Date(p.zaregistrirovan)),
      p.posledniy_zahod ? polnayaFmt.format(new Date(p.posledniy_zahod)) : '',
      p.pochta_podtverzhdena ? 'да' : 'нет',
    ]),
  ];
  // BOM — чтобы Excel открыл кириллицу без вопросов.
  const csv = '﻿' + stroki.map((s) => s.map(pole).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `polzovateli-${denFmt.format(new Date())}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ── Экран ────────────────────────────────────────────────────── */

export function AdminPolzovateli() {
  const user = useSessionUser();
  const [sost, setSost] = useState<Sost>({ vid: 'gruzim' });

  const zagruzit = useCallback(() => {
    adminPolzovateli()
      .then((spisok) => setSost({ vid: 'gotovo', spisok }))
      .catch((e: unknown) =>
        setSost({
          vid: e instanceof PolzovateliError && e.code === 'tolko_admin' ? 'ne_admin' : 'oshibka',
        }),
      );
  }, []);
  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId !== null) zagruzit();
  }, [userId, zagruzit]);

  if (user === null) {
    return (
      <EmptyState
        title={T.title}
        description={T.neAdmin}
        action={
          <Link className="btn btn--primary" href={AUTH_HREF.voyti}>
            {T.voyti}
          </Link>
        }
      />
    );
  }
  if (sost.vid === 'gruzim') return <Zagruzka />;
  if (sost.vid === 'ne_admin') return <EmptyState title={T.title} description={T.neAdmin} />;
  if (sost.vid === 'oshibka') {
    return (
      <EmptyState
        title={T.title}
        description={T.oshibka}
        action={
          <Button
            onClick={() => {
              setSost({ vid: 'gruzim' });
              zagruzit();
            }}
          >
            {T.povtorit}
          </Button>
        }
      />
    );
  }
  return <Spisok spisok={sost.spisok} />;
}

function Zagruzka() {
  return (
    <section className="plz" aria-busy="true">
      <div className="plz__shapka">
        <h1 className="plz__h">{T.title}</h1>
        <p className="plz__lead">{T.lead}</p>
      </div>
      <div className="plz__skelet" />
      <div className="plz__skelet plz__skelet--vysokiy" />
    </section>
  );
}

function Spisok({ spisok }: { spisok: Polzovatel[] }) {
  const [poisk, setPoisk] = useState('');
  const [rol, setRol] = useState<PolzovatelRol | ''>('');
  const [poryadok, setPoryadok] = useState<Poryadok>({ po: 'posledniy', vniz: true });
  const [pokazano, setPokazano] = useState(STRANICA);
  const seychas = useMemo(() => new Date(), []);

  const svodka = useMemo(() => {
    const t = seychas.getTime();
    const segodnya = nomerDnya(seychas);
    let novyh = 0;
    let dnya = 0;
    let nedeli = 0;
    let mesyaca = 0;
    let nikogda = 0;
    for (const p of spisok) {
      if (t - Date.parse(p.zaregistrirovan) <= 7 * DEN) novyh++;
      if (!p.posledniy_zahod) {
        nikogda++;
        continue;
      }
      const d = new Date(p.posledniy_zahod);
      const proshlo = t - d.getTime();
      if (nomerDnya(d) === segodnya) dnya++;
      if (proshlo <= 7 * DEN) nedeli++;
      if (proshlo <= 30 * DEN) mesyaca++;
    }
    return { novyh, dnya, nedeli, mesyaca, nikogda };
  }, [spisok, seychas]);

  const otobrany = useMemo(() => {
    const q = poisk.trim().toLowerCase();
    const r = spisok.filter(
      (p) =>
        (rol === '' || p.rol === rol) &&
        (q === '' || p.imya.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)),
    );
    const znak = poryadok.vniz ? -1 : 1;
    return r.sort(
      (a, b) => znak * sravnit(a, b, poryadok.po) || a.imya.localeCompare(b.imya, 'ru'),
    );
  }, [spisok, poisk, rol, poryadok]);

  const vidno = otobrany.slice(0, pokazano);
  const ostalos = otobrany.length - vidno.length;

  const sortirovat = (po: Kolonka) =>
    setPoryadok((x) =>
      x.po === po ? { po, vniz: !x.vniz } : { po, vniz: po !== 'imya' && po !== 'rol' },
    );

  const zagolovok = (po: Kolonka) => {
    const aktivna = poryadok.po === po;
    return (
      <th
        key={po}
        scope="col"
        aria-sort={aktivna ? (poryadok.vniz ? 'descending' : 'ascending') : 'none'}
      >
        <button type="button" className="plz__sort" onClick={() => sortirovat(po)}>
          {T.kolonki[po]}
          <span className="plz__strelka" aria-hidden="true">
            {aktivna ? (poryadok.vniz ? '↓' : '↑') : '↕'}
          </span>
        </button>
      </th>
    );
  };

  return (
    <section className="plz" data-testid="admin-polzovateli-ekran">
      <div className="plz__shapka">
        <div>
          <h1 className="plz__h">{T.title}</h1>
          <p className="plz__lead">{T.lead}</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => skachatCsv(otobrany)}
          disabled={otobrany.length === 0}
        >
          {T.csv}
        </Button>
      </div>

      <dl className="plz__svodka">
        <div className="plz__stat">
          <dt>{T.svodka.vsego}</dt>
          <dd>{spisok.length}</dd>
        </div>
        <div className="plz__stat">
          <dt>{T.svodka.novyh}</dt>
          <dd>{svodka.novyh}</dd>
        </div>
        <div className="plz__stat">
          <dt>{T.svodka.nikogda}</dt>
          <dd>{svodka.nikogda}</dd>
        </div>
        <div className="plz__stat">
          <dt>{T.svodka.segodnya}</dt>
          <dd>{svodka.dnya}</dd>
        </div>
        <div className="plz__stat">
          <dt>{T.svodka.nedelya}</dt>
          <dd>{svodka.nedeli}</dd>
        </div>
        <div className="plz__stat">
          <dt>{T.svodka.mesyac}</dt>
          <dd>{svodka.mesyaca}</dd>
        </div>
      </dl>

      {spisok.length === 0 ? (
        <p className="plz__pusto">{T.pusto}</p>
      ) : (
        <>
          <div className="plz__filtry">
            <Input
              type="search"
              className="plz__poisk"
              placeholder={T.poisk}
              aria-label={T.poisk}
              value={poisk}
              onChange={(e) => {
                setPoisk(e.target.value);
                setPokazano(STRANICA);
              }}
            />
            <Select
              aria-label={T.kolonki.rol}
              value={rol}
              onChange={(e) => {
                setRol(e.target.value as PolzovatelRol | '');
                setPokazano(STRANICA);
              }}
            >
              <option value="">{T.vseRoli}</option>
              {(Object.keys(T.rol) as PolzovatelRol[]).map((r) => (
                <option key={r} value={r}>
                  {T.rol[r]}
                </option>
              ))}
            </Select>
          </div>

          {otobrany.length === 0 ? (
            <p className="plz__pusto">{T.nichegoNeNashlos}</p>
          ) : (
            <div className="plz__tablica-obertka">
              <table className="plz__tablica" data-testid="polzovateli-tablica">
                <thead>
                  <tr>
                    {zagolovok('imya')}
                    {zagolovok('rol')}
                    {zagolovok('zaregistrirovan')}
                    {zagolovok('posledniy')}
                  </tr>
                </thead>
                <tbody>
                  {vidno.map((p) => (
                    <Stroka key={p.id} p={p} seychas={seychas} />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="plz__niz">
            <span className="plz__schet">{T.nashlos(vidno.length, otobrany.length)}</span>
            {ostalos > 0 ? (
              <Button variant="secondary" onClick={() => setPokazano((n) => n + STRANICA)}>
                {T.pokazatEshche(Math.min(ostalos, STRANICA))}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </section>
  );
}

function Stroka({ p, seychas }: { p: Polzovatel; seychas: Date }) {
  const akt = aktivnost(p, seychas.getTime());
  return (
    <tr className="plz__stroka">
      <td>
        <div className="plz__kto">
          <Avatar initials={initialsOf({ name: p.imya, email: p.email })} size="sm" />
          <span className="plz__kto-tekst">
            <span className="plz__imya">{p.imya}</span>
            <span className="plz__pochta">
              {p.email}
              {!p.pochta_podtverzhdena ? (
                <span className="plz__nepodtv"> · {T.pochtaNePodtverzhdena}</span>
              ) : null}
            </span>
          </span>
        </div>
      </td>
      <td className="plz__rol" data-label={T.kolonki.rol}>
        <Badge tone={ROL_TON[p.rol]}>{T.rol[p.rol]}</Badge>
        {p.klass ? <span className="plz__klass">{T.klass(p.klass)}</span> : null}
      </td>
      <td className="plz__data" data-label={T.kolonki.zaregistrirovan}>
        <time dateTime={p.zaregistrirovan} title={polnayaFmt.format(new Date(p.zaregistrirovan))}>
          {dataFmt.format(new Date(p.zaregistrirovan))}
        </time>
      </td>
      <td className="plz__data" data-label={T.kolonki.posledniy}>
        <span className={`plz__tochka plz__tochka--${akt}`} aria-hidden="true" />
        {p.posledniy_zahod ? (
          <time dateTime={p.posledniy_zahod} title={polnayaFmt.format(new Date(p.posledniy_zahod))}>
            {kogda(p.posledniy_zahod, seychas)}
          </time>
        ) : (
          <span className="plz__nikogda">{T.nikogda}</span>
        )}
      </td>
    </tr>
  );
}
