/**
 * База, задание «Цифровая запись числа»: прототипы тренажёра.
 *
 * Почти во всех задачах подходит не одно число: «в ответе укажите
 * какое-нибудь одно». Тип ответа lyuboe — засчитывается любое число из
 * списка допустимых, а в разборе показано наименьшее. В задачах на
 * «наименьшее/наибольшее» ответ один (тип chislo).
 *
 * Списки допустимых ответов ищутся двумя путями. solve рассуждает, как
 * ученик: перебирает только кандидатов (кратные НОК, перестановки
 * карточек, цифры с нужной разностью…). proverka не рассуждает: идёт
 * по всем числам нужной длины и проверяет условие напрямую. Списки
 * должны совпасть — их начало (ответ) сверяет pnpm test:baza, весь
 * список сверяет генератор.
 */

import { etap, otvetStroka, podobrat, vopros } from '../kirpichi';
import type { GruppaBazy, HintStep, Params, Prototip, Resheno } from '../types';
import {
  chTekst,
  chTex,
  cifry,
  delitsyaPoCifram,
  perebor,
  perestanovki,
  priznak,
  proizvCifr,
  razlichny,
  spisokCifr,
  summaCifr,
} from './obshchee';

type Rng = Parameters<Prototip['generate']>[0];

export const GRUPPY_19: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Вычёркивание и карточки', znak: '\\cancel{7}', ton: 'blue' },
  { id: 'B', nazvanie: 'Делимость и остатки', znak: 'n \\bmod 5', ton: 'green' },
  { id: 'C', nazvanie: 'Условия на цифры', znak: 'a + b + c', ton: 'orange' },
  { id: 'D', nazvanie: 'Особые числа', znak: '\\overline{abcd}', ton: 'navy' },
];

/* ── Чтение параметров ─────────────────────────────────────────── */

function n(p: Params, k: string): number {
  const v = p[k];
  if (typeof v !== 'number') throw new Error(`нет числа ${k}`);
  return v;
}
function s(p: Params, k: string): string {
  const v = p[k];
  if (typeof v !== 'string') throw new Error(`нет строки ${k}`);
  return v;
}
function sp(p: Params, k: string): number[] {
  const v = p[k];
  if (!Array.isArray(v)) throw new Error(`нет списка ${k}`);
  return v;
}

const nod = (a: number, b: number): number => (b === 0 ? a : nod(b, a % b));
const nok = (a: number, b: number): number => (a / nod(a, b)) * b;
const DLINA = ['', '', '', 'трёхзначное', 'четырёхзначное', 'пятизначное', 'шестизначное'];
const dlina = (k: number): string => DLINA[k] ?? `${k}-значное`;
const razOt = (k: number): string => (k >= 2 && k <= 4 ? 'раза' : 'раз');
const LUBOE = 'В ответе укажите какое-нибудь одно такое число.';

/* ── Описание прототипа ────────────────────────────────────────── */

interface Spec {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  /** «наименьшее» / «наибольшее» — ответ один. */
  kraynee?: (p: Params) => 'min' | 'max';
  gen: (rng: Rng) => Params;
  tekst: (p: Params) => string;
  /** Поиск, как рассуждает ученик: все подходящие числа. */
  poisk: (p: Params) => number[];
  /** Прямой перебор всех чисел нужной длины (proverka). */
  vse: (p: Params) => number[];
  /** Как искать — строки разбора. */
  ishchem: (p: Params) => string[];
  /** Проверка найденного числа — строки разбора. */
  proverit: (p: Params, x: number) => string[];
  /** Вторая подсказка — по сути прототипа. */
  podskazka: (p: Params, x: number, sdvig: number) => HintStep;
  /** Не больше стольких ответов (иначе задача слишком «любая»). */
  maxOtvetov?: number;
}

const otsortirovat = (a: readonly number[]): number[] => [...new Set(a)].sort((x, y) => x - y);

function vybratOtvet(spec: Spec, p: Params, spisok: readonly number[]): number {
  const v = otsortirovat(spisok);
  const x = spec.kraynee?.(p) === 'max' ? v[v.length - 1] : v[0];
  if (x === undefined) throw new Error('подходящих чисел нет');
  return x;
}

/** Числа рядом с ответом, которые не подходят: варианты первой подсказки. */
function neverno(x: number, podhodit: ReadonlySet<number>): string[] {
  const dl = String(x).length;
  const out: string[] = [];
  for (const d of [1, -1, 10, -10, 2, -2, 100, -100, 3, 5, 7]) {
    const y = x + d;
    if (String(y).length === dl && !podhodit.has(y)) out.push(chTekst(y));
    if (out.length === 2) break;
  }
  return out;
}

const SDVIG = (p: Params): number =>
  JSON.stringify(p)
    .split('')
    .reduce((a, c) => a + c.charCodeAt(0), 0);

function prototip(spec: Spec): Prototip {
  const tip = spec.kraynee === undefined ? 'lyuboe' : 'chislo';
  return {
    id: spec.id,
    gruppa: spec.gruppa,
    title: spec.title,
    tip,
    zadach: spec.zadach,
    generate: (rng) =>
      podobrat(
        () => spec.gen(rng),
        (p) => {
          const v = otsortirovat(spec.poisk(p));
          if (v.length === 0 || v.length > (spec.maxOtvetov ?? 60)) return false;
          return v.join() === otsortirovat(spec.vse(p)).join();
        },
      ),
    text: spec.tekst,
    solve: (p): Resheno => {
      const v = otsortirovat(spec.poisk(p));
      const x = vybratOtvet(spec, p, v);
      const otvet = String(x);
      const sdvig = SDVIG(p);
      const drugie = v.filter((y) => y !== x).slice(0, 3);
      return {
        otvet,
        ...(tip === 'lyuboe' ? { dopustimye: v.map(String) } : {}),
        etapy: [
          etap('Как искать', ...spec.ishchem(p)),
          etap(
            'Проверяем',
            ...spec.proverit(p, x),
            ...(tip === 'lyuboe' && drugie.length > 0
              ? [`Подходят и другие числа, например ${drugie.map(chTekst).join(', ')}.`]
              : []),
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            spec.kraynee === undefined ? 'Какое из чисел подходит?' : 'Какое из чисел — ответ?',
            chTekst(x),
            spec.kraynee === undefined
              ? neverno(x, new Set(v))
              : [
                  ...v
                    .filter((y) => y !== x)
                    .slice(0, 1)
                    .map(chTekst),
                  ...neverno(x, new Set(v)),
                ],
            sdvig,
          ),
          spec.podskazka(p, x, sdvig + 1),
        ],
      };
    },
    proverka: (p) => String(vybratOtvet(spec, p, spec.vse(p))),
  };
}

/** Подсказка «признак делимости на N». */
function podskazkaPriznak(nn: number, sdvig: number): HintStep {
  const drugie = [6, 12, 15, 18, 20, 24, 30, 36, 45, 9, 4, 25, 11]
    .filter((d) => d !== nn && priznak(d) !== priznak(nn))
    .slice(sdvig % 5, (sdvig % 5) + 2);
  return vopros(
    `Как проверить делимость на $${nn}$?`,
    priznak(nn),
    drugie.map((d) => priznak(d).replace(new RegExp(`\\$${d}\\$`, 'g'), `$${nn}$`)),
    sdvig,
  );
}

