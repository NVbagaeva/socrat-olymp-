/**
 * Отчёт «Посмотреть подробнее» по одной ДЗ ученика: что пришло из базы
 * (dz2_otchet, миграция 20261218140000_dz2_otchet.sql) и чистые функции
 * экрана — исход задачи, сводка сверху, фильтр «только ошибки».
 * Без браузера и React: проверяется scripts/check-dz2.mjs.
 */

import type { Progress, VidElementa } from './uchenik';

export interface OtchetZapis {
  /** Как ввёл ученик. */
  a: string;
  ok: boolean;
  /** answer — ответ; format — запись не по правилам, fraction — дробь вместо десятичной. */
  vid: 'answer' | 'format' | 'fraction';
  at: string;
}

export interface OtchetZadacha {
  id: string;
  position: number;
  kind: string;
  /** Нет — ученику верный ответ ещё не положен по правилам ДЗ. */
  answer_key?: string;
  state: 'open' | 'right' | 'wrong' | 'revealed';
  attempts: number;
  hint_steps: number;
  seconds: number;
  answers?: OtchetZapis[];
  updated_at?: string;
}

export interface OtchetZadachaVarianta {
  position: number;
  ege_no: number;
  answer?: string;
  right: boolean;
  second?: string;
  second_right?: boolean;
  hinted?: boolean;
  seconds?: number;
  key?: string;
}

export interface OtchetPopytka {
  id: string;
  variant: number;
  started_at: string;
  finished_at: string;
  late?: boolean;
  primary?: number;
  max?: number;
  seconds?: number;
  tasks?: OtchetZadachaVarianta[];
}

export interface OtchetKarta {
  card_id: string;
  tekst?: string;
  znayu: number;
  ne_znayu: number;
  posledniy: boolean;
  first_at: string;
  last_at: string;
}

export interface OtchetPodhod {
  id: string;
  created_at: string;
  rezhim: 'seriya' | 'vremya';
  sek: number;
  vsego: number;
  verno: number;
  plus: number;
}

export interface OtchetPriyom {
  priyom: string;
  vsego: number;
  oshibok: number;
  /** Среднее время на пример, мс. */
  ms: number;
}

export interface OtchetPrimer {
  pos: number;
  priyom: string;
  d: string[];
  v?: string;
  expr: string;
  /** Как пример видел ученик; нет — показываем выражение. */
  tekst?: string;
  /** Ответ по счёту базы; нет — выражение не вычислилось. */
  otvet?: string;
  otvety?: string[];
  vvod: string;
  verno: boolean;
  ms: number;
}

export interface OtchetElement {
  id: string;
  position: number;
  kind: VidElementa;
  task_no?: number;
  uroven?: 'profile' | 'base';
  baza_no?: number;
  title: string;
  spec: Record<string, unknown>;
  goal_kind: 'all' | 'count' | 'streak';
  goal_n?: number;
  progress: Progress;
  completed_at?: string;
  tasks?: OtchetZadacha[];
  popytki?: OtchetPopytka[];
  karty?: OtchetKarta[];
  podhody?: OtchetPodhod[];
  priyomy?: OtchetPriyom[];
  bez_podrobnostey?: number;
}

export interface Otchet {
  id: string;
  title: string;
  kontrol: boolean;
  due_at?: string;
  publish_at?: string;
  kto: 'uchitel' | 'uchenik';
  student: string;
  name?: string;
  status: string;
  started_at?: string;
  submitted_at?: string;
  late?: boolean;
  comment?: string;
  podrobno_s: { ustnyy?: string; kartochki?: string };
  items: OtchetElement[];
}

/** Условие задачи ДЗ или варианта (dz2_otchet_usloviya). */
export interface Uslovie {
  id?: string;
  variant?: number;
  position?: number;
  question_html?: string;
  risunok?: string;
  statement?: string;
  figure?: string;
}

/* ── Исход задачи ──────────────────────────────────────────────── */

/**
 * verno — с первой попытки; ne-srazu — верно, но были неверные;
 * neverno — закрыта неверно или ответ открыт; nachato — неверные есть,
 * задача ещё открыта; ne-reshal — не бралась.
 */
export type Ishod = 'verno' | 'ne-srazu' | 'neverno' | 'nachato' | 'ne-reshal';

function otvety(z: OtchetZadacha): OtchetZapis[] {
  return (z.answers ?? []).filter((a) => a.vid === 'answer');
}

export function ishod(z: OtchetZadacha): Ishod {
  const neverno = otvety(z).some((a) => !a.ok);
  if (z.state === 'right') return neverno ? 'ne-srazu' : 'verno';
  if (z.state === 'wrong' || z.state === 'revealed') return 'neverno';
  if (neverno) return 'nachato';
  return z.attempts > 0 || z.hint_steps > 0 || (z.answers?.length ?? 0) > 0
    ? 'nachato'
    : 'ne-reshal';
}

/** Задача — с ошибкой: неверный ответ был или задача не решена верно. */
export function sOshibkoy(z: OtchetZadacha): boolean {
  const i = ishod(z);
  return i === 'ne-srazu' || i === 'neverno' || i === 'nachato';
}

export function ishodVarianta(z: OtchetZadachaVarianta): Ishod {
  if (z.answer === undefined) return 'ne-reshal';
  if (z.right) return 'verno';
  return z.second_right === true ? 'ne-srazu' : 'neverno';
}

