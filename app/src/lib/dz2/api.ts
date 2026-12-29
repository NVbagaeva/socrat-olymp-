'use client';

/**
 * Новая выдача ДЗ — вызовы функций базы (docs/kabinet-dz2.md). Модуль
 * грузится динамически: в первую загрузку страниц SDK не попадает.
 */

import { getClient } from '@/lib/auth/client';
import type { HintStep } from '@/lib/variant/types';
import type { Itogi, OtvetUchenika } from './itogi';
import type { DomashkaUchenika, ItogProverki, MoyaDomashka, Progress, ShagRazbora } from './uchenik';

import { htmlDz, otkrytKopiyu, otkrytReshenie } from './obyom';
export { podgotovitDz } from './obyom';

export class Dz2Error extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const supabase = await getClient();
  const { data, error, status } = await supabase.rpc(name, args);
  if (status === 413) throw new Dz2Error('dz_size', 'dz_size');
  if (error !== null) {
    const message = error.message ?? 'unknown';
    /* Код PostgREST (PGRST301 — истёк вход) — в текст: его различает lib/dz2/oshibka.ts. */
    const kodPostgrest = typeof error.code === 'string' && error.code.startsWith('PGRST') ? ` [${error.code}]` : '';
    throw new Dz2Error(/^([a-z_0-9]+)/.exec(message)?.[1] ?? 'unknown', message + kodPostgrest);
  }
  return data as T;
}

export interface Dz2Kratko {
  id: string;
  title: string;
  status: 'draft' | 'template' | 'published' | 'closed';
  publish_at?: string;
  due_at?: string;
  created_at: string;
  items: number;
  recipients: number;
  submitted: number;
}

export interface Dz2Polnoe {
  id: string;
  title: string;
  note: string | null;
  status: Dz2Kratko['status'];
  publish_at: string | null;
  due_at: string | null;
  after_due: 'late_ok' | 'closed';
  hints_allowed: boolean;
  attempts_limit: 1 | 2 | 3 | null;
  solutions_when: 'instant' | 'after_due' | 'never';
  individual: boolean;
  kontrol: boolean;
}

export interface Dz2ElementStroka {
  id: string;
  position: number;
  kind: string;
  task_no: number;
  title: string;
  spec: Record<string, unknown>;
  goal_kind: 'all' | 'count' | 'streak';
  goal_n: number | null;
  variant_work_id: string | null;
}

export const dz2Save = (p: Record<string, unknown>) => rpc<string>('dz2_save', { p });
export const dz2Publish = (id: string) => rpc<{ id: string; recipients: number }>('dz2_publish', { p_id: id });
export const dz2Copy = (id: string, status: 'draft' | 'template' = 'draft') =>
  rpc<string>('dz2_copy', { p_id: id, p_status: status });
export const dz2Delete = (id: string) => rpc<null>('dz2_delete', { p_id: id });
export const dz2Edit = (id: string, p: Record<string, unknown>) => rpc<null>('dz2_edit', { p_id: id, p });
export const dz2Spisok = () => rpc<Dz2Kratko[]>('dz2_spisok', {});
export const dz2SaveChernovik = (id: string, p: Record<string, unknown>) =>
  rpc<null>('dz2_chernovik', { p_id: id, p });

/** Рабочая копия мастера в черновике (учитель читает свои строки). */
export async function dz2ProchestChernovik(id: string): Promise<{
  dz: Dz2Polnoe;
  chernovik: Record<string, unknown> | null;
}> {
  const supabase = await getClient();
  const r = await supabase
    .from('homework2')
    .select('id, title, note, status, publish_at, due_at, after_due, hints_allowed, attempts_limit, solutions_when, individual, kontrol, chernovik')
    .eq('id', id)
    .single();
  if (r.error !== null) throw new Dz2Error('not_found', r.error.message);
  const { chernovik, ...dz } = r.data as Dz2Polnoe & { chernovik: Record<string, unknown> | null };
  return { dz, chernovik: await otkrytKopiyu(chernovik) };
}

