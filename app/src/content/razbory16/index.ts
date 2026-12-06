/**
 * Разборы заданий тренировочных работ №16 — по файлу на главу, ключ —
 * id задания из content/teoriya16.ts.
 *
 * Разбор устроен как решение опорной задачи (Razbor16): шаги до схемы
 * (ОДЗ расписывается подробно: «5^x−1≠0 ⇔ 5^x≠5^0 ⇔ x≠0»),
 * затем схема метода интервалов mi (стандартный вид, нули числителя
 * совокупностью и знаменателя отдельно, прямая, знак справа двумя
 * способами, «!» у чётных степеней, итоговое разложение со знаком над
 * прямой со знаками, ответ с общей прямой при ОДЗ). Одинаковые скобки
 * сокращаются через систему с условиями (1), (2) — поле sokrashcheno.
 * Без схемы — только шаги; ответ показывается из задания.
 *
 * Схему и ответ сверяет scripts/check-zadanie16.mjs.
 */

import type { Razbor16 } from '@/content/teoriya16';
import { RAZBORY_OSNOVY } from './osnovy';
import { RAZBORY_LINEYNYE } from './lineynye';
import { RAZBORY_KVADRATICHNYE } from './kvadratichnye';
import { RAZBORY_INTERVALY } from './intervaly';
import { RAZBORY_DROBNYE } from './drobnye';
import { RAZBORY_SISTEMY } from './sistemy';
import { RAZBORY_IRRACIONALNYE } from './irracionalnye';
import { RAZBORY_ZAMENA_MNOZHITELYA } from './zamena-mnozhitelya';
import { RAZBORY_POKAZATELNYE } from './pokazatelnye';
import { RAZBORY_LOGARIFMICHESKIE } from './logarifmicheskie';
import { RAZBORY_KOMBINIROVANNYE } from './kombinirovannye';

export const RAZBORY_16: Readonly<Record<string, Razbor16>> = {
  ...RAZBORY_OSNOVY,
  ...RAZBORY_LINEYNYE,
  ...RAZBORY_KVADRATICHNYE,
  ...RAZBORY_INTERVALY,
  ...RAZBORY_DROBNYE,
  ...RAZBORY_SISTEMY,
  ...RAZBORY_IRRACIONALNYE,
  ...RAZBORY_ZAMENA_MNOZHITELYA,
  ...RAZBORY_POKAZATELNYE,
  ...RAZBORY_LOGARIFMICHESKIE,
  ...RAZBORY_KOMBINIROVANNYE,
};

/** Разбор задания работы по id; нет — undefined. */
export function razbor16(id: string): Razbor16 | undefined {
  return RAZBORY_16[id];
}
