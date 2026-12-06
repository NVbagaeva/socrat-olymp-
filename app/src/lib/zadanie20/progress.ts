'use client';

/**
 * Прогресс задания 19 «Задачи на числа»: пункты задач тренажёра и глав
 * (исход пункта: «20.<id задачи>.<буква>») и опорные задачи. Synced: со
 * входом — ещё и в аккаунте (lib/progressImport/registry.ts).
 */

import { createProgressStore } from '@/lib/progressStore';

export const TRENAZHER20_KEY = 'budetege:zadanie-20:trenazher:v1';
export const LOG20_KEY = 'budetege:zadanie-20:log:v1';
export const OPORNYE20_KEY = 'budetege:zadanie-20:opornye:v1';

export const trenazher20 = createProgressStore(TRENAZHER20_KEY, LOG20_KEY);
export const opornye20 = createProgressStore(OPORNYE20_KEY);

/** Идентификатор пункта для прогресса. */
export const punktId20 = (zadacha: string, bukva: string) => `20.${zadacha}.${bukva}`;

/** Тип задачи в журнале попыток — главный метод задачи: «m01» … «m12». */
export function kind20(metod: number): string {
  return `m${String(metod).padStart(2, '0')}`;
}