/** Метка задачи в сводке: «2.3» — элемент 2, задача 3. */
export const metka = (e: { position: number }, z: { position: number }) =>
  `${e.position}.${z.position}`;

/* ── Сводка сверху ─────────────────────────────────────────────── */

export interface Svodka {
  /** Задачи ДЗ и последней попытки варианта. */
  zadach: number;
  verno: number;
  /** Метки задач, решённых неверно или не до конца. */
  oshibki: string[];
  /** Метки задач, решённых верно, но не с первой попытки. */
  neSrazu: string[];
  neReshal: number;
  podskazok: number;
  sekund: number;
  ustnyy: { vsego: number; verno: number } | null;
  kartochki: { vsego: number; znayu: number } | null;
}

export function svodka(o: Otchet): Svodka {
  const s: Svodka = {
    zadach: 0,
    verno: 0,
    oshibki: [],
    neSrazu: [],
    neReshal: 0,
    podskazok: 0,
    sekund: 0,
    ustnyy: null,
    kartochki: null,
  };
  for (const e of o.items) {
    for (const z of e.tasks ?? []) {
      const i = ishod(z);
      s.zadach += 1;
      s.sekund += z.seconds;
      if (z.hint_steps > 0) s.podskazok += 1;
      if (i === 'verno' || i === 'ne-srazu') s.verno += 1;
      if (i === 'ne-srazu') s.neSrazu.push(metka(e, z));
      if (i === 'neverno' || i === 'nachato') s.oshibki.push(metka(e, z));
      if (i === 'ne-reshal') s.neReshal += 1;
    }
    const p = poslednyaya(e.popytki);
    if (p !== null) {
      s.sekund += p.seconds ?? 0;
      for (const z of p.tasks ?? []) {
        const i = ishodVarianta(z);
        s.zadach += 1;
        if (i === 'verno') s.verno += 1;
        else if (i === 'ne-reshal') s.neReshal += 1;
        /* В баллы варианта идёт первый ответ: верный со второго — тоже ошибка. */
        else s.oshibki.push(metka(e, z));
      }
    }
    for (const ph of e.podhody ?? []) {
      s.ustnyy ??= { vsego: 0, verno: 0 };
      s.ustnyy.vsego += ph.vsego;
      s.ustnyy.verno += ph.verno;
      s.sekund += ph.sek;
    }
    for (const k of e.karty ?? []) {
      s.kartochki ??= { vsego: 0, znayu: 0 };
      s.kartochki.vsego += 1;
      if (k.posledniy) s.kartochki.znayu += 1;
    }
  }
  return s;
}

export function poslednyaya(p: readonly OtchetPopytka[] | undefined): OtchetPopytka | null {
  return p === undefined || p.length === 0 ? null : (p[p.length - 1] ?? null);
}

/* ── Фильтр «только ошибки» ────────────────────────────────────── */

export function zadachiPoFiltru(e: OtchetElement, oshibki: boolean): OtchetZadacha[] {
  const t = e.tasks ?? [];
  return oshibki ? t.filter(sOshibkoy) : t;
}

export function zadachiVariantaPoFiltru(
  p: OtchetPopytka,
  oshibki: boolean,
): OtchetZadachaVarianta[] {
  const t = p.tasks ?? [];
  return oshibki ? t.filter((z) => ishodVarianta(z) !== 'verno') : t;
}

export function kartyPoFiltru(e: OtchetElement, oshibki: boolean): OtchetKarta[] {
  const k = e.karty ?? [];
  return oshibki ? k.filter((x) => x.ne_znayu > 0) : k;
}

export function podhodyPoFiltru(e: OtchetElement, oshibki: boolean): OtchetPodhod[] {
  const p = e.podhody ?? [];
  return oshibki ? p.filter((x) => x.verno < x.vsego) : p;
}

/** Приём с наибольшим числом ошибок (база уже упорядочила), если ошибки есть. */
export function hudshiyPriyom(e: OtchetElement): OtchetPriyom | null {
  const p = e.priyomy?.[0];
  return p !== undefined && p.oshibok > 0 ? p : null;
}

/* ── Пример устного счёта ──────────────────────────────────────── */

/** Пример так, как видел ученик; без записи — выражение знаками сайта. */
export function primerKak(p: Pick<OtchetPrimer, 'tekst' | 'expr'>): string {
  if (p.tekst !== undefined && p.tekst !== '') return p.tekst;
  return p.expr
    .replace(/sqrt\(/g, '√(')
    .replace(/\*/g, ' · ')
    .replace(/\//g, ' : ')
    .replace(/(\d)-/g, '$1 − ')
    .replace(/\+/g, ' + ');
}

/** Верный ответ примера: корни уравнения через «; », иначе ответ базы. */
export function otvetPrimera(p: Pick<OtchetPrimer, 'otvet' | 'otvety'>): string | null {
  if (p.otvety !== undefined && p.otvety.length > 0) return p.otvety.join('; ');
  return p.otvet ?? null;
}

/* ── Когда ученику открыт свой отчёт ───────────────────────────── */

/** То же правило, что в базе (dz2_otchet_dostup): после сдачи, у контрольной — после срока. */
export function otchetUchenikuOtkryt(
  d: { status: string; kontrol: boolean; due_at?: string | undefined },
  seychas: number,
): boolean {
  if (d.status !== 'submitted' && d.status !== 'late') return false;
  return !d.kontrol || d.due_at === undefined || Date.parse(d.due_at) < seychas;
}
