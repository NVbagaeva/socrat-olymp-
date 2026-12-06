/**
 * Общие кирпичи прототипов базы (№1–4): чтение параметров, подбор
 * чисел, подсказка-вопрос, шаг разбора и запись чисел в условии.
 *
 * Те же приёмы, что в №5 (lib/baza/z05/prototipy.ts) и №16
 * (lib/baza/z16/obshchee.ts), — вынесены сюда, чтобы новые разделы не
 * копировали их в каждый файл.
 */

import type { Rng } from '@/lib/veroyatnost/generator';
import { tex, zapis } from './chisla';
import type { Etap, HintStep, Params } from './types';

export type { Rng };

/** Число из параметров задачи. */
export function num(p: Params, key: string): number {
  const v = p[key];
  if (typeof v !== 'number') throw new Error(`нет числа ${key}`);
  return v;
}

/** Список чисел из параметров задачи. */
export function spisok(p: Params, key: string): number[] {
  const v = p[key];
  if (!Array.isArray(v)) throw new Error(`нет списка ${key}`);
  return v;
}

/** Элемент списка сюжетов по номеру из параметров. */
export function syuzhet<T>(spisokSyuzhetov: readonly T[], p: Params, key = 'v'): T {
  const s = spisokSyuzhetov[num(p, key)];
  if (s === undefined) throw new Error(`нет сюжета ${key}`);
  return s;
}

/** Подобрать числа: повторять, пока условие не выполнится. */
export function podobrat<T>(shag: () => T, goditsya: (x: T) => boolean): T {
  for (let i = 0; i < 2000; i += 1) {
    const x = shag();
    if (goditsya(x)) return x;
  }
  throw new Error('числа не подобрались');
}

/**
 * Подсказка-вопрос: верный вариант и отвлекающие (типичные ошибки).
 * Повторы убираются, место верного зависит от sdvig — разное у разных
 * задач, но одно и то же при пересборке.
 */
export function vopros(
  question: string,
  verno: string,
  drugie: readonly string[],
  sdvig: number,
  comment?: string,
): HintStep {
  const prochie = [...new Set(drugie)].filter((d) => d !== verno).slice(0, 2);
  const mesto = prochie.length === 0 ? 0 : Math.abs(Math.round(sdvig)) % (prochie.length + 1);
  const options = [...prochie.slice(0, mesto), verno, ...prochie.slice(mesto)];
  return { question, options, correct: mesto, ...(comment === undefined ? {} : { comment }) };
}

/** Шаг разбора. */
export const etap = (title: string, ...lines: string[]): Etap => ({ title, lines });

/**
 * Число в записи бланка по целому числу «долей»: chislo(4330, 100) →
 * «43,3». Дробь должна быть конечной.
 */
export const chislo = (m: number, n = 1): string => zapis(m, n);

/** Число в TeX: chTex(4330, 100) → «43{,}3». */
export const chTex = (m: number, n = 1): string => tex(zapis(m, n));

/**
 * Число в тексте условия: десятичная запятая, большие числа — с
 * неразрывным пробелом между классами («34 000»).
 */
export function chTekst(m: number, n = 1): string {
  const s = zapis(m, n);
  const [tseloe = '', drob] = s.replace('−', '').split(',');
  const klassy = tseloe.length > 4 ? tseloe.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : tseloe;
  return `${s.startsWith('−') ? '−' : ''}${klassy}${drob === undefined ? '' : `,${drob}`}`;
}

/** Число в TeX с разделением классов: «34\,000». */
export function chTexKl(m: number, n = 1): string {
  return chTekst(m, n)
    .replace(',', '{,}')
    .replace(/\u00a0/g, '\\,')
    .replace('−', '-');
}

/** Ответ в бланк — последняя строка разбора. */
export const otvetStroka = (otvet: string): string => `Ответ: $${tex(otvet)}$.`;

/** Сумма в рублях и копейках по копейкам: 4330 → «43 руб. 30 коп.». */
export function rubKop(kop: number): string {
  const r = Math.floor(kop / 100);
  const k = kop % 100;
  return k === 0 ? `${chTekst(r)} руб.` : `${chTekst(r)} руб. ${k} коп.`;
}
