/**
 * Базовая математика в ДЗ: задачи банка базы — те же, что в тренажёре и
 * в «Собрать вариант» базы (lib/variant/baza/sborka.ts). У ключа — тип
 * ответа (число, цифры, номера, любое из списка): база сверяет ответ по
 * нему (dz2_sverit_tip). Номер задания базы уходит в запрос как
 * baza_no, раздела профиля у элемента нет.
 */

import type { VariantSet, VariantTask } from '@/lib/variant/types';
import { klyuchDz, type ElementKorziny, type ZadachaDz } from './model';
import { razborZadachi } from './zadachi';

/** Уровень задач базы для журнала и итогов: все — первый. */
const UROVEN_BAZY = 1;

/** Задача варианта или тренажёра базы → задача ДЗ. null — нет ключа. */
export function zadachaDzBazy(t: VariantTask, ref: string, sNomerom: boolean): ZadachaDz | null {
  if (t.klyuch === undefined) return null;
  const k = klyuchDz(t.klyuch);
  if (k === null) return null;
  const nomer = t.nomer ?? t.egeNumber;
  return {
    kind: t.prototypeId.slice(0, 64),
    task_ref: ref.slice(0, 120),
    question_html: sNomerom ? `<p class="dz2-nomer-ege">№${nomer}</p>${t.statement}` : t.statement,
    level: UROVEN_BAZY,
    ...k,
    ...razborZadachi(t.solutionStudent, t.hints),
  };
}

/**
 * Запас тренажёра базы: прототипы (типы тренажёра) по кругу, задачи не
 * повторяются. Seed — свой у ученика при «индивидуальных числах».
 */
export async function sobratZapasBazy(
  no: number,
  tipy: readonly string[],
  skolko: number,
  seed: string,
): Promise<ZadachaDz[]> {
  const { zadachaZapasaBazy } = await import('@/lib/variant/baza/sborka');
  const out: ZadachaDz[] = [];
  const uzhe = new Set<string>();
  let pusto = 0;
  for (let shag = 0; out.length < skolko && pusto < tipy.length * 3 && tipy.length > 0; shag += 1) {
    const proto = tipy[shag % tipy.length] as string;
    const t = await zadachaZapasaBazy(no, proto, `${seed}|${shag}`, uzhe).catch(() => null);
    const z = t === null ? null : zadachaDzBazy(t, t.taskId, false);
    if (t === null || z === null || uzhe.has(t.taskId)) {
      pusto += 1;
      continue;
    }
    pusto = 0;
    uzhe.add(t.taskId);
    out.push(z);
  }
  if (out.length === 0) throw new Error('pusto');
  return out;
}

/** Элемент корзины из варианта базы (номер с 1). Null — нечего выдать. */
export function elementIzVariantaBazy(
  set: VariantSet,
  nomer: number,
  nazvanie: string,
): ElementKorziny | null {
  const v = set.variants[nomer - 1];
  if (v === undefined) return null;
  const tasks = v.tasks
    .map((t) => zadachaDzBazy(t, `v${nomer}.${t.nomer ?? t.egeNumber}:${t.taskId}`, true))
    .filter((z): z is ZadachaDz => z !== null);
  if (tasks.length === 0) return null;
  return {
    key: `variant:${set.code}:${nomer}`,
    vid: 'opornye',
    task_no: 0,
    uroven: 'base',
    title: nazvanie,
    spec: { variant: set.code, nomer },
    tasks,
  };
}