/** Сочетания: все наборы из k номеров 0..n−1 по возрастанию. */
function sochetaniya(nn: number, k: number): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (let i = k - 1; i < nn; i += 1) for (const r of sochetaniya(i, k - 1)) out.push([...r, i]);
  return out;
}

/** Мультимножества цифр длины k (цифры по неубыванию). */
function naboryCifr(k: number, ot = 0): number[][] {
  if (k === 0) return [[]];
  const out: number[][] = [];
  for (let c = ot; c <= 9; c += 1) for (const r of naboryCifr(k - 1, c)) out.push([c, ...r]);
  return out;
}

/** Числа из набора цифр (все перестановки, без ведущего нуля). */
function chislaIzNabora(c: readonly number[]): number[] {
  return otsortirovat(
    perestanovki(c)
      .filter((r) => r[0] !== 0)
      .map((r) => Number(r.join(''))),
  );
}

/* ══ A. Вычёркивание и карточки ════════════════════════════════ */

const P01: Spec = {
  id: 'P01',
  gruppa: 'A',
  title: 'Вычеркнуть три цифры',
  zadach: 30,
  maxOtvetov: 15,
  gen: (rng) => {
    const dl = rng.pick([8, 9]);
    const z = [rng.int(1, 9), ...Array.from({ length: dl - 1 }, () => rng.int(0, 9))].join('');
    return { z, N: rng.pick([6, 12, 15, 18, 20, 24, 30, 36, 45, 60]) };
  },
  tekst: (p) =>
    `Вычеркните в числе ${s(p, 'z')} три цифры так, чтобы получившееся число делилось на ${n(p, 'N')}. В ответе укажите какое-нибудь одно получившееся число.`,
  poisk: (p) => {
    const z = s(p, 'z');
    const nn = n(p, 'N');
    return sochetaniya(z.length, 3)
      .map((ubrat) =>
        z
          .split('')
          .filter((_, i) => !ubrat.includes(i))
          .join(''),
      )
      .filter((r) => r[0] !== '0' && delitsyaPoCifram(r, nn))
      .map(Number);
  },
  vse: (p) => {
    const z = s(p, 'z');
    const out: number[] = [];
    for (let mask = 0; mask < 1 << z.length; mask += 1) {
      let c = 0;
      for (let i = 0; i < z.length; i += 1) if (mask & (1 << i)) c += 1;
      if (c !== 3) continue;
      const r = z
        .split('')
        .filter((_, i) => !(mask & (1 << i)))
        .join('');
      if (r[0] !== '0' && Number(r) % n(p, 'N') === 0) out.push(Number(r));
    }
    return out;
  },
  ishchem: (p) => [
    priznak(n(p, 'N')),
    `После вычёркивания остаётся ${s(p, 'z').length - 3} цифр, порядок их не меняется. Сначала выбираем последние цифры по признаку, потом подгоняем сумму цифр.`,
  ],
  proverit: (p, x) => {
    const nn = n(p, 'N');
    return [
      `Из числа ${s(p, 'z')} вычёркиваем три цифры и получаем ${chTekst(x)}.`,
      `$${chTex(x)} : ${nn} = ${chTex(x / nn)}$ — делится.`,
    ];
  },
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

const USLOVIYA_KARTOCHEK: readonly (readonly [number, number])[] = [
  [20, 0],
  [10, 20],
  [30, 0],
  [20, 40],
];

const P02: Spec = {
  id: 'P02',
  gruppa: 'A',
  title: 'Карточки в сумме двузначных чисел',
  zadach: 30,
  gen: (rng) => ({
    c: Array.from({ length: 6 }, () => rng.int(1, 9)).sort((a, b) => a - b),
    u: rng.int(0, USLOVIYA_KARTOCHEK.length - 1),
  }),
  tekst: (p) => {
    const [d, ne] = USLOVIYA_KARTOCHEK[n(p, 'u')] ?? [20, 0];
    return `На шести карточках написаны цифры ${sp(p, 'c').join('; ')} (по одной цифре на каждой карточке). В выражении $\\square\\square + \\square\\square + \\square\\square$ вместо каждого квадратика положили карточку из данного набора. Оказалось, что полученная сумма делится на ${d}${ne === 0 ? '' : `, но не делится на ${ne}`}. В ответе укажите какую-нибудь одну такую сумму.`;
  },
  poisk: (p) => {
    const c = sp(p, 'c');
    const [d, ne] = USLOVIYA_KARTOCHEK[n(p, 'u')] ?? [20, 0];
    const vsego = c.reduce((a, b) => a + b, 0);
    return sochetaniya(6, 3)
      .map((ed) => {
        const u = ed.reduce((a, i) => a + (c[i] ?? 0), 0);
        return 10 * (vsego - u) + u;
      })
      .filter((x) => x % d === 0 && (ne === 0 || x % ne !== 0));
  },
  vse: (p) => {
    const [d, ne] = USLOVIYA_KARTOCHEK[n(p, 'u')] ?? [20, 0];
    return perestanovki(sp(p, 'c'))
      .map(([a = 0, b = 0, c = 0, e = 0, f = 0, g = 0]) => 10 * a + b + (10 * c + e) + (10 * f + g))
      .filter((x) => x % d === 0 && (ne === 0 || x % ne !== 0));
  },
  ishchem: (p) => {
    const vsego = sp(p, 'c').reduce((a, b) => a + b, 0);
    return [
      'Сумма трёх двузначных чисел равна $10 \\cdot (\\text{сумма цифр десятков}) + (\\text{сумма цифр единиц})$.',
      `Сумма всех шести цифр равна $${vsego}$. Если цифры единиц дают в сумме $u$, то вся сумма равна $10(${vsego} - u) + u = ${10 * vsego} - 9u$.`,
      'Перебираем, какие три карточки поставить на места единиц, и проверяем делимость.',
    ];
  },
  proverit: (p, x) => {
    const c = sp(p, 'c');
    const vsego = c.reduce((a, b) => a + b, 0);
    const u = (10 * vsego - x) / 9;
    const ed = sochetaniya(6, 3).find((r) => r.reduce((a, i) => a + (c[i] ?? 0), 0) === u) ?? [];
    const edC = ed.map((i) => c[i] ?? 0);
    const desC = c.filter((_, i) => !ed.includes(i));
    const chisla = desC.map((d, i) => `${d}${edC[i] ?? 0}`);
    const [d] = USLOVIYA_KARTOCHEK[n(p, 'u')] ?? [20, 0];
    return [
      `На места единиц — карточки ${edC.join(', ')}, на места десятков — ${desC.join(', ')}.`,
      `$${chisla.join(' + ')} = ${x}$, $${x} : ${d} = ${x / d}$.`,
    ];
  },
  podskazka: (p, x, sdvig) =>
    vopros(
      'Какой может быть сумма цифр на местах единиц?',
      String((10 * sp(p, 'c').reduce((a, b) => a + b, 0) - x) / 9),
      [
        String((10 * sp(p, 'c').reduce((a, b) => a + b, 0) - x) / 9 + 1),
        String((10 * sp(p, 'c').reduce((a, b) => a + b, 0) - x) / 9 - 1),
      ],
      sdvig,
      'Сумма равна $10 \\cdot (\\text{десятки}) + (\\text{единицы})$: перебери тройки карточек на местах единиц.',
    ),
};

const P03: Spec = {
  id: 'P03',
  gruppa: 'A',
  title: 'Число и его удвоение из заданных цифр',
  zadach: 30,
  gen: (rng) => {
    const k = rng.pick([2, 2, 3]);
    const a = podobrat(
      () => rng.int(1000, Math.floor(9999 / k)),
      (x) => razlichny(x) && razlichny(k * x) && k * x <= 9999,
    );
    return {
      k,
      a: cifry(a).sort((x, y) => x - y),
      b: cifry(k * a).sort((x, y) => x - y),
    };
  },
  tekst: (p) =>
    `Четырёхзначное число $A$ состоит из цифр ${spisokCifr(sp(p, 'a'))}, а четырёхзначное число $B$ — из цифр ${spisokCifr(sp(p, 'b'))}. Известно, что $B = ${n(p, 'k')}A$. Найдите число $A$. ${LUBOE}`,
  poisk: (p) => {
    const nabB = sp(p, 'b').join();
    return chislaIzNabora(sp(p, 'a')).filter((x) => {
      const y = n(p, 'k') * x;
      return (
        y <= 9999 &&
        cifry(y)
          .sort((u, v) => u - v)
          .join() === nabB
      );
    });
  },
  vse: (p) =>
    perebor(1000, 9999, (x) => {
      const y = String(n(p, 'k') * x);
      const nab = (t: string) => t.split('').sort().join('');
      return nab(String(x)) === sp(p, 'a').join('') && nab(y) === sp(p, 'b').join('');
    }),
  ishchem: (p) => {
    const k = n(p, 'k');
    return [
      `Последняя цифра $B$ — последняя цифра произведения $${k} \\cdot (\\text{последняя цифра } A)$, и она должна быть среди цифр ${spisokCifr(sp(p, 'b'))}. Это сразу отсекает часть вариантов.`,
      `Составляем числа $A$ из цифр ${spisokCifr(sp(p, 'a'))} (первая цифра не ноль), умножаем на $${k}$ и сверяем цифры.`,
    ];
  },
  proverit: (p, x) => [
    `$A = ${x}$: $B = ${n(p, 'k')} \\cdot ${x} = ${n(p, 'k') * x}$ — цифры ${spisokCifr(sp(p, 'b'))}.`,
  ],
  podskazka: (p, x, sdvig) => {
    const k = n(p, 'k');
    return vopros(
      `Чему равно $${k} \\cdot ${x}$?`,
      String(k * x),
      [String(k * x + 10), String(k * x - 1)],
      sdvig,
    );
  },
};

/* ══ B. Делимость и остатки ════════════════════════════════════ */

const PARY_OSTATKOV: readonly (readonly [number, number])[] = [
  [6, 5],
  [8, 5],
  [5, 16],
  [4, 15],
  [9, 4],
  [7, 4],
  [3, 8],
  [5, 12],
  [7, 5],
  [9, 5],
];

function usloviePervoy(x: number, vid: number): boolean {
  const [a = 0, b = 0, c = 0] = cifry(x);
  return vid === 0 ? 2 * a === b + c : a === b + c;
}

const P04: Spec = {
  id: 'P04',
  gruppa: 'B',
  title: 'Равные остатки и условие на первую цифру',
  zadach: 30,
  gen: (rng) => ({
    pq: rng.int(0, PARY_OSTATKOV.length - 1),
    v: rng.int(0, 1),
    g: rng.pick([0, 300, 400, 500, 600]),
  }),
  tekst: (p) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    const g = n(p, 'g');
    const cifra =
      n(p, 'v') === 0
        ? 'является средним арифметическим двух других цифр'
        : 'является суммой двух других его цифр';
    return `Найдите трёхзначное натуральное число${g === 0 ? '' : `, большее ${g},`}${g === 0 ? ',' : ''} которое при делении и на ${a}, и на ${b} даёт равные ненулевые остатки и первая цифра в записи которого ${cifra}. ${LUBOE}`;
  },
  poisk: (p) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    const l = nok(a, b);
    const out: number[] = [];
    for (let r = 1; r < Math.min(a, b); r += 1)
      for (let x = r; x <= 999; x += l)
        if (x >= Math.max(100, n(p, 'g') + 1) && usloviePervoy(x, n(p, 'v'))) out.push(x);
    return out;
  },
  vse: (p) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    return perebor(Math.max(100, n(p, 'g') + 1), 999, (x) => {
      const [c1 = 0, c2 = 0, c3 = 0] = String(x).split('').map(Number);
      const cif = n(p, 'v') === 0 ? c1 * 2 === c2 + c3 : c1 === c2 + c3;
      return x % a === x % b && x % a !== 0 && cif;
    });
  },
  ishchem: (p) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    const l = nok(a, b);
    return [
      `Пусть остаток равен $r$. Тогда $n - r$ делится и на $${a}$, и на $${b}$, то есть на $${l}$: $n = ${l}k + r$, где $1 \\le r \\le ${Math.min(a, b) - 1}$ (остаток меньше делителя и не ноль).`,
      'Перебираем такие трёхзначные числа и проверяем условие на цифры.',
    ];
  },
  proverit: (p, x) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    const [c1 = 0, c2 = 0, c3 = 0] = cifry(x);
    const r = x % a;
    return [
      `$${x} = ${a} \\cdot ${(x - r) / a} + ${r}$, $${x} = ${b} \\cdot ${(x - r) / b} + ${r}$ — остатки равны $${r}$.`,
      n(p, 'v') === 0
        ? `$${c1} = \\dfrac{${c2} + ${c3}}{2}$ — первая цифра равна среднему арифметическому.`
        : `$${c1} = ${c2} + ${c3}$ — первая цифра равна сумме двух других.`,
    ];
  },
  podskazka: (p, _x, sdvig) => {
    const [a, b] = PARY_OSTATKOV[n(p, 'pq')] ?? [6, 5];
    const l = nok(a, b);
    return vopros(
      `На что делится $n - r$, если остатки от деления $n$ на $${a}$ и на $${b}$ равны $r$?`,
      `$${l}$`,
      [`$${a + b}$`, `$${a}$`, `$${2 * l}$`],
      sdvig,
      'Число делится и на одно, и на другое — значит, на их наименьшее общее кратное.',
    );
  },
};

