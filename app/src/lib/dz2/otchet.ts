/**
 * Подробный отчёт по ДЗ («Посмотреть подробнее»): типы того, что отдают
 * dz2_otchet и dz2_ustnyy_primery (миграция 20261217120000_dz2_otchet.sql),
 * и чистые функции экрана — исход задачи, сводка сверху, фильтр ошибок.
 * Проверяет scripts/check-dz2.mjs.
 *
 * Читают отчёт учитель-владелец ДЗ и сам ученик после сдачи
 * (контрольную — после срока). Ученику верный ответ приходит только
 * тогда, когда его разрешает настройка ДЗ.
 */

import type { Progress, SostoyanieZadachi, StatusUchenika, VidElementa, ZapisOtveta } from './uchenik';

export interface ZadachaOtcheta {
  id: string;
  position: number;
  kind: string;
  task_ref: string;
  question_html: string;
  risunok?: string;
  /** Верный ответ; ученику — только если можно по настройке ДЗ. */
  answer_key?: string;
  state: SostoyanieZadachi;
  attempts: number;
  hint_steps: number;
  seconds: number;
  /** Все попытки по порядку (база хранит первые 20). */
  answers?: ZapisOtveta[];
  updated_at?: string;
}

export interface ZadachaVarianta {
  position: number;
  ege_no: number;
  points: number;
  statement: string;
  answer?: string;
  right: boolean;
  second?: string;
  second_right?: boolean;
  hinted: boolean;
  seconds: number;
  key: string;
}

export interface PopytkaVarianta {
  id: string;
  variant: number;
  started_at: string;
  finished_at?: string;
  late: boolean;
  primary?: number;
  max?: number;
  seconds?: number;
  tasks?: ZadachaVarianta[];
}

export interface KartochkaOtcheta {
  card_id: string;
  znayu: boolean;
  raz: number;
  oshibok: number;
  last_at: string;
}

export interface PodhodOtcheta {
  id: string;
  created_at: string;
  rezhim: 'seriya' | 'vremya';
  uroven: 1 | 2 | 3;
  sek: number;
  verno: number;
  vsego: number;
}

export interface PriyomOtcheta {
  priyom: string;
  vsego: number;
  oshibok: number;
}

export interface UstnyyOtcheta {
  podhody: PodhodOtcheta[];
  /** Сводка по приёмам, худший — первым. */
  priyomy: PriyomOtcheta[];
  /** Засчитано подходами, у которых подробностей нет (до сохранения примеров). */
  bez_podrobnostey: number;
}

export interface PrimerOtcheta {
  pos: number;
  priyom: string;
  d: string[];
  v?: string;
  expr: string;
  /** Верный ответ, посчитанный базой; у двух корней — «x1;x2». */
  otvet?: string;
  vvod: string;
  verno: boolean;
  ms: number;
}

export interface ElementOtcheta {
  id: string;
  position: number;
  kind: VidElementa;
  task_no: number | null;
  uroven?: 'profile' | 'base';
  baza_no?: number | null;
  title: string;
  spec?: Record<string, unknown>;
  goal_kind: 'all' | 'count' | 'streak';
  goal_n?: number | null;
  progress: Progress;
  completed_at?: string;
  tasks?: ZadachaOtcheta[];
  variant?: PopytkaVarianta[];
  kartochki?: KartochkaOtcheta[];
  ustnyy?: UstnyyOtcheta;
}

export interface Otchet {
  id: string;
  title: string;
  rol: 'uchitel' | 'uchenik';
  kontrol: boolean;
  due_at?: string;
  hints_allowed: boolean;
  attempts_limit?: number;
  solutions_when: 'instant' | 'after_due' | 'never';
  status: StatusUchenika;
  submitted_at?: string;
  started_at?: string;
  uchenik: { id: string; name?: string };
  items: ElementOtcheta[];
}

/* ── Исход задачи ──────────────────────────────────────────────── */

export type Isxod = 'verno' | 'verno-ne-srazu' | 'neverno' | 'pokazano' | 'v-rabote' | 'ne-reshal';

/** Что вышло с задачей: верно (сразу или нет), неверно, ответ показан, начата, не решал. */
export function isxod(z: ZadachaOtcheta): Isxod {
  if (z.state === 'right') return z.attempts > 1 ? 'verno-ne-srazu' : 'verno';
  if (z.state === 'wrong') return 'neverno';
  if (z.state === 'revealed') return 'pokazano';
  const tronuta = z.attempts > 0 || z.hint_steps > 0 || (z.answers?.length ?? 0) > 0;
  return tronuta ? 'v-rabote' : 'ne-reshal';
}

/** Ошибка — то, что учителю надо разобрать: неверно, показан ответ, неверные попытки без итога. */
export function oshibka(i: Isxod): boolean {
  return i === 'neverno' || i === 'pokazano' || i === 'v-rabote';
}

