/**
 * Номер и балл задания на экранах варианта. У профиля — по действующей
 * структуре экзамена (struktura.ts, bally.ts), у базы — номер задания
 * базы и 1 балл (VariantTask.nomer).
 */

import { BALLY } from '@/content/variantOnline/bally';
import { podpis1 } from './struktura';
import type { EgeNo } from './types';

interface ZadanieNomer {
  egeNumber: EgeNo;
  nomer?: number;
}

export function nomerZadaniya(t: ZadanieNomer): string {
  return t.nomer === undefined ? podpis1(t.egeNumber) : String(t.nomer);
}

export function ballZadaniya(t: ZadanieNomer): number {
  return t.nomer === undefined ? BALLY[t.egeNumber] : 1;
}

/** Задания базы (номера и баллы — свои). */
export function etoBaza(tasks: readonly ZadanieNomer[]): boolean {
  return tasks.some((t) => t.nomer !== undefined);
}
