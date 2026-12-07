/**
 * Главы теории задания 19 «Задачи на числа и их свойства»: глава
 * «Как оформить решение на полный балл» и по главе на каждый из 12
 * методов. Задачи всех глав проверены перебором (pnpm test:zadanie20).
 */

import { GLAVA_M01 } from './m01';
import { GLAVA_M02 } from './m02';
import { GLAVA_M03 } from './m03';
import { GLAVA_M04 } from './m04';
import { GLAVA_M05 } from './m05';
import { GLAVA_M06 } from './m06';
import { GLAVA_M07 } from './m07';
import { GLAVA_M08 } from './m08';
import { GLAVA_M09 } from './m09';
import { GLAVA_M10 } from './m10';
import { GLAVA_M11 } from './m11';
import { GLAVA_M12 } from './m12';
import { GLAVA_OFORMLENIE } from './oformlenie';
import type { Glava20, Zadacha20 } from './tipy';

export { METODY_20 } from './metody';

export const GLAVY_20: Glava20[] = [
  GLAVA_OFORMLENIE,
  GLAVA_M01,
  GLAVA_M02,
  GLAVA_M03,
  GLAVA_M04,
  GLAVA_M05,
  GLAVA_M06,
  GLAVA_M07,
  GLAVA_M08,
  GLAVA_M09,
  GLAVA_M10,
  GLAVA_M11,
  GLAVA_M12,
];

/** Глава метода по номеру. */
export function glavaMetoda20(metod: number): Glava20 | undefined {
  return GLAVY_20.find((g) => g.metod === metod);
}

/** Все задачи тренажёра (без разборов глав) — банк тренажёра и генератора. */
export function zadachiTrenazhera20(): Zadacha20[] {
  return GLAVY_20.flatMap((g) => g.zadachi);
}

/** Задача по id — из разборов и тренажёра. */
export function zadacha20(id: string): Zadacha20 | undefined {
  for (const g of GLAVY_20) {
    if (g.razbor.id === id) return g.razbor;
    const z = g.zadachi.find((x) => x.id === id);
    if (z !== undefined) return z;
  }
  return undefined;
}

export * from './tipy';