/** Исход задачи варианта по попытке. */
export function isxodVarianta(t: ZadachaVarianta): Isxod {
  if (t.answer === undefined) return 'ne-reshal';
  if (t.right) return 'verno';
  if (t.second_right === true) return 'verno-ne-srazu';
  return 'neverno';
}

/** Номер задачи в отчёте: «элемент.задача» — «2.3». */
export const nomerZadachi = (e: { position: number }, pos: number): string => `${e.position}.${pos}`;

/** Якорь задачи на странице. */
export const yakorZadachi = (e: { position: number }, pos: number): string => `z-${e.position}-${pos}`;

/** Последняя завершённая попытка варианта — по ней сводка. */
export function poslednyayaPopytka(p: readonly PopytkaVarianta[] | undefined): PopytkaVarianta | null {
  const gotovye = (p ?? []).filter((x) => x.finished_at !== undefined && x.tasks !== undefined);
  return gotovye[gotovye.length - 1] ?? null;
}

/* ── Сводка сверху ─────────────────────────────────────────────── */

export interface Svodka {
  /** Задач с ответом (опорные, тренажёр, последняя попытка варианта). */
  vsego: number;
  verno: number;
  /** Номера ошибок по порядку. */
  oshibki: { nomer: string; yakor: string }[];
  /** В скольких задачах брал подсказки. */
  sPodskazkoy: number;
  /** Не решал. */
  neReshal: number;
  sekund: number;
}

export function svodka(o: Otchet): Svodka {
  const s: Svodka = { vsego: 0, verno: 0, oshibki: [], sPodskazkoy: 0, neReshal: 0, sekund: 0 };
  for (const e of o.items) {
    for (const z of e.tasks ?? []) {
      const i = isxod(z);
      s.vsego += 1;
      if (i === 'verno' || i === 'verno-ne-srazu') s.verno += 1;
      if (oshibka(i)) s.oshibki.push({ nomer: nomerZadachi(e, z.position), yakor: yakorZadachi(e, z.position) });
      if (i === 'ne-reshal') s.neReshal += 1;
      if (z.hint_steps > 0) s.sPodskazkoy += 1;
      s.sekund += z.seconds;
    }
    const p = poslednyayaPopytka(e.variant);
    for (const t of p?.tasks ?? []) {
      const i = isxodVarianta(t);
      s.vsego += 1;
      if (i === 'verno' || i === 'verno-ne-srazu') s.verno += 1;
      else if (i === 'neverno') s.oshibki.push({ nomer: nomerZadachi(e, t.position), yakor: yakorZadachi(e, t.position) });
      else s.neReshal += 1;
      if (t.hinted) s.sPodskazkoy += 1;
      s.sekund += t.seconds;
    }
    for (const ph of e.ustnyy?.podhody ?? []) s.sekund += ph.sek;
  }
  return s;
}

/** Ошибки в элементе есть — для фильтра «Только ошибки». */
export function estOshibki(e: ElementOtcheta): boolean {
  if ((e.tasks ?? []).some((z) => oshibka(isxod(z)))) return true;
  if ((poslednyayaPopytka(e.variant)?.tasks ?? []).some((t) => isxodVarianta(t) === 'neverno')) return true;
  if ((e.kartochki ?? []).some((k) => !k.znayu || k.oshibok > 0)) return true;
  return (e.ustnyy?.podhody ?? []).some((p) => p.verno < p.vsego);
}

/* ── Устный счёт ───────────────────────────────────────────────── */

/** Сколько примеров подхода показать сразу: длинный подход — первые 100, ошибки — все. */
export const SRAZU_PRIMEROV = 100;

export function primeryDlyaPokaza(
  primery: readonly PrimerOtcheta[],
  tolkoOshibki: boolean,
  vse: boolean,
): { pokazat: PrimerOtcheta[]; skryto: number } {
  const list = tolkoOshibki ? primery.filter((p) => !p.verno) : [...primery];
  if (vse || list.length <= SRAZU_PRIMEROV) return { pokazat: list, skryto: 0 };
  return { pokazat: list.slice(0, SRAZU_PRIMEROV), skryto: list.length - SRAZU_PRIMEROV };
}

/** Ввод ученика для показа: корни «2;-3» — «2; −3» делает экран, здесь — список. */
export const chastiVvoda = (v: string): string[] => v.split(';').filter((x) => x !== '');

/** Ученику подробный отчёт открыт: ДЗ сдано, у контрольной со сроком — срок прошёл (как dz2_otchet_dostup). */
export function otchetUchenikuOtkryt(
  d: { status: StatusUchenika; kontrol: boolean; due_at?: string },
  now: number,
): boolean {
  if (d.status !== 'submitted' && d.status !== 'late') return false;
  return !d.kontrol || d.due_at === undefined || Date.parse(d.due_at) <= now;
}
