/**
 * Ключ задачи листа для ДЗ (GenTask.klyuch): ответ, как его знает движок
 * раздела, — числом или строкой. Нормальную запись ЕГЭ из него делает
 * выдача (lib/dz2/generator.ts); здесь только перевод числа в строку без
 * хвостов плавающей точки.
 */

import type { GenKlyuch } from './types';

/** Число ответа: 2.2500000001 → «2.25». */
export function klyuchChisla(x: number | string): GenKlyuch {
  if (typeof x === 'string') return { tip: 'chislo', otvet: x };
  return { tip: 'chislo', otvet: Number.isFinite(x) ? String(Math.round(x * 1e9) / 1e9) : '' };
}
