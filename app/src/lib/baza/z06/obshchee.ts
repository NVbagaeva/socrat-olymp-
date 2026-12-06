/**
 * База, №6: общее для прототипов — таблица условия (HTML, ячейки
 * набираются KaTeX на сборке), запись чисел и разбор «сравнить варианты
 * и выбрать наименьший (наибольший)».
 */

import { typeset } from '@/lib/tex';
import { zapis } from '../chisla';
import { chTekst, chTexKl, etap, otvetStroka, vopros } from '../kirpichi';
import type { Etap, HintStep } from '../types';

/** Число в тексте условия и таблицы: «12 895», «1,5». */
export const ch = (m: number, n = 1): string => chTekst(m, n);
/** Число в TeX: «12\,895», «1{,}5». */
export const cht = (m: number, n = 1): string => chTexKl(m, n);
/** Запись бланка. */
export const bl = (m: number, n = 1): string => zapis(m, n);

/**
 * Таблица условия: шапка и строки. Первый столбец — по левому краю,
 * остальные — по центру; в ячейках можно $…$.
 */
export function tabl(
  shapka: readonly string[],
  stroki: readonly (readonly string[])[],
  podpis?: string,
): string {
  const th = shapka.map((s) => `<th>${typeset(s)}</th>`).join('');
  const tr = stroki
    .map((r) => `<tr>${r.map((c) => `<td>${typeset(c)}</td>`).join('')}</tr>`)
    .join('');
  const cap = podpis === undefined ? '' : `<caption>${podpis}</caption>`;
  return `<table class="baza-sootv baza-tabl6">${cap}<thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}

/** Время «чч:мм» по минутам от полуночи (по модулю суток). */
export function vremya(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Длительность «9 ч 54 мин». */
export function dlit(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

/** Все подмножества номеров 0..n−1 (битовые маски). */
export function podmnozhestva(n: number): number[][] {
  const vse: number[][] = [];
  for (let mask = 1; mask < 1 << n; mask += 1) {
    vse.push(Array.from({ length: n }, (_, i) => i).filter((i) => (mask >> i) & 1));
  }
  return vse;
}

/** Все перестановки цифр набора — для ответа «какой-нибудь один набор». */
export function vsePerestanovki(nabor: string): string[] {
  if (nabor.length <= 1) return [nabor];
  return [...nabor].flatMap((c, i) =>
    vsePerestanovki(nabor.slice(0, i) + nabor.slice(i + 1)).map((r) => c + r),
  );
}

/** Вариант для сравнения: название, расчёт в TeX и значение m/n. */
export interface Variant {
  kto: string;
  /** Выкладка без $: «9 \cdot 1700 + 8 \cdot 240 = 17\,220». */
  raschet: string;
  m: number;
  n?: number;
}

const znach = (v: Variant): number => v.m / (v.n ?? 1);

/**
 * Сравнить варианты и выбрать наименьший (наибольший): этапы разбора и
 * подсказки. Ответ — значение выбранного варианта.
 */
export function sravnit(
  varianty: readonly Variant[],
  naim: boolean,
  o: { zagolovok: string; vopros1: string; vopros2: string; comment: string; sdvig: number },
): { otvet: string; etapy: Etap[]; hints: HintStep[]; luchshiy: Variant } {
  const luchshiy = varianty.reduce((a, b) =>
    (naim ? znach(b) < znach(a) : znach(b) > znach(a)) ? b : a,
  );
  const otvet = bl(luchshiy.m, luchshiy.n ?? 1);
  const pervyy = varianty[0] ?? luchshiy;
  const drugieZnach = varianty.slice(1).map((v) => `$${cht(v.m, v.n ?? 1)}$`);
  return {
    otvet,
    luchshiy,
    etapy: [
      etap(
        o.zagolovok,
        ...varianty.map(
          (v) => `${v.kto.charAt(0).toUpperCase()}${v.kto.slice(1)}: $${v.raschet}$.`,
        ),
      ),
      etap(
        naim ? 'Выбираем наименьшее' : 'Выбираем наибольшее',
        `${naim ? 'Меньше' : 'Больше'} всего — ${luchshiy.kto}: $${cht(luchshiy.m, luchshiy.n ?? 1)}$.`,
        otvetStroka(otvet),
      ),
    ],
    hints: [
      vopros(
        o.vopros1,
        `$${cht(pervyy.m, pervyy.n ?? 1)}$`,
        [...drugieZnach, `$${cht(pervyy.m * 2, pervyy.n ?? 1)}$`],
        o.sdvig,
        o.comment,
      ),
      vopros(
        o.vopros2,
        luchshiy.kto,
        varianty.map((v) => v.kto),
        o.sdvig + 1,
        naim
          ? 'Сравни посчитанные суммы и возьми наименьшую.'
          : 'Сравни посчитанные значения и возьми наибольшее.',
      ),
    ],
  };
}
