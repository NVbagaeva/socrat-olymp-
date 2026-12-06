/**
 * База, задание №10 «Прикладная планиметрия»: прототипы тренажёра.
 *
 * Типы — по задачнику Е. А. Ширяевой (блок ФИПИ): периметр и забор,
 * площадь участка и квартиры, теорема Пифагора (экран, лестница, провод,
 * транспортёр), подобные треугольники (горка, масштаб, фонарь,
 * «журавль»), окружность (спицы, часы), средняя линия (перила). Числа
 * подбирает генератор: ответ — целое число или конечная десятичная
 * дробь, корни извлекаются нацело. Тексты — свои.
 *
 * Каждый прототип — один тип задачи; proverka считает ответ другим
 * путём (разбиением фигуры, перебором, через целые).
 */

import { slovo } from '../chisla';
import { etap, num, podobrat, vopros } from '../kirpichi';
import { ch, korenPereborom, prototip, round, t, troyka, v } from '../prikladnaya';
import type { GruppaBazy, Params, Prototip } from '../types';
import {
  risEkran,
  risFonar,
  risGorka,
  risKoleso,
  risKomnata,
  risKvartira1,
  risKvartira2,
  risLestnica,
  risPerila,
  risProvod,
  risPrud,
  risUchastok,
  risZdaniya,
  risZhuravl,
} from './ris';

export const GRUPPY_10: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Периметр и забор', znak: 'P = 2(a + b)', ton: 'green' },
  { id: 'B', nazvanie: 'Площадь участка и квартиры', znak: 'S = ab', ton: 'blue' },
  { id: 'C', nazvanie: 'Теорема Пифагора', znak: 'c^2 = a^2 + b^2', ton: 'orange' },
  {
    id: 'D',
    nazvanie: 'Подобные треугольники',
    znak: '\\tfrac{H}{h} = \\tfrac{d+t}{t}',
    ton: 'navy',
  },
  { id: 'E', nazvanie: 'Окружность и углы', znak: '360^\\circ', ton: 'terra' },
  { id: 'F', nazvanie: 'Средняя линия трапеции', znak: '\\tfrac{h_1 + h_2}{2}', ton: 'blue' },
];

/** Случайный элемент списка чисел. */
const iz = (rng: { pick<T>(x: readonly T[]): T }, xs: readonly number[]): number => rng.pick(xs);
/** Шаг 0,1 / 0,5: числа вида k / del. */
const dr = (k: number, del: number): number => round(k / del);
/** Сюжет по номеру. */
function sy<T>(spisok: readonly T[], p: Params): T {
  const s = spisok[num(p, 'v')];
  if (s === undefined) throw new Error('нет сюжета');
  return s;
}

/* ══ A. Периметр и забор ═════════════════════════════════════════ */

const REKA = [
  ['Участок земли для строительства дачи', 'вдоль реки'],
  ['Участок земли под строительство санатория', 'вдоль моря'],
  ['Территория детского лагеря', 'по берегу озера'],
] as const;

const P01 = prototip({
  id: 'P01',
  gruppa: 'A',
  title: 'Забор с трёх сторон: одна сторона — у воды',
  zadach: 30,
  gen(rng) {
    const vv = rng.int(0, 2);
    const shag = vv === 1 ? 100 : 10;
    const a = rng.int(vv === 1 ? 5 : 4, vv === 1 ? 12 : 20) * shag;
    const b = rng.int(2, Math.round(a / shag) - 1) * shag;
    return { v: vv, a, b, o: rng.int(0, 1) };
  },
  text(p) {
    const [kto, gde] = sy(REKA, p);
    const [x, y] = num(p, 'o') === 0 ? [num(p, 'a'), num(p, 'b')] : [num(p, 'b'), num(p, 'a')];
    return `${kto} имеет форму прямоугольника со сторонами ${ch(x)} м и ${ch(y)} м. Одна из больших сторон участка проходит ${gde}, а три остальные стороны нужно огородить забором. Найдите длину этого забора. Ответ дайте в метрах.`;
  },
  reshit(p, s) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    return {
      x: a + 2 * b,
      etapy: [
        etap(
          'Какие стороны огородить',
          `Вдоль воды идёт большая сторона $${t(a)}$ м — её не огораживают.`,
          `Забор: одна большая сторона и две меньшие.`,
        ),
        etap('Длина забора', `$${t(a)} + 2 \\cdot ${t(b)} = ${t(a + 2 * b)}$.`),
      ],
      hints: [
        vopros('Сколько меньших сторон нужно огородить?', 'две', ['одну', 'ни одной'], s),
        vopros(
          'Чему равна длина забора?',
          v(a + 2 * b),
          [v(2 * a + b), v(2 * (a + b))],
          s + 1,
          'Большая сторона одна — вторая идёт вдоль воды.',
        ),
      ],
    };
  },
  proverka: (p) => 2 * (num(p, 'a') + num(p, 'b')) - num(p, 'a'),
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { reka: true }),
});

const P02 = prototip({
  id: 'P02',
  gruppa: 'A',
  title: 'Забор вокруг участка с проездом',
  zadach: 30,
  gen(rng) {
    const a = rng.int(5, 18) * 5;
    const b = podobrat(
      () => rng.int(4, 16) * 5,
      (x) => x !== a,
    );
    return { a, b, g: rng.int(3, 6) };
  },
  text: (p) =>
    `Участок земли имеет форму прямоугольника со сторонами ${ch(num(p, 'a'))} м и ${ch(num(p, 'b'))} м. Найдите длину забора (в метрах), которым нужно огородить участок, оставив проезд шириной ${ch(num(p, 'g'))} м.`,
  reshit(p, s) {
    const [a, b, g] = [num(p, 'a'), num(p, 'b'), num(p, 'g')];
    const P = 2 * (a + b);
    return {
      x: P - g,
      etapy: [
        etap('Периметр участка', `$P = 2(${t(a)} + ${t(b)}) = ${t(P)}$.`),
        etap('Минус проезд', `$${t(P)} - ${t(g)} = ${t(P - g)}$.`),
      ],
      hints: [
        vopros('Чему равен периметр участка?', v(P), [v(a + b), v(a * b)], s),
        vopros(
          'Сколько метров забора нужно?',
          v(P - g),
          [v(P + g), v(P)],
          s + 2,
          'В проезде забора нет — его вычитаем.',
        ),
      ],
    };
  },
  proverka: (p) => num(p, 'a') + num(p, 'b') + num(p, 'a') + num(p, 'b') - num(p, 'g'),
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { proezd: num(p, 'g') }),
});