/** Черновик целиком: строка ДЗ, цели и элементы (учитель читает свои строки). */
export async function dz2Chernovik(id: string): Promise<{
  dz: Dz2Polnoe;
  targets: { class_id: string | null; student_id: string | null }[];
  items: Dz2ElementStroka[];
}> {
  const supabase = await getClient();
  const [dz, targets, items] = await Promise.all([
    supabase.from('homework2').select('id, title, note, status, publish_at, due_at, after_due, hints_allowed, attempts_limit, solutions_when, individual, kontrol').eq('id', id).single(),
    supabase.from('homework2_targets').select('class_id, student_id').eq('homework_id', id),
    supabase.from('homework2_items').select('id, position, kind, task_no, title, spec, goal_kind, goal_n, variant_work_id').eq('homework_id', id).order('position'),
  ]);
  if (dz.error !== null) throw new Dz2Error('not_found', dz.error.message);
  return {
    dz: dz.data as Dz2Polnoe,
    targets: (targets.data ?? []) as { class_id: string | null; student_id: string | null }[],
    items: (items.data ?? []) as Dz2ElementStroka[],
  };
}

/* ── Ученик (PR 2в): только функции, ключей не читает ───────────── */

export const dz2Moi = () => rpc<MoyaDomashka[]>('dz2_moi', {});
export async function dz2Open(id: string) {
  const dz = await rpc<DomashkaUchenika>('dz2_open', { p_id: id });
  for (const item of dz.items) {
    for (const task of item.tasks ?? []) {
      task.question_html = await htmlDz(task.question_html);
      await otkrytReshenie(task.solution);
    }
  }
  return dz;
}

export async function dz2Check(task: string, answer: string, seconds: number) {
  const result = await rpc<ItogProverki>('dz2_check', {
    p_task: task, p_answer: answer, p_seconds: Math.max(0, Math.round(seconds)),
  });
  if ('solution' in result) await otkrytReshenie(result.solution);
  return result;
}

export async function dz2Hint(task: string, step: number) {
  const result = await rpc<{ step: ShagRazbora | null }>('dz2_hint', { p_task: task, p_step: step });
  if (result.step) result.step.chto = await htmlDz(result.step.chto);
  return result;
}

export const dz2Mark = (item: string, done: number) => rpc<Progress>('dz2_mark', { p_item: item, p_done: done });
/** Подход устного счёта закончен: база прибавит верные или секунды. */
export const dz2Ustnyy = (item: string, verno: number, sek: number) =>
  rpc<Progress>('dz2_ustnyy', { p_item: item, p_verno: verno, p_sek: sek });
/** Подсказки-вопросы к ошибке после сдачи; null — у задачи их нет. */
export const dz2Voprosy = (task: string) =>
  rpc<{ voprosy: HintStep[] | null }>('dz2_voprosy', { p_task: task });
export const dz2Submit = (id: string) => rpc<{ status: 'submitted' | 'late' }>('dz2_submit', { p_id: id });

/* ── Учитель: итоги ДЗ (PR 2г) ──────────────────────────────────── */

export const dz2Itogi = (id: string) => rpc<Itogi>('dz2_itogi', { p_id: id });
export async function dz2Otvety(id: string, student: string) {
  const rows = await rpc<OtvetUchenika[]>('dz2_otvety', { p_id: id, p_student: student });
  for (const row of rows) row.question_html = await htmlDz(row.question_html);
  return rows;
}

export const dz2Vernut = (id: string, student: string, comment: string) =>
  rpc<null>('dz2_vernut', { p_id: id, p_student: student, p_comment: comment });
export const dz2Comment = (id: string, student: string, comment: string) =>
  rpc<null>('dz2_comment', { p_id: id, p_student: student, p_comment: comment });

/** Состав ДЗ для списка учителя: вариант ли это и какие разделы внутри.
 *  Одним запросом по строкам homework2_items (учитель читает свои). */
export interface Dz2Sostav {
  variant: boolean;
  razdely: number[];
}
export async function dz2SostavSpiska(ids: string[]): Promise<Record<string, Dz2Sostav>> {
  const out: Record<string, Dz2Sostav> = {};
  if (ids.length === 0) return out;
  const supabase = await getClient();
  const r = await supabase.from('homework2_items').select('homework_id, kind, task_no, spec').in('homework_id', ids);
  if (r.error !== null) throw new Dz2Error('unknown', r.error.message);
  for (const row of r.data as { homework_id: string; kind: string; task_no: number | null; spec: Record<string, unknown> | null }[]) {
    const s = (out[row.homework_id] ??= { variant: false, razdely: [] });
    if (row.kind === 'variant' || (row.spec !== null && row.spec.variant !== undefined)) s.variant = true;
    /* Элементы базы и устный счёт — без раздела профиля. */
    else if (row.task_no !== null && !s.razdely.includes(row.task_no)) s.razdely.push(row.task_no);
  }
  for (const s of Object.values(out)) s.razdely.sort((a, b) => a - b);
  return out;
}
