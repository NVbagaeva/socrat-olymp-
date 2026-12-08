/**
 * Общие кирпичи генераторов задания 7: ключ «номер варианта»,
 * единственный верный вариант, запись подстановок.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import type { Sluchay } from '@/lib/oge/chisla';

/** Ключ «номер верного варианта»: одна цифра, как в бланке. */
export const klyuchNomera = (i: number): Klyuch => ({ tip: 'cifry', otvet: String(i + 1) });

/**
 * Номер единственного верного варианта. Ноль или два верных — ошибка
 * данных: такую задачу показывать нельзя, генератор её отбросит.
 */
export function edinstvennyy(verny: readonly boolean[], chto: string): number {
  const nomera = verny.flatMap((v, i) => (v ? [i] : []));
  if (nomera.length !== 1) {
    throw new Error(`${chto}: верных вариантов ${nomera.length}, нужен ровно один`);
  }
  return nomera[0]!;
}

/** Формула в долларах. */
export const f = (tex: string) => `$${tex}$`;

/** Число в подстановке: отрицательное — в скобках, «2-(-1)». */
export const vSkobkah = (n: number) => (n < 0 ? `(${n})` : String(n));

/** Варианты A–D. */
export const VARIANTY_ABCD = ['$A$', '$B$', '$C$', '$D$'] as const;

/**
 * Повторять генерацию, пока данные не подойдут: задача без единственного
 * верного варианта или с точкой на штрихе отбрасывается. Случайность
 * с зерном — результат тот же при том же зерне.
 */
export function poka<T>(r: Sluchay, sozdat: (r: Sluchay) => T | null, chto: string): T {
  for (let i = 0; i < 500; i += 1) {
    const d = sozdat(r);
    if (d !== null) return d;
  }
  throw new Error(`${chto}: генератор не нашёл данных за 500 попыток`);
}

/** Порядковое числительное для «третья слева». */
export const SLEVA = ['первая', 'вторая', 'третья', 'четвёртая'] as const;
export const SLEVA_CHISLO = ['первое', 'второе', 'третье', 'четвёртое'] as const;
