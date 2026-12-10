/**
 * Ответ задачи листа для ДЗ — помощники движков (GenTask.klyuch,
 * GenTask.voprosy). Движок отдаёт значение, из которого сам набирает
 * ответ листа; проверку нормальной записи делает lib/dz2/generator.ts.
 */

import type { GenKlyuch, GenVopros } from './types';

/** Ключ-число: 4.5, «4,5», «−3». */
export function klyuchChisla(x: number | string): GenKlyuch {
  return { tip: 'chislo', otvet: String(x) };
}

/** Подсказки решателя раздела (HintLike) — в задачу листа; пусто — без поля. */
export function voprosyIz(
  hints: readonly { question: string; options: readonly string[]; correct: number; comment?: string | null }[] | undefined,
): { voprosy?: GenVopros[] } {
  const v = (hints ?? []).filter((h) => h.options.length > 1 && h.correct >= 0 && h.correct < h.options.length);
  if (v.length === 0) return {};
  return {
    voprosy: v.map((h) => ({
      question: h.question,
      options: [...h.options],
      correct: h.correct,
      ...(h.comment === undefined || h.comment === null || h.comment === '' ? {} : { comment: h.comment }),
    })),
  };
}
