/**
 * Расчёты сюжета «Шины» — в целых сотых долях миллиметра, чтобы 0,1 + 0,2
 * не превращалось в 0,30000000000000004:
 *   H = B · p / 100 мм   → B · p сотых;
 *   d = 25,4 · R мм      → 2540 · R сотых;
 *   D = 2H + d           → 2 · B · p + 2540 · R сотых.
 * Пробег за оборот — длина окружности πD: отношение пробегов равно
 * отношению диаметров, π сокращается.
 */

import { chislo } from '@/lib/oge/chisla';
import type { Model, Shina } from './tipy';

/** Миллиметров в дюйме — так в условии ФИПИ. */
export const DYUYM = 25.4;

/** Высота боковины, сотые мм. */
export const vysotaS = (s: Shina) => s.b * s.p;
/** Диаметр диска, сотые мм. */
export const diskS = (s: Pick<Shina, 'd'>) => 2540 * s.d;
/** Диаметр колеса, сотые мм. */
export const diametrS = (s: Shina) => 2 * vysotaS(s) + diskS(s);

/** Сотые мм → мм. */
export const mm = (sotye: number) => sotye / 100;

/** Доля p % как множитель: 60 → «0,6», 45 → «0,45». */
export const dolya = (p: number) => chislo(p / 100);

/**
 * Формула TeX, которую не тронет lib/oge/matem.ts: matem берёт в доллары
 * каждое число, перед которым нет буквы, цифры или запятой, — и внутри
 * готовой формулы тоже. Первая цифра числа уходит в \mathrm (вид тот же),
 * перед ней оказывается буква, и matem число пропускает.
 */
export function zashchita(tex: string): string {
  return tex.replace(/(?<![\p{L}\d,])(\d)/gu, '\\mathrm$1');
}

/** Формула для текста вопроса и разбора: `$…$`, защищённая от matem. */
export const f = (tex: string) => `$${zashchita(tex)}$`;

/**
 * Выкладка целиком одной формулой: «H = 195 · 0,6 = 117» → $H = 195 \cdot 0{,}6 = 117$.
 * Буквы в ней — курсивом, как в задачнике, а не текстом рядом с числами.
 */
export function vyr(s: string): string {
  return f(
    s
      .replace(/·/g, '\\cdot ')
      .replace(/−/g, '-')
      .replace(/≈/g, '\\approx ')
      .replace(/,(?=\d)/g, '{,}'),
  );
}

/** Маркировка строкой: «195/60 R16». */
export const markirovkaTekst = (s: Shina) => `${s.b}/${s.p} R${s.d}`;

/** Маркировка для текста с формулами: набирается KaTeX целиком. */
export const markirovka = (s: Shina) => f(`${s.b}/${s.p}\\ \\mathrm{R}${s.d}`);

/** Текст без TeX — для JSON-LD и подписей: «$\mathrm195/…$» → «195/…». */
export function bezTex(s: string): string {
  return s.replace(/\$([^$]*)\$/g, (_, t: string) =>
    t
      .replace(/\\mathrm\{([^}]*)\}/g, '$1')
      .replace(/\\mathrm/g, '')
      .replace(/\\ /g, ' ')
      .replace(/\\cdot/g, '·')
      .replace(/[{}]/g, ''),
  );
}

/** Все шины из таблицы разрешённых размеров модели. */
export function razreshennye(m: Model): Shina[] {
  const out: Shina[] = [];
  for (const r of m.stroki) {
    r.profili.forEach((ps, i) => {
      for (const p of ps) out.push({ b: r.b, p, d: m.diski[i]! });
    });
  }
  return out;
}

/** Ширины, разрешённые для диска d (по возрастанию). */
export function shirinyDlyaDiska(m: Model, d: number): number[] {
  const i = m.diski.indexOf(d);
  if (i < 0) return [];
  return m.stroki.filter((r) => (r.profili[i] ?? []).length > 0).map((r) => r.b);
}

/** Одна и та же шина. */
export const odna = (a: Shina, b: Shina) => a.b === b.b && a.p === b.p && a.d === b.d;