const NABORY_DELITELEY: readonly (readonly number[])[] = [
  [4, 5, 6],
  [4, 9],
  [3, 4],
  [5, 6],
  [3, 8],
  [4, 7],
  [3, 5],
  [6, 7],
  [5, 8],
];
const CIFRY_USL = ['чётные', 'нечётные', 'больше 4', 'меньше 5'] as const;
function cifraGoditsya(c: number, vid: number): boolean {
  return vid === 0 ? c % 2 === 0 : vid === 1 ? c % 2 === 1 : vid === 2 ? c > 4 : c < 5;
}

const P05: Spec = {
  id: 'P05',
  gruppa: 'B',
  title: 'Один остаток от нескольких делителей',
  zadach: 30,
  gen: (rng) => {
    const d = rng.int(0, NABORY_DELITELEY.length - 1);
    const mn = Math.min(...(NABORY_DELITELEY[d] ?? [3]));
    return { d, r: rng.int(1, mn - 1), c: rng.int(0, 3) };
  },
  tekst: (p) => {
    const d = NABORY_DELITELEY[n(p, 'd')] ?? [];
    return `Найдите трёхзначное натуральное число, которое при делении и на ${d.join(', и на ')} даёт в остатке ${n(p, 'r')} и все цифры в записи которого ${CIFRY_USL[n(p, 'c')] ?? ''}. ${LUBOE}`;
  },
  poisk: (p) => {
    const d = NABORY_DELITELEY[n(p, 'd')] ?? [];
    const l = d.reduce(nok, 1);
    const out: number[] = [];
    for (let x = n(p, 'r'); x <= 999; x += l)
      if (x >= 100 && cifry(x).every((c) => cifraGoditsya(c, n(p, 'c')))) out.push(x);
    return out;
  },
  vse: (p) =>
    perebor(
      100,
      999,
      (x) =>
        (NABORY_DELITELEY[n(p, 'd')] ?? []).every((d) => x % d === n(p, 'r')) &&
        String(x)
          .split('')
          .every((c) => cifraGoditsya(Number(c), n(p, 'c'))),
    ),
  ishchem: (p) => {
    const d = NABORY_DELITELEY[n(p, 'd')] ?? [];
    const l = d.reduce(nok, 1);
    return [
      `Число $n - ${n(p, 'r')}$ делится на ${d.map((x) => `$${x}$`).join(', ')}, то есть на их наименьшее общее кратное $${l}$: $n = ${l}k + ${n(p, 'r')}$.`,
      `Перебираем трёхзначные числа этого вида и оставляем те, у которых все цифры ${CIFRY_USL[n(p, 'c')] ?? ''}.`,
    ];
  },
  proverit: (p, x) => {
    const d = NABORY_DELITELEY[n(p, 'd')] ?? [];
    const r = n(p, 'r');
    return [
      ...d.map((y) => `$${x} = ${y} \\cdot ${(x - r) / y} + ${r}$.`),
      `Цифры ${spisokCifr(cifry(x))} — ${CIFRY_USL[n(p, 'c')] ?? ''}.`,
    ];
  },
  podskazka: (p, _x, sdvig) => {
    const d = NABORY_DELITELEY[n(p, 'd')] ?? [];
    const l = d.reduce(nok, 1);
    const pr = d.reduce((a, b) => a * b, 1);
    return vopros(
      `На что делится $n - ${n(p, 'r')}$?`,
      `$${l}$`,
      [pr === l ? `$${2 * l}$` : `$${pr}$`, `$${d.reduce((a, b) => a + b, 0)}$`],
      sdvig,
      'На каждый из делителей — значит, на их наименьшее общее кратное.',
    );
  },
};