const P03 = prototip({
  id: 'P03',
  gruppa: 'A',
  title: 'Забор вокруг участка и перегородка: квадрат',
  zadach: 30,
  gen(rng) {
    const a = rng.int(16, 50);
    const b = podobrat(
      () => rng.int(12, 45),
      (x) => x < a && a - x >= 4,
    );
    return { a, b, o: rng.int(0, 1) };
  },
  text(p) {
    const [x, y] = num(p, 'o') === 0 ? [num(p, 'a'), num(p, 'b')] : [num(p, 'b'), num(p, 'a')];
    return `Дачный участок имеет форму прямоугольника со сторонами ${ch(x)} м и ${ch(y)} м. Хозяин хочет обнести его забором и разделить таким же забором на две части, одна из которых — квадрат. Найдите общую длину забора в метрах.`;
  },
  reshit(p, s) {
    const [a, b] = [num(p, 'a'), num(p, 'b')];
    const P = 2 * (a + b);
    return {
      x: P + b,
      etapy: [
        etap(
          'Перегородка',
          `Сторона квадрата — меньшая сторона участка, $${t(b)}$ м. Перегородка между частями тоже $${t(b)}$ м.`,
        ),
        etap(
          'Весь забор',
          `Периметр: $2(${t(a)} + ${t(b)}) = ${t(P)}$.`,
          `$${t(P)} + ${t(b)} = ${t(P + b)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Какой длины перегородка?',
          v(b),
          [v(a), v(a - b)],
          s,
          'Квадрат со стороной, равной меньшей стороне участка.',
        ),
        vopros('Общая длина забора?', v(P + b), [v(P + a), v(P)], s + 1),
      ],
    };
  },
  proverka(p) {
    const [a, b] = [num(p, 'a'), num(p, 'b')];
    /* Квадрат и оставшийся прямоугольник, общая сторона — один раз. */
    return 4 * b + 2 * (b + (a - b)) - b;
  },
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { delenie: true }),
});

const P04 = prototip({
  id: 'P04',
  gruppa: 'A',
  title: 'Изгородь вокруг участка и квадрат в углу',
  zadach: 30,
  gen(rng) {
    const a = rng.int(15, 45);
    const b = podobrat(
      () => rng.int(12, 40),
      (x) => x !== a,
    );
    const sd = rng.int(5, Math.min(a, b) - 4);
    return { a, b, sd };
  },
  text(p) {
    const [a, b, sd] = [num(p, 'a'), num(p, 'b'), num(p, 'sd')];
    return `Дачный участок имеет форму прямоугольника со сторонами ${ch(a)} м и ${ch(b)} м. Хозяин хочет обнести его изгородью и отгородить такой же изгородью в углу квадратный участок со стороной ${ch(sd)} м (см. рис.). Найдите общую длину изгороди в метрах.`;
  },
  reshit(p, s) {
    const [a, b, sd] = [num(p, 'a'), num(p, 'b'), num(p, 'sd')];
    const P = 2 * (a + b);
    return {
      x: P + 2 * sd,
      etapy: [
        etap('Периметр участка', `$2(${t(a)} + ${t(b)}) = ${t(P)}$.`),
        etap(
          'Квадрат в углу',
          `Две его стороны лежат на границе участка — там изгородь уже есть. Новых сторон две: $2 \\cdot ${t(sd)} = ${t(2 * sd)}$.`,
          `$${t(P)} + ${t(2 * sd)} = ${t(P + 2 * sd)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Сколько новых сторон квадрата нужно огородить?',
          'две',
          ['четыре', 'три'],
          s,
          'Две стороны квадрата совпадают с границей участка.',
        ),
        vopros('Общая длина изгороди?', v(P + 2 * sd), [v(P + 4 * sd), v(P)], s + 1),
      ],
    };
  },
  proverka: (p) => 2 * (num(p, 'a') + num(p, 'b')) + num(p, 'sd') + num(p, 'sd'),
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { kvadrat: num(p, 'sd') }),
});

/* ══ B. Площадь ══════════════════════════════════════════════════ */

