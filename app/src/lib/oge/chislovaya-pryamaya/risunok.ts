/**
 * Рисунки задания 7: координатные прямые из данных задачи.
 *
 * Положения точек на рисунке — числа с плавающей запятой: они нужны
 * только экрану. Ответ считается по точным данным (drob.ts), а здесь
 * точка лишь ставится туда, где её прочтёт ученик: не ближе 0,15
 * деления к штриху, если вопрос этого требует (это проверяет генератор
 * и тест).
 */

import type { Podpis, Pryamaya, Shtrikh, Tochka } from './tipy';

/** Подпись-число: «−1» с типографским минусом, «0,1» с запятой. */
export function podpisChisla(n: number | string): Podpis {
  const s = typeof n === 'number' ? String(n) : n;
  return { vid: 'chislo', s: s.replace('-', '−').replace('.', ',') };
}

/** Штрихи целых чисел от a до b; подписаны те, что в списке (или все). */
export function celyeShtrikhi(
  a: number,
  b: number,
  podpisany: readonly number[] | 'vse',
): Shtrikh[] {
  const res: Shtrikh[] = [];
  for (let k = a; k <= b; k += 1) {
    const s: Shtrikh = { x: k };
    if (podpisany === 'vse' || podpisany.includes(k)) s.podpis = podpisChisla(k);
    res.push(s);
  }
  return res;
}

/** Точка-переменная (a, m, n…): курсив. */
export const bukva = (x: number, imya: string, gde: Tochka['gde'] = 'niz'): Tochka => ({
  x,
  imya,
  kursiv: true,
  gde,
});

/** Точка A, B, C, D: прямой шрифт, подпись над осью. */
export const tochkaABCD = (x: number, imya: string): Tochka => ({
  x,
  imya,
  kursiv: false,
  gde: 'verh',
});

export const BUKVY_TOCHEK = ['A', 'B', 'C', 'D'] as const;

/**
 * Прямая без делений: точки по порядку значений. Положение — наполовину
 * по рангу, наполовину по значению: порядок точек всегда верный, а
 * близкие числа не сливаются в одну точку (у ФИПИ рисунок такой же —
 * без масштаба, важен только порядок).
 */
export function poPoryadku(znacheniya: readonly number[]): number[] {
  const min = Math.min(...znacheniya);
  const max = Math.max(...znacheniya);
  const rangi = znacheniya.map((v) => znacheniya.filter((u) => u < v).length);
  const n = znacheniya.length;
  return znacheniya.map((v, i) => {
    const poRangu = rangi[i]! / (n - 1);
    const poZnach = max === min ? poRangu : (v - min) / (max - min);
    return 0.55 * poRangu + 0.45 * poZnach;
  });
}

/** Прямая без делений с точками в долях [0; 1]: поля по краям. */
export function pryamayaBezShtrikhov(tochki: readonly Tochka[], opisanie: string): Pryamaya {
  return { ot: -0.12, do: 1.16, shtrikhi: [], tochki, opisanie };
}

/**
 * Расстояние от точки x до ближайшего штриха в долях деления h: точка,
 * которую надо «прочесть», ставится не ближе 0,15 деления.
 */
export function doShtrikha(x: number, nachalo: number, h: number): number {
  const t = (x - nachalo) / h;
  return Math.abs(t - Math.round(t));
}
