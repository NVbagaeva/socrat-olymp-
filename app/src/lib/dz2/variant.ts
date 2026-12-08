/**
 * Вариант из «Собрать вариант» → элемент корзины ДЗ.
 *
 * Выдача работ-вариантов через базу (variant_works) в браузере пока не
 * подключена, поэтому вариант идёт в ДЗ набором задач с ответами — тем же
 * видом элемента, что блок опорных: база сверяет каждый ответ, ученик
 * решает задачи по очереди в экране ДЗ. Номер раздела элемента —
 * раздел первой задачи, который подключён к выдаче (база проверяет
 * раздел у каждого элемента).
 */

import { razdelNomera } from '@/content/struktura';
import type { VariantSet } from '@/lib/variant/types';
import { elementIzVariantaBazy } from './baza';
import { DZ2_RAZDELY } from './config';
import { normalnayaZapis, type ElementKorziny, type ZadachaDz } from './model';
import { razborZadachi, sChertezhom } from './zadachi';

function hranenie(ege: number): number | null {
  try {
    return razdelNomera(ege).hranenie;
  } catch {
    return null;
  }
}

/** Элемент корзины из варианта партии (номер с 1). Null — нечего выдать. */
export function elementIzVarianta(set: VariantSet, nomer: number, nazvanie: string): ElementKorziny | null {
  if (set.uroven === 'base') return elementIzVariantaBazy(set, nomer, nazvanie);
  const v = set.variants[nomer - 1];
  if (v === undefined) return null;
  const tasks: ZadachaDz[] = [];
  const razdely: number[] = [];
  for (const t of v.tasks) {
    const answer = normalnayaZapis(String(t.answer));
    if (answer === null) continue;
    const h = hranenie(t.egeNumber);
    if (h !== null) razdely.push(h);
    tasks.push({
      kind: t.prototypeId.slice(0, 64),
      task_ref: `v${nomer}.${t.egeNumber}:${t.taskId}`.slice(0, 120),
      question_html: sChertezhom(`<p class="dz2-nomer-ege">№${t.egeNumber}</p>${t.statement}`, t.figure?.svg ?? null),
      level: 2,
      answer,
      /* Решения у задач варианта в ДЗ не было и нет (разбор варианта —
         своим экраном); сохраняются только подсказки-вопросы для
         «Работы над ошибками» после сдачи. */
      ...razborZadachi(null, t.hints),
    });
  }
  if (tasks.length === 0) return null;
  const taskNo = razdely.find((r) => DZ2_RAZDELY.includes(r)) ?? DZ2_RAZDELY[0] ?? razdely[0] ?? 1;
  return {
    key: `variant:${set.code}:${nomer}`,
    vid: 'opornye',
    task_no: taskNo,
    title: nazvanie,
    spec: { variant: set.code, nomer },
    tasks,
  };
}