const P05 = prototip({
  id: 'P05',
  gruppa: 'B',
  title: 'Площадь участка без дома',
  zadach: 30,
  gen(rng) {
    const a = rng.int(4, 12) * 5;
    const b = podobrat(
      () => rng.int(4, 10) * 5,
      (x) => x !== a,
    );
    const kv = rng.int(0, 1);
    const c = rng.int(5, 12);
    const e =
      kv === 1
        ? c
        : podobrat(
            () => rng.int(5, 12),
            (x) => x !== c,
          );
    return { a, b, c, e, kv };
  },
  text(p) {
    const [a, b, c, e] = [num(p, 'a'), num(p, 'b'), num(p, 'c'), num(p, 'e')];
    const dom =
      num(p, 'kv') === 1
        ? `имеет на плане форму квадрата со стороной ${ch(c)} м`
        : `на плане тоже имеет форму прямоугольника со сторонами ${ch(c)} м и ${ch(e)} м`;
    return `Дачный участок имеет форму прямоугольника со сторонами ${ch(a)} м и ${ch(b)} м. Дом, стоящий на участке, ${dom}. Найдите площадь части участка, не занятой домом. Ответ дайте в квадратных метрах.`;
  },
  reshit(p, s) {
    const [a, b, c, e] = [num(p, 'a'), num(p, 'b'), num(p, 'c'), num(p, 'e')];
    return {
      x: a * b - c * e,
      etapy: [
        etap(
          'Площади',
          `Участок: $${t(a)} \\cdot ${t(b)} = ${t(a * b)}$.`,
          `Дом: $${t(c)} \\cdot ${t(e)} = ${t(c * e)}$.`,
        ),
        etap('Без дома', `$${t(a * b)} - ${t(c * e)} = ${t(a * b - c * e)}$.`),
      ],
      hints: [
        vopros('Чему равна площадь участка?', v(a * b), [v(2 * (a + b)), v(a + b)], s),
        vopros(
          'Площадь свободной части?',
          v(a * b - c * e),
          [v(a * b + c * e), v(a * b - 2 * (c + e))],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const [a, b, c, e] = [num(p, 'a'), num(p, 'b'), num(p, 'c'), num(p, 'e')];
    /* Свободная часть — два прямоугольника. */
    return (a - c) * b + c * (b - e);
  },
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { dom: [num(p, 'c'), num(p, 'e')] }),
});

const P06 = prototip({
  id: 'P06',
  gruppa: 'B',
  title: 'Площадь участка без квадратного вольера',
  zadach: 30,
  gen(rng) {
    const a = rng.int(15, 45);
    const b = podobrat(
      () => rng.int(12, 40),
      (x) => x !== a,
    );
    return { a, b, sd: rng.int(5, Math.min(a, b) - 4) };
  },
  text(p) {
    const [a, b, sd] = [num(p, 'a'), num(p, 'b'), num(p, 'sd')];
    return `Дачный участок имеет форму прямоугольника со сторонами ${ch(a)} м и ${ch(b)} м. Хозяин отгородил в углу участка квадратный вольер со стороной ${ch(sd)} м (см. рис.). Найдите площадь оставшейся части участка. Ответ дайте в квадратных метрах.`;
  },
  reshit(p, s) {
    const [a, b, sd] = [num(p, 'a'), num(p, 'b'), num(p, 'sd')];
    return {
      x: a * b - sd * sd,
      etapy: [
        etap(
          'Площади',
          `Участок: $${t(a)} \\cdot ${t(b)} = ${t(a * b)}$.`,
          `Вольер: $${t(sd)}^2 = ${t(sd * sd)}$.`,
        ),
        etap('Оставшаяся часть', `$${t(a * b)} - ${t(sd * sd)} = ${t(a * b - sd * sd)}$.`),
      ],
      hints: [
        vopros(
          'Чему равна площадь вольера?',
          v(sd * sd),
          [v(4 * sd), v(2 * sd)],
          s,
          'Площадь квадрата — сторона в квадрате.',
        ),
        vopros(
          'Площадь оставшейся части?',
          v(a * b - sd * sd),
          [v(a * b - 4 * sd), v(a * b)],
          s + 1,
        ),
      ],
    };
  },
  proverka: (p) =>
    (num(p, 'a') - num(p, 'sd')) * num(p, 'b') + num(p, 'sd') * (num(p, 'b') - num(p, 'sd')),
  risunok: (p) => risUchastok(num(p, 'a'), num(p, 'b'), { kvadrat: num(p, 'sd') }),
});

const P07 = prototip({
  id: 'P07',
  gruppa: 'B',
  title: 'Площадь комнаты: план и измерения',
  zadach: 30,
  gen(rng) {
    const a = rng.int(3, 5);
    const b10 = podobrat(
      () => rng.int(41, 75),
      (x) => x % 10 !== 0,
    );
    const d10 = rng.int(1, 9) * (rng.next() < 0.5 ? -1 : 1);
    return { a, b: dr(b10, 10), S: dr(a * b10 + d10, 10) };
  },
  text: (p) =>
    `На плане указано, что прямоугольная комната имеет площадь ${ch(num(p, 'S'))} кв. м. Точные измерения показали, что ширина комнаты равна ${ch(num(p, 'a'))} м, а длина ${ch(num(p, 'b'))} м. На сколько квадратных метров площадь комнаты отличается от площади, указанной на плане?`,
  reshit(p, s) {
    const [a, b, S] = [num(p, 'a'), num(p, 'b'), num(p, 'S')];
    const f = round(a * b);
    const r = round(Math.abs(S - f));
    const [bol, men] = S > f ? [S, f] : [f, S];
    return {
      x: r,
      etapy: [
        etap('Настоящая площадь', `$${t(a)} \\cdot ${t(b)} = ${t(f)}$.`),
        etap('Разница', `Из большего вычитаем меньшее: $${t(bol)} - ${t(men)} = ${t(r)}$.`),
      ],
      hints: [
        vopros(
          'Чему равна настоящая площадь комнаты?',
          v(f),
          [v(round(2 * (a + b))), v(round(a + b))],
          s,
        ),
        vopros(
          'На сколько она отличается от плана?',
          v(r),
          [v(round(S + f)), v(round(r + 1))],
          s + 1,
          'Из большей площади вычитаем меньшую.',
        ),
      ],
    };
  },
  proverka: (p) =>
    Math.abs(Math.round(num(p, 'S') * 100) - num(p, 'a') * Math.round(num(p, 'b') * 100)) / 100,
  risunok: (p) => risKomnata(num(p, 'b'), num(p, 'a')),
});

const P08 = prototip({
  id: 'P08',
  gruppa: 'B',
  title: 'Квартира: площадь коридора',
  zadach: 30,
  gen(rng) {
    const kw = iz(rng, [2.5, 3, 3.5, 4]);
    const su = podobrat(
      () => iz(rng, [1.5, 2, 2.5]),
      (x) => x < kw,
    );
    return { kw, kh: iz(rng, [3.5, 4, 4.5, 5]), L: iz(rng, [4, 4.5, 5, 5.5, 6]), su };
  },
  text(p) {
    const [kw, kh, L, su] = [num(p, 'kw'), num(p, 'kh'), num(p, 'L'), num(p, 'su')];
    return `Квартира состоит из комнаты, кухни, коридора и санузла (см. чертёж). Кухня имеет размеры ${ch(kw)} м × ${ch(kh)} м, санузел — ${ch(su)} м × ${ch(su)} м, длина комнаты ${ch(L)} м. Найдите площадь коридора (в квадратных метрах).`;
  },
  reshit(p, s) {
    const [kw, L, su] = [num(p, 'kw'), num(p, 'L'), num(p, 'su')];
    const dl = round(kw + L - su);
    const x = round(dl * su);
    return {
      x,
      etapy: [
        etap(
          'Размеры коридора',
          `Ширина коридора — сторона санузла: $${t(su)}$ м.`,
          `Длина: кухня и комната вместе без санузла: $${t(kw)} + ${t(L)} - ${t(su)} = ${t(dl)}$ м.`,
        ),
        etap('Площадь', `$${t(dl)} \\cdot ${t(su)} = ${t(x)}$.`),
      ],
      hints: [
        vopros(
          'Какова длина коридора?',
          v(dl),
          [v(round(kw + L)), v(L)],
          s,
          'Нижний ряд по длине равен верхнему: кухня плюс комната.',
        ),
        vopros('Площадь коридора?', v(x), [v(round((kw + L) * su)), v(round(L * su))], s + 1),
      ],
    };
  },
  proverka(p) {
    const [kw, kh, L, su] = [num(p, 'kw'), num(p, 'kh'), num(p, 'L'), num(p, 'su')];
    /* Вся квартира минус кухня, комната и санузел. */
    return round((kw + L) * (kh + su) - kw * kh - L * kh - su * su);
  },
  risunok: (p) => risKvartira1(num(p, 'kw'), num(p, 'kh'), num(p, 'L'), num(p, 'su')),
});

const P09 = prototip({
  id: 'P09',
  gruppa: 'B',
  title: 'Квартира: площадь первой комнаты',
  zadach: 30,
  gen(rng) {
    const kw = iz(rng, [3, 3.5, 4, 4.5]);
    const h = iz(rng, [3, 3.5, 4]);
    const r2 = iz(rng, [3.5, 4, 4.5, 5]);
    const r1 = iz(rng, [4, 4.5, 5, 5.5, 6]);
    const suw = iz(rng, [1.5, 2, 2.5]);
    const suh = iz(rng, [1.5, 2]);
    return { kw, h, r2, suw, suh, kor: round(kw + r1 + r2 - suw) };
  },
  text(p) {
    const [kw, h, r2] = [num(p, 'kw'), num(p, 'h'), num(p, 'r2')];
    const [suw, suh, kor] = [num(p, 'suw'), num(p, 'suh'), num(p, 'kor')];
    return `Квартира состоит из двух комнат, кухни, коридора и санузла (см. чертёж). Кухня имеет размеры ${ch(h)} м × ${ch(kw)} м, вторая комната — ${ch(h)} м × ${ch(r2)} м, санузел — ${ch(suh)} м × ${ch(suw)} м, длина коридора ${ch(kor)} м. Найдите площадь первой комнаты (в квадратных метрах).`;
  },
  reshit(p, s) {
    const [kw, h, r2, suw, kor] = [
      num(p, 'kw'),
      num(p, 'h'),
      num(p, 'r2'),
      num(p, 'suw'),
      num(p, 'kor'),
    ];
    const dl = round(suw + kor);
    const r1 = round(dl - kw - r2);
    const x = round(r1 * h);
    return {
      x,
      etapy: [
        etap(
          'Длина квартиры',
          `Нижний ряд: санузел и коридор: $${t(suw)} + ${t(kor)} = ${t(dl)}$ м.`,
        ),
        etap(
          'Первая комната',
          `Её длина: $${t(dl)} - ${t(kw)} - ${t(r2)} = ${t(r1)}$ м, ширина — $${t(h)}$ м.`,
          `Площадь: $${t(r1)} \\cdot ${t(h)} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Какова длина первой комнаты?',
          v(r1),
          [v(round(kor - kw - r2)), v(round(dl - kw))],
          s,
          'Длина квартиры — санузел плюс коридор.',
        ),
        vopros(
          'Площадь первой комнаты?',
          v(x),
          [v(round(r1 * (h + num(p, 'suh')))), v(round(kor * h))],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const [kw, h, r2, suw, kor] = [
      num(p, 'kw'),
      num(p, 'h'),
      num(p, 'r2'),
      num(p, 'suw'),
      num(p, 'kor'),
    ];
    /* Площадь верхнего ряда минус кухня и вторая комната. */
    return round((suw + kor) * h - kw * h - r2 * h);
  },
  risunok: (p) =>
    risKvartira2(
      num(p, 'kw'),
      num(p, 'h'),
      num(p, 'r2'),
      num(p, 'suw'),
      num(p, 'suh'),
      num(p, 'kor'),
    ),
});

const P10 = prototip({
  id: 'P10',
  gruppa: 'B',
  title: 'Общий пруд двух садоводов',
  zadach: 30,
  gen(rng) {
    const a = rng.int(20, 40);
    const b = rng.int(20, 40);
    return { a, b, S: rng.int(60, 150) * 2 };
  },
  text: (p) =>
    `Два садовода, у которых прямоугольные участки размером ${ch(num(p, 'a'))} м на ${ch(num(p, 'b'))} м с общей границей, сделали общий круглый пруд площадью ${ch(num(p, 'S'))} кв. м (см. чертёж). Граница участков проходит точно через центр пруда. Какова площадь (в квадратных метрах) оставшейся части участка каждого садовода?`,
  reshit(p, s) {
    const [a, b, S] = [num(p, 'a'), num(p, 'b'), num(p, 'S')];
    return {
      x: a * b - S / 2,
      etapy: [
        etap(
          'Половина пруда',
          `Граница делит пруд пополам: у каждого $${t(S)} : 2 = ${t(S / 2)}$ кв. м.`,
        ),
        etap(
          'Остаток участка',
          `$${t(a)} \\cdot ${t(b)} - ${t(S / 2)} = ${t(a * b)} - ${t(S / 2)} = ${t(a * b - S / 2)}$.`,
        ),
      ],
      hints: [
        vopros('Какая часть пруда на одном участке?', v(S / 2), [v(S), v(S / 4)], s),
        vopros(
          'Площадь оставшейся части участка?',
          v(a * b - S / 2),
          [v(a * b - S), v(2 * a * b - S)],
          s + 1,
        ),
      ],
    };
  },
  proverka: (p) => (2 * num(p, 'a') * num(p, 'b') - num(p, 'S')) / 2,
  risunok: (p) => risPrud(num(p, 'a'), num(p, 'b')),
});

const DOSHCHECHKI = [
  [10, 40],
  [20, 30],
  [10, 50],
  [15, 60],
  [20, 50],
  [10, 30],
  [25, 50],
  [20, 40],
] as const;

const P11 = prototip({
  id: 'P11',
  gruppa: 'B',
  title: 'Сколько дощечек паркета',
  zadach: 30,
  gen(rng) {
    return podobrat(
      () => {
        const [p0, q0] = rng.pick(DOSHCHECHKI);
        const A = dr(rng.int(6, 18), 2);
        const B = dr(rng.int(6, 20), 2);
        return { A, B, p: p0, q: q0 };
      },
      ({ A, B, p, q }) => A !== B && Math.round(A * 100) % p === 0 && Math.round(B * 100) % q === 0,
    );
  },
  text: (p) =>
    `Пол комнаты, имеющей форму прямоугольника со сторонами ${ch(num(p, 'A'))} м и ${ch(num(p, 'B'))} м, нужно покрыть паркетом из прямоугольных дощечек со сторонами ${ch(num(p, 'p'))} см и ${ch(num(p, 'q'))} см. Сколько потребуется таких дощечек?`,
  reshit(p, s) {
    const [A, B, a, b] = [num(p, 'A'), num(p, 'B'), num(p, 'p'), num(p, 'q')];
    const SA = Math.round(A * 100) * Math.round(B * 100);
    const Sd = a * b;
    return {
      x: SA / Sd,
      etapy: [
        etap(
          'В сантиметрах',
          `Пол: $${t(A * 100)} \\cdot ${t(B * 100)} = ${t(SA)}$ см$^2$.`,
          `Дощечка: $${t(a)} \\cdot ${t(b)} = ${t(Sd)}$ см$^2$.`,
        ),
        etap('Сколько дощечек', `$${t(SA)} : ${t(Sd)} = ${t(SA / Sd)}$.`),
      ],
      hints: [
        vopros(
          'Сколько квадратных сантиметров в одном квадратном метре?',
          v(10000),
          [v(100), v(1000)],
          s,
          '1 м = 100 см, поэтому 1 м$^2$ = $100 \\cdot 100$ см$^2$.',
        ),
        vopros('Сколько дощечек нужно?', v(SA / Sd), [v((SA / Sd) * 2), v(SA / Sd / 2)], s + 1),
      ],
    };
  },
  proverka(p) {
    const [A, B, a, b] = [num(p, 'A'), num(p, 'B'), num(p, 'p'), num(p, 'q')];
    /* Рядами: вдоль одной стороны и вдоль другой. */
    return (Math.round(A * 100) / a) * (Math.round(B * 100) / b);
  },
});

const P12 = prototip({
  id: 'P12',
  gruppa: 'B',
  title: 'Сколько кафельных плиток',
  zadach: 30,
  gen(rng) {
    return podobrat(
      () => ({
        sd: rng.pick([10, 15, 20, 25, 30]),
        A: dr(rng.int(20, 45), 10),
        B: dr(rng.int(20, 45), 10),
      }),
      ({ sd, A, B }) => A !== B && Math.round(A * 100) % sd === 0 && Math.round(B * 100) % sd === 0,
    );
  },
  text: (p) =>
    `Сколько потребуется кафельных плиток квадратной формы со стороной ${ch(num(p, 'sd'))} см, чтобы облицевать ими стену в форме прямоугольника со сторонами ${ch(num(p, 'A'))} м и ${ch(num(p, 'B'))} м?`,
  reshit(p, s) {
    const [sd, A, B] = [num(p, 'sd'), num(p, 'A'), num(p, 'B')];
    const na = Math.round(A * 100) / sd;
    const nb = Math.round(B * 100) / sd;
    return {
      x: na * nb,
      etapy: [
        etap(
          'Плиток в ряду',
          `$${t(A * 100)} : ${t(sd)} = ${t(na)}$ и $${t(B * 100)} : ${t(sd)} = ${t(nb)}$.`,
        ),
        etap('Всего', `$${t(na)} \\cdot ${t(nb)} = ${t(na * nb)}$.`),
      ],
      hints: [
        vopros(
          'Сколько плиток укладывается вдоль первой стороны?',
          v(na),
          [v(round((A * 10) / sd)), v(nb + na)],
          s,
          'Переведи метры в сантиметры: умножь на 100.',
        ),
        vopros('Сколько всего плиток?', v(na * nb), [v(na + nb), v(2 * (na + nb))], s + 1),
      ],
    };
  },
  proverka: (p) =>
    (Math.round(num(p, 'A') * 100) * Math.round(num(p, 'B') * 100)) / num(p, 'sd') ** 2,
});

/* ══ C. Теорема Пифагора ═════════════════════════════════════════ */

const EKRANY = ['телевизора', 'ноутбука', 'монитора'] as const;

const P13 = prototip({
  id: 'P13',
  gruppa: 'C',
  title: 'Экран: диагональ и сторона',
  zadach: 30,
  gen(rng) {
    const [w, h, d] = troyka(
      rng,
      [1, 2, 3, 4, 5, 6, 7, 8, 10],
      (a, b, c) => c >= 25 && c <= 130 && a > b,
    );
    return { v: rng.int(0, 2), w, h, d, isk: rng.int(0, 1) };
  },
  text(p) {
    const [w, h, d] = [num(p, 'w'), num(p, 'h'), num(p, 'd')];
    const [dano, iskomoe] =
      num(p, 'isk') === 0
        ? [`ширина экрана — ${ch(w)} см`, 'высоту']
        : [`высота экрана — ${ch(h)} см`, 'ширину'];
    return `Диагональ прямоугольного экрана ${sy(EKRANY, p)} равна ${ch(d)} см, а ${dano}. Найдите ${iskomoe} экрана. Ответ дайте в сантиметрах.`;
  },
  reshit(p, s) {
    const [w, h, d] = [num(p, 'w'), num(p, 'h'), num(p, 'd')];
    const [a, x] = num(p, 'isk') === 0 ? [w, h] : [h, w];
    return {
      x,
      etapy: [
        etap('Прямоугольный треугольник', `Диагональ — гипотенуза, стороны экрана — катеты.`),
        etap(
          'Теорема Пифагора',
          `$x^2 = ${t(d)}^2 - ${t(a)}^2 = ${t(d * d)} - ${t(a * a)} = ${t(x * x)}$.`,
          `$x = \\sqrt{${t(x * x)}} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros('Что в этом треугольнике гипотенуза?', 'диагональ', ['ширина', 'высота'], s),
        vopros(
          'Чему равен квадрат искомой стороны?',
          v(x * x),
          [v(d * d + a * a), v(d - a)],
          s + 1,
          'Из квадрата гипотенузы вычитаем квадрат известного катета.',
        ),
      ],
    };
  },
  proverka: (p) => {
    const a = num(p, 'isk') === 0 ? num(p, 'w') : num(p, 'h');
    return korenPereborom(num(p, 'd') ** 2 - a * a, 1);
  },
  risunok(p) {
    const isk = num(p, 'isk');
    return risEkran(isk === 0 ? num(p, 'w') : '?', isk === 0 ? '?' : num(p, 'h'), num(p, 'd'), {
      w: num(p, 'w'),
      h: num(p, 'h'),
    });
  },
});

const P14 = prototip({
  id: 'P14',
  gruppa: 'C',
  title: 'Пожарная лестница у окна',
  zadach: 16,
  gen(rng) {
    const [h, x, L] = troyka(
      rng,
      [0.5, 1, 1.5, 2, 2.5, 3, 4, 5],
      (a, b, c) => c >= 5 && c <= 30 && a > b,
    );
    return { h, x, L };
  },
  text: (p) =>
    `Пожарную лестницу длиной ${ch(num(p, 'L'))} м приставили к окну дома. Нижний конец лестницы отстоит от стены на ${ch(num(p, 'x'))} м. На какой высоте находится верхний конец лестницы? Ответ дайте в метрах.`,
  reshit(p, s) {
    const [x, L] = [num(p, 'x'), num(p, 'L')];
    const h2 = round(L * L - x * x);
    const h = Math.sqrt(h2);
    return {
      x: h,
      etapy: [
        etap('Прямоугольный треугольник', 'Лестница — гипотенуза, стена и земля — катеты.'),
        etap(
          'Теорема Пифагора',
          `$h^2 = ${t(L)}^2 - ${t(x)}^2 = ${t(round(L * L))} - ${t(round(x * x))} = ${t(h2)}$.`,
          `$h = ${t(h)}$.`,
        ),
      ],
      hints: [
        vopros('Что здесь гипотенуза?', 'лестница', ['стена', 'земля'], s),
        vopros('Чему равен $h^2$?', v(h2), [v(round(L * L + x * x)), v(round(L - x))], s + 1),
      ],
    };
  },
  proverka: (p) => korenPereborom(num(p, 'L') ** 2 - num(p, 'x') ** 2),
  risunok: (p) => risLestnica(num(p, 'x'), '?', num(p, 'L'), { x: num(p, 'x'), h: num(p, 'h') }),
});

const P15 = prototip({
  id: 'P15',
  gruppa: 'C',
  title: 'Провод от столба к дому: длина',
  zadach: 30,
  gen(rng) {
    const [d, r] = troyka(
      rng,
      [1, 2, 3],
      (a, b, c) => a >= 6 && a <= 24 && b >= 3 && b <= 14 && c <= 30,
    );
    const h = rng.int(3, 7);
    return { d, h, H: h + r };
  },
  text: (p) =>
    `От столба высотой ${ch(num(p, 'H'))} м к дому натянут провод, который крепится на высоте ${ch(num(p, 'h'))} м от земли (см. рисунок). Расстояние от дома до столба ${ch(num(p, 'd'))} м. Найдите длину провода. Ответ дайте в метрах.`,
  reshit(p, s) {
    const [d, h, H] = [num(p, 'd'), num(p, 'h'), num(p, 'H')];
    const r = H - h;
    const L = Math.sqrt(d * d + r * r);
    return {
      x: L,
      etapy: [
        etap(
          'Катеты',
          `Горизонтальный: $${t(d)}$ м. Вертикальный — разность высот: $${t(H)} - ${t(h)} = ${t(r)}$ м.`,
        ),
        etap(
          'Теорема Пифагора',
          `$L^2 = ${t(d)}^2 + ${t(r)}^2 = ${t(d * d + r * r)}$, $L = ${t(L)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Чему равен вертикальный катет?',
          v(r),
          [v(H), v(H + h)],
          s,
          'Провод крепится не к земле, а на высоте — берём разность высот.',
        ),
        vopros(
          'Длина провода?',
          v(L),
          [v(d + r), v(Math.round(Math.sqrt(d * d + H * H) * 10) / 10)],
          s + 1,
        ),
      ],
    };
  },
  proverka: (p) => korenPereborom(num(p, 'd') ** 2 + (num(p, 'H') - num(p, 'h')) ** 2, 1),
  risunok: (p) =>
    risProvod(num(p, 'H'), num(p, 'h'), num(p, 'd'), '?', {
      H: num(p, 'H'),
      h: num(p, 'h'),
      d: num(p, 'd'),
    }),
});

const P16 = prototip({
  id: 'P16',
  gruppa: 'C',
  title: 'Провод от столба к дому: высота столба',
  zadach: 30,
  gen(rng) {
    const [d, r, L] = troyka(
      rng,
      [1, 2, 3],
      (a, b, c) => a >= 6 && a <= 24 && b >= 3 && b <= 14 && c <= 30,
    );
    return { d, L, h: rng.int(2, 7), r0: r };
  },
  text: (p) =>
    `От столба к дому натянут провод длиной ${ch(num(p, 'L'))} м, который закреплён на стене дома на высоте ${ch(num(p, 'h'))} м от земли (см. рисунок). Найдите высоту столба, если расстояние от дома до столба равно ${ch(num(p, 'd'))} м. Ответ дайте в метрах.`,
  reshit(p, s) {
    const [d, L, h] = [num(p, 'd'), num(p, 'L'), num(p, 'h')];
    const r2 = L * L - d * d;
    const r = Math.sqrt(r2);
    return {
      x: h + r,
      etapy: [
        etap(
          'Разность высот',
          `Катет $x$: $x^2 = ${t(L)}^2 - ${t(d)}^2 = ${t(r2)}$, $x = ${t(r)}$ м.`,
        ),
        etap(
          'Высота столба',
          `Столб выше точки крепления на $${t(r)}$ м: $${t(h)} + ${t(r)} = ${t(h + r)}$.`,
        ),
      ],
      hints: [
        vopros('На сколько столб выше точки крепления?', v(r), [v(L - d), v(h + d)], s),
        vopros(
          'Высота столба?',
          v(h + r),
          [v(r), v(r - h)],
          s + 1,
          'К разности высот прибавь высоту крепления.',
        ),
      ],
    };
  },
  proverka: (p) => num(p, 'h') + korenPereborom(num(p, 'L') ** 2 - num(p, 'd') ** 2, 1),
  risunok: (p) =>
    risProvod('?', num(p, 'h'), num(p, 'd'), num(p, 'L'), {
      H: num(p, 'h') + num(p, 'r0'),
      h: num(p, 'h'),
      d: num(p, 'd'),
    }),
});

const P17 = prototip({
  id: 'P17',
  gruppa: 'C',
  title: 'Транспортёр между зданиями',
  zadach: 30,
  gen(rng) {
    const [d, r] = troyka(
      rng,
      [1, 2, 3],
      (a, b, c) => a >= 8 && a <= 24 && b >= 4 && b <= 16 && c <= 30,
    );
    const h2 = rng.int(3, 7);
    return { d, h1: h2 + r, h2 };
  },
  text: (p) =>
    `Между зданиями завода и склада, стоящими на расстоянии ${ch(num(p, 'd'))} м друг от друга, установлен уличный транспортёр для подачи материалов. Края креплений транспортёра находятся на высоте ${ch(num(p, 'h1'))} м и ${ch(num(p, 'h2'))} м от земли. Найдите длину транспортёра. Ответ дайте в метрах.`,
  reshit(p, s) {
    const [d, h1, h2] = [num(p, 'd'), num(p, 'h1'), num(p, 'h2')];
    const r = h1 - h2;
    const L = Math.sqrt(d * d + r * r);
    return {
      x: L,
      etapy: [
        etap(
          'Катеты',
          `Расстояние $${t(d)}$ м и разность высот $${t(h1)} - ${t(h2)} = ${t(r)}$ м.`,
        ),
        etap(
          'Теорема Пифагора',
          `$L^2 = ${t(d)}^2 + ${t(r)}^2 = ${t(d * d + r * r)}$, $L = ${t(L)}$.`,
        ),
      ],
      hints: [
        vopros('Чему равна разность высот креплений?', v(r), [v(h1 + h2), v(h1)], s),
        vopros('Длина транспортёра?', v(L), [v(d + r), v(round(L + 1))], s + 1),
      ],
    };
  },
  proverka: (p) => korenPereborom(num(p, 'd') ** 2 + (num(p, 'h1') - num(p, 'h2')) ** 2, 1),
  risunok: (p) => risZdaniya(num(p, 'd'), num(p, 'h1'), num(p, 'h2')),
});

/* ══ D. Подобные треугольники ════════════════════════════════════ */

const P18 = prototip({
  id: 'P18',
  gruppa: 'D',
  title: 'Столб посередине детской горки',
  zadach: 20,
  gen: (rng) => ({ h: dr(rng.int(8, 30), 5) }),
  text: (p) =>
    `Столб подпирает детскую горку посередине (см. рисунок). Найдите высоту $l$ этого столба, если высота $h$ горки равна ${ch(num(p, 'h'))} м. Ответ дайте в метрах.`,
  reshit(p, s) {
    const h = num(p, 'h');
    return {
      x: h / 2,
      etapy: [
        etap(
          'Средняя линия',
          'Столб стоит посередине и параллелен высоте горки — это средняя линия треугольника.',
        ),
        etap('Высота столба', `$l = \\dfrac{h}{2} = \\dfrac{${t(h)}}{2} = ${t(h / 2)}$.`),
      ],
      hints: [
        vopros('Во сколько раз столб ниже горки?', 'в 2 раза', ['в 3 раза', 'в 4 раза'], s),
        vopros('Чему равна высота столба?', v(h / 2), [v(h), v(round(h / 4))], s + 1),
      ],
    };
  },
  proverka: (p) => round(num(p, 'h') * 0.5),
  risunok: (p) => risGorka(num(p, 'h'), '?'),
});

const P19 = prototip({
  id: 'P19',
  gruppa: 'D',
  title: 'Масштаб карты',
  zadach: 30,
  gen: (rng) => ({
    k: iz(rng, [1.5, 2, 2.5, 3, 4, 4.5, 5, 5.5, 6, 7.5, 8, 8.5, 12, 15]),
    l: rng.int(3, 24),
  }),
  text: (p) =>
    `Масштаб карты такой, что в одном сантиметре ${ch(num(p, 'k'))} км. Чему равно расстояние между городами $A$ и $B$ (в км), если на карте оно составляет ${ch(num(p, 'l'))} см?`,
  reshit(p, s) {
    const [k, l] = [num(p, 'k'), num(p, 'l')];
    return {
      x: round(k * l),
      etapy: [
        etap(
          'Умножаем',
          `Каждый сантиметр карты — это $${t(k)}$ км: $${t(k)} \\cdot ${t(l)} = ${t(round(k * l))}$.`,
        ),
      ],
      hints: [
        vopros('Какое действие нужно?', 'умножить', ['разделить', 'сложить'], s),
        vopros(
          'Расстояние между городами?',
          v(round(k * l)),
          [v(round(k + l)), v(round(k * l + k))],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    let x = 0;
    for (let i = 0; i < num(p, 'l'); i += 1) x += num(p, 'k');
    return round(x);
  },
});

/** Фонарь: H/h = (d + t)/t. Числа подбираются через целые десятые. */
function fonar(rng: { int(a: number, b: number): number; pick<T>(x: readonly T[]): T }) {
  return podobrat(
    () => {
      const h = rng.pick([1.5, 1.6, 1.7, 1.8, 1.9, 2]);
      const t10 = rng.int(10, 80);
      const d10 = rng.int(20, 160);
      return { h, t: dr(t10, 10), d: dr(d10, 10), H: round((h * (d10 + t10)) / t10) };
    },
    ({ H, d, t: tt }) =>
      H >= 3 && H <= 12 && Math.abs(H * 10 - Math.round(H * 10)) < 1e-9 && d > tt,
  );
}

const P20 = prototip({
  id: 'P20',
  gruppa: 'D',
  title: 'Фонарь: высота фонаря',
  zadach: 30,
  gen: (rng) => fonar(rng),
  text: (p) =>
    `Человек ростом ${ch(num(p, 'h'))} м стоит на расстоянии ${ch(num(p, 'd'))} м от уличного фонаря. При этом длина тени человека равна ${ch(num(p, 't'))} м. Определите высоту фонаря (в метрах).`,
  reshit(p, s) {
    const [h, d, tt] = [num(p, 'h'), num(p, 'd'), num(p, 't')];
    const H = round((h * (d + tt)) / tt);
    return {
      x: H,
      etapy: [
        etap(
          'Подобные треугольники',
          `Фонарь и конец тени, человек и конец тени: $\\dfrac{H}{h} = \\dfrac{d + t}{t}$.`,
        ),
        etap('Считаем', `$H = \\dfrac{${t(h)} \\cdot ${t(round(d + tt))}}{${t(tt)}} = ${t(H)}$.`),
      ],
      hints: [
        vopros(
          'Чему равно отношение $\\dfrac{H}{h}$?',
          '$\\dfrac{d+t}{t}$',
          ['$\\dfrac{d}{t}$', '$\\dfrac{t}{d}$'],
          s,
          'Большой треугольник — от фонаря до конца тени: его основание $d + t$.',
        ),
        vopros('Высота фонаря?', v(H), [v(round(h * (d + tt))), v(round(h + d))], s + 1),
      ],
    };
  },
  proverka: (p) => round(num(p, 'h') + (num(p, 'h') * num(p, 'd')) / num(p, 't')),
  risunok: (p) =>
    risFonar('?', num(p, 'h'), num(p, 'd'), num(p, 't'), {
      H: num(p, 'H'),
      h: num(p, 'h'),
      d: num(p, 'd'),
      t: num(p, 't'),
    }),
});

const P21 = prototip({
  id: 'P21',
  gruppa: 'D',
  title: 'Фонарь: рост человека',
  zadach: 30,
  gen: (rng) => fonar(rng),
  text: (p) =>
    `Человек стоит на расстоянии ${ch(num(p, 'd'))} м от столба, на котором висит фонарь на высоте ${ch(num(p, 'H'))} м. Длина тени человека равна ${ch(num(p, 't'))} м. Какого роста человек (в метрах)?`,
  reshit(p, s) {
    const [H, d, tt] = [num(p, 'H'), num(p, 'd'), num(p, 't')];
    const h = round((H * tt) / (d + tt));
    return {
      x: h,
      etapy: [
        etap('Подобные треугольники', `$\\dfrac{h}{H} = \\dfrac{t}{d + t}$.`),
        etap('Считаем', `$h = \\dfrac{${t(H)} \\cdot ${t(tt)}}{${t(round(d + tt))}} = ${t(h)}$.`),
      ],
      hints: [
        vopros(
          'Чему равно отношение $\\dfrac{h}{H}$?',
          '$\\dfrac{t}{d+t}$',
          ['$\\dfrac{t}{d}$', '$\\dfrac{d}{d+t}$'],
          s,
        ),
        vopros('Рост человека?', v(h), [v(round(H / 2)), v(round(h + 1))], s + 1),
      ],
    };
  },
  proverka: (p) => round(num(p, 'H') - (num(p, 'H') * num(p, 'd')) / (num(p, 'd') + num(p, 't'))),
  risunok: (p) =>
    risFonar(num(p, 'H'), '?', num(p, 'd'), num(p, 't'), {
      H: num(p, 'H'),
      h: num(p, 'h'),
      d: num(p, 'd'),
      t: num(p, 't'),
    }),
});

const P22 = prototip({
  id: 'P22',
  gruppa: 'D',
  title: 'Фонарь: расстояние до столба',
  zadach: 30,
  gen: (rng) => fonar(rng),
  text: (p) =>
    `На каком расстоянии (в метрах) от фонаря стоит человек ростом ${ch(num(p, 'h'))} м, если длина его тени равна ${ch(num(p, 't'))} м, а фонарь висит на высоте ${ch(num(p, 'H'))} м?`,
  reshit(p, s) {
    const [H, h, tt] = [num(p, 'H'), num(p, 'h'), num(p, 't')];
    const vs = round((H * tt) / h);
    const d = round(vs - tt);
    return {
      x: d,
      etapy: [
        etap(
          'Подобные треугольники',
          `$\\dfrac{d + t}{t} = \\dfrac{H}{h}$, откуда $d + t = \\dfrac{${t(H)} \\cdot ${t(tt)}}{${t(h)}} = ${t(vs)}$.`,
        ),
        etap('Расстояние', `$d = ${t(vs)} - ${t(tt)} = ${t(d)}$.`),
      ],
      hints: [
        vopros('Чему равно $d + t$?', v(vs), [v(round(vs + tt)), v(round(H * tt))], s),
        vopros(
          'Расстояние до фонаря?',
          v(d),
          [v(vs), v(round(vs + tt))],
          s + 1,
          'Из $d + t$ вычти длину тени.',
        ),
      ],
    };
  },
  proverka: (p) => round((num(p, 't') * (num(p, 'H') - num(p, 'h'))) / num(p, 'h')),
  risunok: (p) =>
    risFonar(num(p, 'H'), num(p, 'h'), '?', num(p, 't'), {
      H: num(p, 'H'),
      h: num(p, 'h'),
      d: num(p, 'd'),
      t: num(p, 't'),
    }),
});

const P23 = prototip({
  id: 'P23',
  gruppa: 'D',
  title: 'Колодец с «журавлём»',
  zadach: 30,
  gen(rng) {
    return podobrat(
      () => {
        const a = rng.pick([1, 1.5, 2, 2.5, 3]);
        const b = dr(rng.int(6, 16), 2);
        const x = dr(rng.int(1, 4), 2);
        return { a, b, x, vverh: rng.int(0, 1) };
      },
      ({ a, b, x }) =>
        b > a + 1 &&
        x < a &&
        Math.abs(((x * b) / a) * 100 - Math.round(((x * b) / a) * 100)) < 1e-9,
    );
  },
  text(p) {
    const [a, b, x] = [num(p, 'a'), num(p, 'b'), num(p, 'x')];
    const [d1, d2] =
      num(p, 'vverh') === 0 ? ['опустится', 'поднимется'] : ['поднимется', 'опустится'];
    return `На рисунке изображён колодец с «журавлём». Короткое плечо имеет длину ${ch(a)} м, а длинное — ${ch(b)} м. На сколько метров ${d1} конец длинного плеча, когда конец короткого ${d2} на ${ch(x)} м?`;
  },
  reshit(p, s) {
    const [a, b, x] = [num(p, 'a'), num(p, 'b'), num(p, 'x')];
    const y = round((x * b) / a);
    return {
      x: y,
      etapy: [
        etap(
          'Подобные треугольники',
          `Концы плеч описывают подобные треугольники: $\\dfrac{y}{${t(x)}} = \\dfrac{${t(b)}}{${t(a)}}$.`,
        ),
        etap('Считаем', `$y = \\dfrac{${t(x)} \\cdot ${t(b)}}{${t(a)}} = ${t(y)}$.`),
      ],
      hints: [
        vopros(
          'Как связаны смещения концов плеч?',
          'во столько раз, во сколько плечи различаются по длине',
          ['они равны', 'смещения различаются на разность плеч'],
          s,
        ),
        vopros(
          'На сколько сместится конец длинного плеча?',
          v(y),
          [v(round(x * b)), v(round(x + b - a))],
          s + 1,
        ),
      ],
    };
  },
  proverka: (p) => round(num(p, 'x') * (num(p, 'b') / num(p, 'a'))),
  risunok: (p) => risZhuravl(num(p, 'a'), num(p, 'b')),
});

/* ══ E. Окружность ═══════════════════════════════════════════════ */

const SPICY = [
  4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30, 32, 36, 40, 45, 48, 50, 60, 72, 80, 90,
];

const P24 = prototip({
  id: 'P24',
  gruppa: 'E',
  title: 'Колесо: угол между спицами',
  zadach: 20,
  gen: (rng) => ({ n: iz(rng, SPICY) }),
  text: (p) =>
    `Колесо имеет ${ch(num(p, 'n'))} ${slovo(num(p, 'n'), ['спицу', 'спицы', 'спиц'])}. Углы между соседними спицами равны. Найдите величину угла (в градусах), который образуют две соседние спицы.`,
  reshit(p, s) {
    const n = num(p, 'n');
    return {
      x: 360 / n,
      etapy: [
        etap(
          'Полный оборот',
          `Спицы делят $360^\\circ$ на $${t(n)}$ равных углов: $360 : ${t(n)} = ${t(360 / n)}$.`,
        ),
      ],
      hints: [
        vopros('Сколько градусов в полном обороте?', v(360), [v(180), v(90)], s),
        vopros('Угол между соседними спицами?', v(360 / n), [v(180 / n), v(360 - 360 / n)], s + 1),
      ],
    };
  },
  proverka(p) {
    /* В сотых долях градуса: 36000 делится на n нацело. */
    let u = 0;
    while (u * num(p, 'n') < 36000) u += 1;
    return u / 100;
  },
  risunok: (p) => risKoleso(num(p, 'n'), '?'),
});

const UGLY = [4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45, 60, 72];

const P25 = prototip({
  id: 'P25',
  gruppa: 'E',
  title: 'Колесо: число спиц по углу',
  zadach: 15,
  gen: (rng) => {
    const u = iz(rng, UGLY);
    return { u, n0: 5 + (u % 4) };
  },
  text: (p) =>
    `На рисунке показано колесо с ${ch(num(p, 'n0'))} спицами. Сколько будет спиц в колесе, если угол между соседними спицами в нём будет равен ${ch(num(p, 'u'))}°?`,
  reshit(p, s) {
    const u = num(p, 'u');
    return {
      x: 360 / u,
      etapy: [
        etap(
          'Полный оборот',
          `Углов между соседними спицами столько же, сколько спиц: $360 : ${t(u)} = ${t(360 / u)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Какое действие нужно?',
          'разделить 360 на угол',
          ['умножить 360 на угол', 'разделить 180 на угол'],
          s,
        ),
        vopros('Сколько спиц?', v(360 / u), [v(180 / u), v(360 / u + 1)], s + 1),
      ],
    };
  },
  proverka(p) {
    let n = 0;
    let sum = 0;
    while (sum < 360) {
      sum += num(p, 'u');
      n += 1;
    }
    return n;
  },
  risunok: (p) => risKoleso(num(p, 'n0'), null),
});

const P26 = prototip({
  id: 'P26',
  gruppa: 'E',
  title: 'Угол между стрелками часов',
  zadach: 20,
  gen: (rng) => ({
    h: podobrat(
      () => rng.int(1, 23),
      (x) => x !== 12,
    ),
  }),
  text: (p) =>
    `Какой наименьший угол (в градусах) образуют минутная и часовая стрелки часов в ${num(p, 'h')}:00?`,
  reshit(p, s) {
    const h = num(p, 'h') % 12;
    const k = Math.min(h, 12 - h);
    return {
      x: 30 * k,
      etapy: [
        etap(
          'Одно деление',
          'Циферблат делится на 12 часов: между соседними числами $360^\\circ : 12 = 30^\\circ$.',
        ),
        etap(
          'Угол',
          `Минутная стрелка на 12, часовая — на ${h}. Меньший угол — $${t(k)}$ ${slovo(k, ['деление', 'деления', 'делений'])}: $${t(k)} \\cdot 30 = ${t(30 * k)}$.`,
        ),
      ],
      hints: [
        vopros('Сколько градусов между соседними числами циферблата?', v(30), [v(15), v(60)], s),
        vopros(
          'Наименьший угол между стрелками?',
          v(30 * k),
          [v(360 - 30 * k), v(6 * k)],
          s + 1,
          'Берём меньший из двух углов: не больше $180^\\circ$.',
        ),
      ],
    };
  },
  proverka(p) {
    const u = (num(p, 'h') * 30) % 360;
    return u > 180 ? 360 - u : u;
  },
});

/* ══ F. Средняя линия трапеции ═══════════════════════════════════ */

const P27 = prototip({
  id: 'P27',
  gruppa: 'F',
  title: 'Перила лестницы и столб посередине',
  zadach: 30,
  gen(rng) {
    const h1 = dr(rng.int(20, 32), 20);
    const h2 = podobrat(
      () => dr(rng.int(36, 52), 20),
      (x) => x - h1 >= 0.5,
    );
    return { h1, h2 };
  },
  text: (p) =>
    `Перила лестницы дачного дома для надёжности укреплены посередине вертикальным столбом. Найдите высоту $l$ этого столба, если наименьшая высота $h_1$ перил равна ${ch(num(p, 'h1'))} м, а наибольшая высота $h_2$ равна ${ch(num(p, 'h2'))} м. Ответ дайте в метрах.`,
  reshit(p, s) {
    const [h1, h2] = [num(p, 'h1'), num(p, 'h2')];
    const l = round((h1 + h2) / 2);
    return {
      x: l,
      etapy: [
        etap(
          'Средняя линия',
          'Крайние столбики — основания трапеции, столб посередине — её средняя линия.',
        ),
        etap(
          'Считаем',
          `$l = \\dfrac{${t(h1)} + ${t(h2)}}{2} = \\dfrac{${t(round(h1 + h2))}}{2} = ${t(l)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Чему равна средняя линия трапеции?',
          'полусумме оснований',
          ['сумме оснований', 'разности оснований'],
          s,
        ),
        vopros('Высота столба?', v(l), [v(round(h1 + h2)), v(round((h2 - h1) / 2))], s + 1),
      ],
    };
  },
  proverka: (p) => round(num(p, 'h1') + (num(p, 'h2') - num(p, 'h1')) / 2),
  risunok: (p) => risPerila(num(p, 'h1'), num(p, 'h2'), '?'),
});

export const PROTOTIPY_10: Prototip[] = [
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
  P17,
  P18,
  P19,
  P20,
  P21,
  P22,
  P23,
  P24,
  P25,
  P26,
  P27,
];