const P06: Spec = {
  id: 'P06',
  gruppa: 'B',
  title: 'Кратное числу, соседние цифры отличаются на $d$',
  zadach: 30,
  gen: (rng) => ({
    k: rng.pick([4, 5]),
    N: rng.pick([4, 6, 9, 12, 15, 18, 22, 24, 25]),
    d: rng.pick([1, 2, 2, 3]),
  }),
  tekst: (p) =>
    `Найдите ${dlina(n(p, 'k'))} число, кратное ${n(p, 'N')}, любые две соседние цифры которого отличаются на ${n(p, 'd')}. ${LUBOE}`,
  poisk: (p) => {
    const d = n(p, 'd');
    const out: number[] = [];
    const stroim = (t: number[]): void => {
      if (t.length === n(p, 'k')) {
        const x = Number(t.join(''));
        if (x % n(p, 'N') === 0) out.push(x);
        return;
      }
      const posl = t[t.length - 1] ?? 0;
      for (const c of [posl - d, posl + d]) if (c >= 0 && c <= 9) stroim([...t, c]);
    };
    for (let c = 1; c <= 9; c += 1) stroim([c]);
    return out;
  },
  vse: (p) => {
    const k = n(p, 'k');
    const nn = n(p, 'N');
    const ot = Math.ceil(10 ** (k - 1) / nn) * nn;
    const out: number[] = [];
    for (let x = ot; x < 10 ** k; x += nn) {
      const c = cifry(x);
      if (c.every((v, i) => i === 0 || Math.abs(v - (c[i - 1] ?? 0)) === n(p, 'd'))) out.push(x);
    }
    return out;
  },
  ishchem: (p) => [
    priznak(n(p, 'N')),
    `Строим число цифра за цифрой: каждая следующая на $${n(p, 'd')}$ больше или меньше предыдущей. Чтобы выполнить признак, удобно начинать с последних цифр.`,
  ],
  proverit: (p, x) => {
    const c = cifry(x);
    return [
      `Соседние цифры: ${c
        .slice(1)
        .map((v, i) => `$|${v} - ${c[i] ?? 0}| = ${n(p, 'd')}$`)
        .join(', ')}.`,
      `$${chTex(x)} : ${n(p, 'N')} = ${chTex(x / n(p, 'N'))}$.`,
    ];
  },
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

/* ══ C. Условия на цифры ═══════════════════════════════════════ */

const DOP_RAZNYE = [
  '',
  ' и нечётны',
  ' и чётны',
  ', а сумма квадратов цифр делится на 4, но не делится на 16',
];
function dopRaznye(x: number, v: number): boolean {
  const c = cifry(x);
  if (v === 1) return c.every((d) => d % 2 === 1);
  if (v === 2) return c.every((d) => d % 2 === 0);
  if (v === 3) {
    const q = c.reduce((a, d) => a + d * d, 0);
    return q % 4 === 0 && q % 16 !== 0;
  }
  return true;
}

const P07: Spec = {
  id: 'P07',
  gruppa: 'C',
  title: 'Кратное числу, все цифры различны',
  zadach: 30,
  gen: (rng) => ({
    k: rng.pick([3, 4]),
    N: rng.pick([11, 25, 70, 33, 55, 45, 15, 12, 35]),
    v: rng.int(0, 3),
  }),
  tekst: (p) =>
    `Найдите ${dlina(n(p, 'k'))} число, кратное ${n(p, 'N')}, все цифры которого различны${DOP_RAZNYE[n(p, 'v')] ?? ''}. ${LUBOE}`,
  poisk: (p) => {
    const k = n(p, 'k');
    const nn = n(p, 'N');
    const out: number[] = [];
    for (let x = Math.ceil(10 ** (k - 1) / nn) * nn; x < 10 ** k; x += nn)
      if (razlichny(x) && dopRaznye(x, n(p, 'v'))) out.push(x);
    return out;
  },
  vse: (p) => {
    const k = n(p, 'k');
    return perebor(
      10 ** (k - 1),
      10 ** k - 1,
      (x) =>
        delitsyaPoCifram(String(x), n(p, 'N')) &&
        new Set(String(x)).size === k &&
        dopRaznye(x, n(p, 'v')),
    );
  },
  ishchem: (p) => [
    priznak(n(p, 'N')),
    'Перебираем кратные по возрастанию и отбрасываем числа с повторяющимися цифрами' +
      (n(p, 'v') === 0 ? '.' : ' и не подходящие под второе условие.'),
  ],
  proverit: (p, x) => {
    const c = cifry(x);
    const v = n(p, 'v');
    return [
      `$${chTex(x)} : ${n(p, 'N')} = ${chTex(x / n(p, 'N'))}$; цифры ${spisokCifr(c)} различны.`,
      ...(v === 3
        ? [
            `$${c.map((d) => `${d}^2`).join(' + ')} = ${c.reduce((a, d) => a + d * d, 0)}$ — делится на $4$, не делится на $16$.`,
          ]
        : []),
    ];
  },
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

/** Условие «сумма и произведение цифр». */
function summaProizv(x: number, rel: number): boolean {
  return rel === 0 ? summaCifr(x) === proizvCifr(x) : summaCifr(x) === proizvCifr(x) - 1;
}
const DOP_SP = [
  { pre: 'чётное ', N: 2 },
  { pre: '', N: 11 },
  { pre: '', N: 4 },
  { pre: '', N: 1 },
  { pre: '', N: 5 },
];

const P08: Spec = {
  id: 'P08',
  gruppa: 'C',
  title: 'Сумма цифр и их произведение',
  zadach: 15,
  maxOtvetov: 80,
  gen: (rng) => ({ k: rng.pick([3, 4, 5]), r: rng.int(0, 1), e: rng.int(0, DOP_SP.length - 1) }),
  tekst: (p) => {
    const e = DOP_SP[n(p, 'e')] ?? { pre: '', N: 1 };
    const krat = e.N > 2 ? `, кратное ${e.N},` : '';
    const rel = n(p, 'r') === 0 ? 'равна их произведению' : 'на 1 меньше их произведения';
    return `Найдите ${e.pre}${dlina(n(p, 'k'))} натуральное число${krat}${krat === '' ? ',' : ''} сумма цифр которого ${rel}. ${LUBOE}`;
  },
  poisk: (p) => {
    const e = DOP_SP[n(p, 'e')] ?? { N: 1 };
    const r = n(p, 'r');
    return naboryCifr(n(p, 'k'), 1)
      .filter((c) => {
        const sm = c.reduce((a, b) => a + b, 0);
        const pr = c.reduce((a, b) => a * b, 1);
        return r === 0 ? sm === pr : sm === pr - 1;
      })
      .flatMap(chislaIzNabora)
      .filter((x) => x % e.N === 0);
  },
  vse: (p) => {
    const k = n(p, 'k');
    const e = DOP_SP[n(p, 'e')] ?? { N: 1 };
    return perebor(
      10 ** (k - 1),
      10 ** k - 1,
      (x) => delitsyaPoCifram(String(x), e.N) && summaProizv(x, n(p, 'r')),
    );
  },
  ishchem: (p) => {
    const e = DOP_SP[n(p, 'e')] ?? { N: 1 };
    return [
      'Нулей в записи нет: иначе произведение равно $0$, а сумма цифр больше нуля. Произведение растёт быстрее суммы, поэтому почти все цифры — единицы.',
      'Подбираем набор цифр, у которого сумма и произведение связаны как нужно, и переставляем цифры' +
        (e.N > 1 ? ` так, чтобы число делилось на $${e.N}$.` : '.'),
      ...(e.N > 2 ? [priznak(e.N)] : []),
    ];
  },
  proverit: (p, x) => {
    const c = cifry(x);
    const e = DOP_SP[n(p, 'e')] ?? { N: 1 };
    return [
      `Сумма цифр: $${c.join(' + ')} = ${summaCifr(x)}$; произведение: $${c.join(' \\cdot ')} = ${proizvCifr(x)}$.`,
      ...(e.N > 1 ? [`$${chTex(x)} : ${e.N} = ${chTex(x / e.N)}$.`] : []),
    ];
  },
  podskazka: (p, _x, sdvig) =>
    vopros(
      'Может ли в записи числа быть цифра $0$?',
      'Нет',
      ['Да', 'Только в конце'],
      sdvig,
      n(p, 'r') === 0
        ? 'С нулём произведение равно $0$, а сумма цифр больше нуля.'
        : 'С нулём произведение равно $0$, а сумма цифр не может быть равна $-1$.',
    ),
};

const P09: Spec = {
  id: 'P09',
  gruppa: 'C',
  title: 'Произведение цифр задано, число кратно $N$',
  zadach: 30,
  gen: (rng) => ({
    k: rng.pick([4, 4, 5]),
    P: rng.pick([10, 12, 14, 15, 18, 20, 21, 24, 30, 35]),
    N: rng.pick([12, 24, 15, 4, 6, 8, 5, 25]),
  }),
  tekst: (p) =>
    `Найдите ${dlina(n(p, 'k'))} число, кратное ${n(p, 'N')}, произведение цифр которого равно ${n(p, 'P')}. ${LUBOE}`,
  poisk: (p) =>
    naboryCifr(n(p, 'k'), 1)
      .filter((c) => c.reduce((a, b) => a * b, 1) === n(p, 'P'))
      .flatMap(chislaIzNabora)
      .filter((x) => x % n(p, 'N') === 0),
  vse: (p) => {
    const k = n(p, 'k');
    return perebor(
      10 ** (k - 1),
      10 ** k - 1,
      (x) => delitsyaPoCifram(String(x), n(p, 'N')) && proizvCifr(x) === n(p, 'P'),
    );
  },
  ishchem: (p) => [
    `Раскладываем $${n(p, 'P')}$ на множители-цифры, недостающие места заполняем единицами.`,
    priznak(n(p, 'N')),
    'Переставляем цифры так, чтобы выполнялся признак.',
  ],
  proverit: (p, x) => [
    `$${cifry(x).join(' \\cdot ')} = ${n(p, 'P')}$, $${chTex(x)} : ${n(p, 'N')} = ${chTex(x / n(p, 'N'))}$.`,
  ],
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

const P10: Spec = {
  id: 'P10',
  gruppa: 'C',
  title: 'Делится на каждую свою цифру',
  zadach: 30,
  gen: (rng) => {
    const k = rng.pick([3, 4]);
    const lo = k === 3 ? rng.int(10, 80) * 10 : rng.int(100, 980) * 10;
    return { lo, hi: lo + rng.pick([150, 200, 250, 300]) };
  },
  tekst: (p) => {
    const k = String(n(p, 'lo')).length;
    return `Найдите ${dlina(k)} натуральное число, большее ${chTekst(n(p, 'lo'))}, но меньшее ${chTekst(n(p, 'hi'))}, которое делится на каждую свою цифру и все цифры которого различны и не равны нулю. ${LUBOE}`;
  },
  poisk: (p) => {
    /* Сначала цифры (различные, без нуля), потом делимость. */
    const out: number[] = [];
    for (let x = n(p, 'lo') + 1; x < n(p, 'hi'); x += 1) {
      const c = cifry(x);
      if (c.includes(0) || !razlichny(x)) continue;
      if (c.every((d) => x % d === 0)) out.push(x);
    }
    return out;
  },
  vse: (p) =>
    perebor(n(p, 'lo') + 1, n(p, 'hi') - 1, (x) =>
      String(x)
        .split('')
        .every(
          (c, i, a) => c !== '0' && a.indexOf(c) === i && delitsyaPoCifram(String(x), Number(c)),
        ),
    ),
  ishchem: () => [
    'Нуля нет, цифры различны. Если есть цифра $5$, число оканчивается на $5$ (на $0$ нельзя) и тогда оно нечётное — чётных цифр быть не может.',
    'Перебираем числа в промежутке и проверяем делимость на каждую цифру.',
  ],
  proverit: (_p, x) => [
    cifry(x)
      .map((d) => `$${chTex(x)} : ${d} = ${chTex(x / d)}$`)
      .join(', ') + '.',
  ],
  podskazka: (_p, _x, sdvig) =>
    vopros(
      'Число делится на каждую свою цифру и в нём есть цифра $5$. На что оно оканчивается?',
      'На $5$',
      ['На $0$', 'На чётную цифру'],
      sdvig,
      'Нуля в записи нет, а кратное $5$ оканчивается на $0$ или $5$.',
    ),
};

const USL_P11 = ['summa', 'ubyv', 'vozr'] as const;

const P11: Spec = {
  id: 'P11',
  gruppa: 'C',
  title: 'Промежуток, делимость и цифры',
  zadach: 30,
  gen: (rng) => {
    const lo = rng.int(10, 85) * 100;
    return {
      lo,
      hi: lo + rng.pick([500, 700, 1000, 1500, 2000]),
      N: rng.pick([45, 12, 18, 36, 15, 9, 24]),
      u: rng.int(0, 2),
      S: rng.pick([9, 18, 27, 12, 15, 21]),
    };
  },
  tekst: (p) => {
    const u = USL_P11[n(p, 'u')] ?? 'summa';
    const cif =
      u === 'summa'
        ? `сумма цифр которого равна ${n(p, 'S')}`
        : u === 'ubyv'
          ? 'каждая следующая цифра которого меньше предыдущей'
          : 'каждая следующая цифра которого больше предыдущей';
    return `Найдите четырёхзначное число, большее ${chTekst(n(p, 'lo'))}, но меньшее ${chTekst(n(p, 'hi'))}, которое делится на ${n(p, 'N')} и ${cif}. ${LUBOE}`;
  },
  poisk: (p) => {
    const nn = n(p, 'N');
    const u = USL_P11[n(p, 'u')] ?? 'summa';
    const out: number[] = [];
    for (let x = Math.ceil((n(p, 'lo') + 1) / nn) * nn; x < n(p, 'hi'); x += nn) {
      const c = cifry(x);
      const ok =
        u === 'summa'
          ? summaCifr(x) === n(p, 'S')
          : c.every(
              (d, i) => i === 0 || (u === 'ubyv' ? d < (c[i - 1] ?? 0) : d > (c[i - 1] ?? 0)),
            );
      if (ok) out.push(x);
    }
    return out;
  },
  vse: (p) => {
    const u = USL_P11[n(p, 'u')] ?? 'summa';
    return perebor(n(p, 'lo') + 1, n(p, 'hi') - 1, (x) => {
      const t = String(x);
      if (!delitsyaPoCifram(t, n(p, 'N'))) return false;
      if (u === 'summa') return t.split('').reduce((a, c) => a + Number(c), 0) === n(p, 'S');
      const otsort = t.split('').sort();
      const nuzhno = u === 'vozr' ? otsort.join('') : otsort.reverse().join('');
      return t === nuzhno && new Set(t).size === 4;
    });
  },
  ishchem: (p) => [
    priznak(n(p, 'N')),
    'Перебираем кратные в промежутке и проверяем условие на цифры.',
  ],
  proverit: (p, x) => {
    const u = USL_P11[n(p, 'u')] ?? 'summa';
    const c = cifry(x);
    return [
      `$${chTex(n(p, 'lo'))} < ${chTex(x)} < ${chTex(n(p, 'hi'))}$, $${chTex(x)} : ${n(p, 'N')} = ${chTex(x / n(p, 'N'))}$.`,
      u === 'summa'
        ? `$${c.join(' + ')} = ${summaCifr(x)}$.`
        : `$${c.join(u === 'ubyv' ? ' > ' : ' < ')}$.`,
    ];
  },
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

/* ══ D. Особые числа ═══════════════════════════════════════════ */

const PARY_CIFR: readonly (readonly [number, number])[] = [
  [2, 0],
  [1, 2],
  [3, 0],
  [6, 0],
  [1, 6],
  [4, 0],
  [8, 0],
  [2, 4],
  [5, 0],
  [3, 6],
];

const P12: Spec = {
  id: 'P12',
  gruppa: 'D',
  title: 'Шестизначное из двух цифр',
  zadach: 30,
  gen: (rng) => ({
    c: rng.int(0, PARY_CIFR.length - 1),
    N: rng.pick([24, 72, 90, 36, 45, 12, 18, 60, 40]),
  }),
  tekst: (p) => {
    const [a, b] = PARY_CIFR[n(p, 'c')] ?? [2, 0];
    return `Найдите шестизначное натуральное число, которое записывается только цифрами ${a} и ${b} и делится на ${n(p, 'N')}. ${LUBOE}`;
  },
  poisk: (p) => {
    const [a, b] = PARY_CIFR[n(p, 'c')] ?? [2, 0];
    const out: number[] = [];
    for (let mask = 0; mask < 64; mask += 1) {
      const t = Array.from({ length: 6 }, (_, i) => (mask & (1 << (5 - i)) ? a : b)).join('');
      if (t[0] === '0') continue;
      const x = Number(t);
      if (x % n(p, 'N') === 0) out.push(x);
    }
    return out;
  },
  vse: (p) => {
    const [a, b] = PARY_CIFR[n(p, 'c')] ?? [2, 0];
    const nn = n(p, 'N');
    const out: number[] = [];
    for (let x = Math.ceil(100000 / nn) * nn; x <= 999999; x += nn)
      if (
        String(x)
          .split('')
          .every((c) => c === String(a) || c === String(b))
      )
        out.push(x);
    return out;
  },
  ishchem: (p) => [
    priznak(n(p, 'N')),
    'Сначала по признаку выбираем последние цифры, потом добираем сумму цифр нужным количеством цифр каждого вида.',
  ],
  proverit: (p, x) => [`$${chTex(x)} : ${n(p, 'N')} = ${chTex(x / n(p, 'N'))}$.`],
  podskazka: (p, _x, sdvig) => podskazkaPriznak(n(p, 'N'), sdvig),
};

const P13: Spec = {
  id: 'P13',
  gruppa: 'D',
  title: 'В $k$ раз меньше степени натурального числа',
  zadach: 15,
  gen: (rng) => ({ k: rng.int(2, 12), st: rng.pick([3, 4]) }),
  tekst: (p) =>
    `Найдите четырёхзначное число, которое в ${n(p, 'k')} ${razOt(n(p, 'k'))} меньше ${n(p, 'st') === 3 ? 'куба' : 'четвёртой степени'} некоторого натурального числа. ${LUBOE}`,
  poisk: (p) => {
    const out: number[] = [];
    for (let m = 1; m ** n(p, 'st') <= 9999 * n(p, 'k'); m += 1) {
      const c = m ** n(p, 'st');
      if (c % n(p, 'k') === 0 && c / n(p, 'k') >= 1000) out.push(c / n(p, 'k'));
    }
    return out;
  },
  vse: (p) =>
    perebor(1000, 9999, (x) => {
      const c = x * n(p, 'k');
      const m = Math.round(c ** (1 / n(p, 'st')));
      return [m - 1, m, m + 1].some((t) => t > 0 && t ** n(p, 'st') === c);
    }),
  ishchem: (p) => {
    const st = n(p, 'st');
    return [
      `Ищем натуральное $m$, для которого $m^${st}$ делится на $${n(p, 'k')}$, а $\\dfrac{m^${st}}{${n(p, 'k')}}$ — четырёхзначное число.`,
      `Чтобы $m^${st}$ делилось на $${n(p, 'k')}$, число $m$ должно содержать все простые множители числа $${n(p, 'k')}$. Перебираем такие $m$.`,
    ];
  },
  proverit: (p, x) => {
    const st = n(p, 'st');
    const m = Math.round((x * n(p, 'k')) ** (1 / st));
    return [
      `$${m}^${st} = ${chTex(m ** st)}$, $${chTex(m ** st)} : ${n(p, 'k')} = ${chTex(x)}$ — четырёхзначное.`,
    ];
  },
  podskazka: (p, x, sdvig) => {
    const st = n(p, 'st');
    const m = Math.round((x * n(p, 'k')) ** (1 / st));
    return vopros(
      `Чему равно $${m}^${st}$?`,
      `$${chTex(m ** st)}$`,
      [`$${chTex(m * st)}$`, `$${chTex(m ** st + m)}$`],
      sdvig,
    );
  },
};

const obratnoe = (x: number): number => Number(String(x).split('').reverse().join(''));

const P14: Spec = {
  id: 'P14',
  gruppa: 'D',
  title: 'Цифры в обратном порядке',
  zadach: 30,
  gen: (rng) => {
    const x = podobrat(
      () => rng.int(6, 9) * 1000 + rng.int(0, 99) * 10 + 5,
      (t) => t - obratnoe(t) > 0,
    );
    return { D: x - obratnoe(x) };
  },
  tekst: (p) =>
    `Цифры четырёхзначного числа, кратного 5, записали в обратном порядке и получили второе четырёхзначное число. Затем из исходного числа вычли второе и получили ${chTekst(n(p, 'D'))}. ${LUBOE.replace('число', 'исходное число')}`,
  poisk: (p) => {
    /* x = abc5: x − 5cba = 999a + 90b − 90c − 4995. */
    const out: number[] = [];
    for (let a = 1; a <= 9; a += 1)
      for (let b = 0; b <= 9; b += 1)
        for (let c = 0; c <= 9; c += 1)
          if (999 * a + 90 * b - 90 * c - 4995 === n(p, 'D'))
            out.push(1000 * a + 100 * b + 10 * c + 5);
    return out;
  },
  vse: (p) =>
    perebor(1000, 9999, (x) => {
      const t = String(x);
      return x % 5 === 0 && t[3] !== '0' && x - obratnoe(x) === n(p, 'D');
    }),
  ishchem: () => [
    'Второе число четырёхзначное, значит, последняя цифра исходного не $0$; кратное $5$ — оканчивается на $5$. Исходное: $\\overline{abc5}$, второе: $\\overline{5cba}$.',
    'Разность: $\\overline{abc5} - \\overline{5cba} = 999a + 90(b - c) - 4995$. Подбираем $a$, затем $b - c$.',
  ],
  proverit: (p, x) => [`$${x} - ${obratnoe(x)} = ${chTex(n(p, 'D'))}$.`],
  podskazka: (_p, _x, sdvig) =>
    vopros(
      'Какой цифрой оканчивается исходное число?',
      '$5$',
      ['$0$', '$0$ или $5$'],
      sdvig,
      'Если бы оно оканчивалось нулём, второе число начиналось бы с нуля и не было бы четырёхзначным.',
    ),
};

const P15: Spec = {
  id: 'P15',
  gruppa: 'D',
  title: 'Суммы цифр числа $A$ и числа $A + k$',
  zadach: 30,
  gen: (rng) => {
    const lo = rng.pick([0, 0, 200, 350, 500, 700]);
    return {
      k: rng.pick([2, 3, 4, 7]),
      d: rng.pick([4, 5, 6, 7, 11]),
      lo,
      hi: lo === 0 ? 0 : lo + rng.pick([50, 100, 200]),
    };
  },
  tekst: (p) => {
    const gr = n(p, 'lo') === 0 ? '' : `; • число $A$ больше ${n(p, 'lo')} и меньше ${n(p, 'hi')}`;
    const vse = n(p, 'lo') === 0 ? 'двумя свойствами' : 'всеми следующими свойствами';
    return `Найдите трёхзначное число $A$, обладающее ${vse}: • сумма цифр числа $A$ делится на ${n(p, 'd')}; • сумма цифр числа $A + ${n(p, 'k')}$ делится на ${n(p, 'd')}${gr}. ${LUBOE.replace('число', 'число $A$')}`;
  },
  poisk: (p) => {
    const k = n(p, 'k');
    const d = n(p, 'd');
    const ot = n(p, 'lo') === 0 ? 100 : n(p, 'lo') + 1;
    const doX = n(p, 'lo') === 0 ? 999 : n(p, 'hi') - 1;
    /* Без перехода через десяток сумма цифр растёт на k — тогда обе
       суммы делятся на d, только если d делит k; поэтому нужен перенос. */
    const out: number[] = [];
    for (let x = ot; x <= doX; x += 1) {
      if (summaCifr(x) % d !== 0) continue;
      if (summaCifr(x + k) % d === 0) out.push(x);
    }
    return out;
  },
  vse: (p) => {
    const ot = n(p, 'lo') === 0 ? 100 : n(p, 'lo') + 1;
    const doX = n(p, 'lo') === 0 ? 999 : n(p, 'hi') - 1;
    const sc = (x: number) =>
      String(x)
        .split('')
        .reduce((a, c) => a + Number(c), 0);
    return perebor(ot, doX, (x) => sc(x) % n(p, 'd') === 0 && sc(x + n(p, 'k')) % n(p, 'd') === 0);
  },
  ishchem: (p) => [
    `Если при прибавлении $${n(p, 'k')}$ нет перехода через десяток, сумма цифр вырастает ровно на $${n(p, 'k')}$ — и обе суммы не могут делиться на $${n(p, 'd')}$. При переходе через десяток сумма цифр уменьшается на $9$ (последняя цифра «теряет» $10$, предыдущая получает $1$).`,
    `Значит, ищем $A$ с переходом: сумма цифр $A + ${n(p, 'k')}$ равна $S + ${n(p, 'k')} - 9$, где $S$ — сумма цифр $A$.`,
  ],
  proverit: (p, x) => [
    `Сумма цифр $${x}$: $${cifry(x).join(' + ')} = ${summaCifr(x)}$; сумма цифр $${x + n(p, 'k')}$: $${cifry(x + n(p, 'k')).join(' + ')} = ${summaCifr(x + n(p, 'k'))}$ — обе делятся на $${n(p, 'd')}$.`,
  ],
  podskazka: (p, _x, sdvig) =>
    vopros(
      `Как меняется сумма цифр при прибавлении $${n(p, 'k')}$, если есть переход через один десяток?`,
      `уменьшается на $${9 - n(p, 'k')}$`,
      [`увеличивается на $${n(p, 'k')}$`, `увеличивается на $${n(p, 'k') + 9}$`],
      sdvig,
      'Последняя цифра теряет $10$ и получает $k$, следующая растёт на $1$: всего $k - 9$.',
    ),
};

/* ── Наименьшее / наибольшее ───────────────────────────────────── */

const VIDY_16 = ['bez', 'odinak', 'proizv'] as const;

const P16: Spec = {
  id: 'P16',
  gruppa: 'D',
  title: 'Наименьшее или наибольшее число',
  zadach: 30,
  maxOtvetov: 2000,
  kraynee: (p) => (n(p, 'mx') === 1 ? 'max' : 'min'),
  gen: (rng): Params => {
    const v = rng.int(0, 2);
    if (v === 0)
      return { v, mx: 1, c: rng.pick([9, 8, 7]), N: rng.pick([5, 7, 9, 11, 13, 6, 4, 8, 12]) };
    if (v === 1) return { v, mx: rng.int(0, 1), N: rng.pick([37, 74, 111, 148, 222, 185]) };
    const N = rng.pick([55, 75, 45, 35]);
    const pr = rng.int(30, 110);
    return { v, mx: rng.int(0, 1), N, L: pr, R: pr + rng.pick([10, 20, 25]) };
  },
  tekst: (p) => {
    const vid = VIDY_16[n(p, 'v')] ?? 'bez';
    const kr = n(p, 'mx') === 1 ? 'наибольшее' : 'наименьшее';
    if (vid === 'bez')
      return `Найдите наибольшее трёхзначное число, в записи которого не используется цифра ${n(p, 'c')} и которое нацело делится на ${n(p, 'N')}.`;
    if (vid === 'odinak')
      return `Найдите ${kr} трёхзначное число, записанное одинаковыми цифрами и делящееся на ${n(p, 'N')}.`;
    return `Найдите ${kr} пятизначное число, кратное ${n(p, 'N')}, произведение цифр которого больше ${n(p, 'L')}, но меньше ${n(p, 'R')}.`;
  },
  poisk: (p) => {
    const vid = VIDY_16[n(p, 'v')] ?? 'bez';
    const nn = n(p, 'N');
    if (vid === 'odinak')
      return [1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => 111 * c).filter((x) => x % nn === 0);
    if (vid === 'bez') {
      const out: number[] = [];
      for (let x = Math.floor(999 / nn) * nn; x >= 100; x -= nn)
        if (!cifry(x).includes(n(p, 'c'))) out.push(x);
      return out;
    }
    const out: number[] = [];
    for (let x = Math.ceil(10000 / nn) * nn; x <= 99999; x += nn) {
      const pr = proizvCifr(x);
      if (pr > n(p, 'L') && pr < n(p, 'R')) out.push(x);
    }
    return out;
  },
  vse: (p) => {
    const vid = VIDY_16[n(p, 'v')] ?? 'bez';
    const nn = n(p, 'N');
    if (vid === 'odinak')
      return perebor(100, 999, (x) => new Set(String(x)).size === 1 && x % nn === 0);
    if (vid === 'bez')
      return perebor(100, 999, (x) => x % nn === 0 && !String(x).includes(String(n(p, 'c'))));
    return perebor(10000, 99999, (x) => {
      if (x % nn !== 0) return false;
      const pr = String(x)
        .split('')
        .reduce((a, c) => a * Number(c), 1);
      return pr > n(p, 'L') && pr < n(p, 'R');
    });
  },
  ishchem: (p) => {
    const vid = VIDY_16[n(p, 'v')] ?? 'bez';
    const nn = n(p, 'N');
    if (vid === 'odinak')
      return [
        'Трёхзначные числа из одинаковых цифр: $\\overline{aaa} = 111a = 3 \\cdot 37 \\cdot a$.',
        `Делимость на $${nn}$ зависит только от $a$: проверяем $a = 1, 2, \\ldots, 9$ ${n(p, 'mx') === 1 ? 'с конца' : 'с начала'}.`,
      ];
    if (vid === 'bez')
      return [
        `Наибольшее трёхзначное кратное $${nn}$ — $${Math.floor(999 / nn) * nn}$. Идём вниз с шагом $${nn}$, пока не встретим число без цифры $${n(p, 'c')}$.`,
      ];
    return [
      `Пятизначные кратные $${nn}$ оканчиваются на ${nn % 2 === 1 && nn % 5 === 0 ? '$5$ (на $0$ нельзя — произведение цифр стало бы нулём)' : 'нужные цифры'}. Нулей в записи нет.`,
      `Идём ${n(p, 'mx') === 1 ? 'от наибольших' : 'от наименьших'} пятизначных кратных и считаем произведение цифр.`,
    ];
  },
  proverit: (p, x) => {
    const vid = VIDY_16[n(p, 'v')] ?? 'bez';
    const nn = n(p, 'N');
    if (vid === 'proizv')
      return [
        `$${chTex(x)} : ${nn} = ${chTex(x / nn)}$; произведение цифр $${cifry(x).join(' \\cdot ')} = ${proizvCifr(x)}$, оно между $${n(p, 'L')}$ и $${n(p, 'R')}$.`,
        `${n(p, 'mx') === 1 ? 'Большие' : 'Меньшие'} пятизначные кратные $${nn}$ не подходят.`,
      ];
    return [
      `$${x} : ${nn} = ${x / nn}$.`,
      `${n(p, 'mx') === 1 ? 'Большие' : 'Меньшие'} подходящие числа не делятся на $${nn}$ или не подходят по цифрам.`,
    ];
  },
  podskazka: (p, _x, sdvig) => {
    const nn = n(p, 'N');
    if (n(p, 'v') === 1)
      return vopros(
        'На какое число делится любое трёхзначное число из одинаковых цифр?',
        '$111 = 3 \\cdot 37$',
        ['$11$', '$101$'],
        sdvig,
      );
    return podskazkaPriznak(nn, sdvig);
  },
};

export const PROTOTIPY_19: Prototip[] = [
  P01,
  P02,
  P03,
  P04,
  P05,
  P06,
  P07,
  P08,
  P09,
  P10,
  P11,
  P12,
  P13,
  P14,
  P15,
  P16,
].map(prototip);

export { priznak };
