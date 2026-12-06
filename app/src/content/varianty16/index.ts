/**
 * Варианты заданий тренировочных работ №16: к каждому заданию — десять
 * неравенств того же вида с другими числами. Файл на главу, ключ — id
 * задания из content/teoriya16.ts; id варианта — «<id>-v<k>».
 *
 * Варианты идут в пул генератора (источник «из работ»): на листе
 * учителя у них — ответ. Ответ, вид условия (знак, логарифмы, корни,
 * модули, дроби, системы) и непохожесть вариантов друг на друга
 * сверяет scripts/check-zadanie16.mjs.
 */

import type { Analog16 } from '@/content/teoriya16';
import { VARIANTY_OSNOVY } from './osnovy';
import { VARIANTY_LINEYNYE } from './lineynye';
import { VARIANTY_KVADRATICHNYE } from './kvadratichnye';
import { VARIANTY_INTERVALY } from './intervaly';
import { VARIANTY_DROBNYE } from './drobnye';
import { VARIANTY_SISTEMY } from './sistemy';
import { VARIANTY_IRRACIONALNYE } from './irracionalnye';
import { VARIANTY_ZAMENA_MNOZHITELYA } from './zamena-mnozhitelya';
import { VARIANTY_POKAZATELNYE } from './pokazatelnye';
import { VARIANTY_LOGARIFMICHESKIE } from './logarifmicheskie';
import { VARIANTY_KOMBINIROVANNYE } from './kombinirovannye';

export const VARIANTY_16: Readonly<Record<string, readonly Analog16[]>> = {
  ...VARIANTY_OSNOVY,
  ...VARIANTY_LINEYNYE,
  ...VARIANTY_KVADRATICHNYE,
  ...VARIANTY_INTERVALY,
  ...VARIANTY_DROBNYE,
  ...VARIANTY_SISTEMY,
  ...VARIANTY_IRRACIONALNYE,
  ...VARIANTY_ZAMENA_MNOZHITELYA,
  ...VARIANTY_POKAZATELNYE,
  ...VARIANTY_LOGARIFMICHESKIE,
  ...VARIANTY_KOMBINIROVANNYE,
};

/** Варианты задания работы по id; нет — пустой список. */
export function varianty16(id: string): readonly Analog16[] {
  return VARIANTY_16[id] ?? [];
}
