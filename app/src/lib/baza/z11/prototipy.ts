/**
 * База, задание №11 «Прикладная стереометрия»: прототипы тренажёра.
 *
 * Типы — по задачнику Е. А. Ширяевой (блок ФИПИ) и тренировочному
 * варианту: окраска ступеней и ящика, аквариум, деталь в баке,
 * переливание воды, две коробки и две кружки, деталь из
 * прямоугольников, копия пирамиды, труба, бак-цилиндр, сосуд-конус,
 * конус для 3D-печати, вес шара, сечение и спиливание вершин
 * многогранника, склейка призмы с пирамидой, двускатная крыша. Тексты
 * — свои, числа подбирает генератор: ответ — целое число или конечная
 * десятичная дробь.
 *
 * Каждый прототип — один тип задачи; proverka считает ответ другим
 * путём (через настоящие размеры, по частям, по формуле Эйлера).
 */

import { slovo } from '../chisla';
import { etap, num, podobrat, vopros } from '../kirpichi';
import { ch, prototip, round, t, troyka, v } from '../prikladnaya';
import type { GruppaBazy, Params, Prototip } from '../types';
import {
  risCilindr,
  risDetal,
  risDveKorobki,
  risKonusPechat,
  risKonusSosud,
  risKorobka,
  risKruzhki,
  risKryshaDoma,
  risPerelit,
  risPiramida,
  risShary,
  risSechenie,
  risStupeni,
  type Telo,
} from './ris';

export const GRUPPY_11: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Параллелепипед и призма', znak: 'V = abc', ton: 'green' },
  { id: 'B', nazvanie: 'Пирамида', znak: '\\tfrac{h}{a}', ton: 'navy' },
  { id: 'C', nazvanie: 'Цилиндр', znak: 'V = Sh', ton: 'blue' },
  { id: 'D', nazvanie: 'Конус', znak: 'k^3', ton: 'orange' },
  { id: 'E', nazvanie: 'Шар', znak: '\\left(\\tfrac{d_2}{d_1}\\right)^3', ton: 'terra' },
  {
    id: 'F',
    nazvanie: 'Вершины, рёбра, грани',
    znak: '\\text{В} - \\text{Р} + \\text{Г} = 2',
    ton: 'navy',
  },
  { id: 'G', nazvanie: 'Двускатная крыша', znak: 'c^2 = a^2 + b^2', ton: 'green' },
];

/** «раз» / «раза» после числа. */
const raz = (k: number): string =>
  Number.isInteger(k) ? slovo(k, ['раз', 'раза', 'раз']) : 'раза';
/** «в 2 раза», «в 1,5 раза», «в 5 раз». */
const vRaz = (k: number): string => `в ${ch(k)} ${raz(k)}`;
/** Конечная дробь с не более чем тремя знаками после запятой. */
const akkuratno = (x: number): boolean => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6;

function sy<T>(spisok: readonly T[], p: Params, key = 'v'): T {
  const s = spisok[num(p, key)];
  if (s === undefined) throw new Error('нет сюжета');
  return s;
}

/* ══ A. Параллелепипед и призма ══════════════════════════════════ */

const STUPENI = ['Три', 'Четыре', 'Пять', 'Шесть', 'Семь'] as const;

const P01 = prototip({
  id: 'P01',
  gruppa: 'A',
  title: 'Окраска ступеней лестницы',
  zadach: 30,
  gen: (rng) => ({
    n: rng.int(3, 7),
    g: rng.int(2, 8) * 5,
    h: rng.int(2, 5) * 5,
    w: rng.int(12, 24) * 5,
  }),
  text(p) {
    const n = num(p, 'n');
    return `${STUPENI[n - 3] ?? ''} ступеней лестницы покрашены сверху и спереди (на рисунке окрашенные части выделены). Глубина каждой ступеньки ${ch(num(p, 'g'))} см, высота ${ch(num(p, 'h'))} см, ширина ${ch(num(p, 'w'))} см. Найдите площадь окрашенной поверхности в квадратных сантиметрах.`;
  },
  reshit(p, s) {
    const [n, g, h, w] = [num(p, 'n'), num(p, 'g'), num(p, 'h'), num(p, 'w')];
    const odna = (g + h) * w;
    return {
      x: n * odna,
      etapy: [
        etap(
          'Одна ступенька',
          `Покрашены верх $${t(g)} \\times ${t(w)}$ и передняя стенка $${t(h)} \\times ${t(w)}$.`,
          `$(${t(g)} + ${t(h)}) \\cdot ${t(w)} = ${t(odna)}$.`,
        ),
        etap('Все ступеньки', `$${t(n)} \\cdot ${t(odna)} = ${t(n * odna)}$.`),
      ],
      hints: [
        vopros(
          'Какие поверхности одной ступеньки покрашены?',
          'верх и передняя стенка',
          ['только верх', 'верх, перед и обе боковые стенки'],
          s,
        ),
        vopros(
          'Чему равна площадь окраски?',
          v(n * odna),
          [v(n * g * w), v(odna)],
          s + 1,
          'Площадь одной ступеньки умножаю на число ступенек.',
        ),
      ],
    };
  },
  proverka: (p) =>
    num(p, 'n') * num(p, 'g') * num(p, 'w') + num(p, 'n') * num(p, 'h') * num(p, 'w'),
  risunok: (p) => risStupeni(num(p, 'n'), num(p, 'g'), num(p, 'h'), num(p, 'w')),
});

const P02 = prototip({
  id: 'P02',
  gruppa: 'A',
  title: 'Окраска ящика-куба без крышки',
  zadach: 30,
  gen: (rng) => ({ a: rng.int(5, 40) * 2 }),
  text: (p) =>
    `Ящик в форме куба с ребром ${ch(num(p, 'a'))} см не имеет одной грани (крышки). Ящик красят снаружи со всех сторон. Найдите площадь окрашиваемой поверхности в квадратных сантиметрах.`,
  reshit(p, s) {
    const a = num(p, 'a');
    return {
      x: 5 * a * a,
      etapy: [
        etap('Сколько граней', 'У куба $6$ граней, одной нет — красят $5$ одинаковых квадратов.'),
        etap('Площадь', `$5 \\cdot ${t(a)}^2 = 5 \\cdot ${t(a * a)} = ${t(5 * a * a)}$.`),
      ],
      hints: [
        vopros('Сколько граней нужно покрасить?', '$5$', ['$6$', '$4$'], s),
        vopros('Чему равна площадь?', v(5 * a * a), [v(6 * a * a), v(5 * a)], s + 1),
      ],
    };
  },
  proverka: (p) => 6 * num(p, 'a') ** 2 - num(p, 'a') ** 2,
  risunok: (p) =>
    risKorobka(
      num(p, 'a'),
      num(p, 'a'),
      num(p, 'a'),
      { a: num(p, 'a') },
      'Схема: ящик-куб без крышки',
    ),
});

const P03 = prototip({
  id: 'P03',
  gruppa: 'A',
  title: 'Объём аквариума в литрах',
  zadach: 30,
  gen: (rng) => ({ a: rng.int(4, 12) * 10, b: rng.int(4, 10) * 5, c: rng.int(3, 8) * 10 }),
  text: (p) =>
    `Аквариум имеет форму прямоугольного параллелепипеда: длина ${ch(num(p, 'a'))} см, ширина ${ch(num(p, 'b'))} см, высота ${ch(num(p, 'c'))} см. Сколько литров вмещает аквариум? В одном литре $1000$ кубических сантиметров.`,
  reshit(p, s) {
    const [a, b, c] = [num(p, 'a'), num(p, 'b'), num(p, 'c')];
    const V = a * b * c;
    return {
      x: V / 1000,
      etapy: [
        etap(
          'Объём в кубических сантиметрах',
          `$V = ${t(a)} \\cdot ${t(b)} \\cdot ${t(c)} = ${t(V)}$.`,
        ),
        etap('В литрах', `$${t(V)} : 1000 = ${t(V / 1000)}$.`),
      ],
      hints: [
        vopros(
          'Как найти объём параллелепипеда?',
          '$V = abc$',
          ['$V = 2(ab + bc + ac)$', '$V = a + b + c$'],
          s,
        ),
        vopros(
          'Сколько это литров?',
          v(V / 1000),
          [v(V / 100), v(V)],
          s + 1,
          'Делю кубические сантиметры на $1000$.',
        ),
      ],
    };
  },
  proverka: (p) => (num(p, 'a') / 10) * (num(p, 'b') / 10) * (num(p, 'c') / 10),
  risunok: (p) =>
    risKorobka(
      num(p, 'a'),
      num(p, 'b'),
      num(p, 'c'),
      { a: num(p, 'a'), b: num(p, 'b'), c: num(p, 'c'), voda: 0.85 },
      'Схема: аквариум',
    ),
});

/** Деталь в баке: уровень поднялся на x. */
function podnyalsya(id: string, gruppa: string, cilindr: boolean): Prototip {
  return prototip({
    id,
    gruppa,
    title: cilindr
      ? 'Деталь в баке-цилиндре: уровень поднялся'
      : 'Деталь в баке-призме: уровень поднялся',
    zadach: 30,
    gen: (rng): Params =>
      cilindr
        ? { S: rng.int(4, 24) * 5, x: rng.int(3, 25) }
        : { a: rng.int(2, 18) * 5, x: rng.int(2, 30) },
    text(p) {
      const bak = cilindr
        ? `В бак цилиндрической формы с площадью основания ${ch(num(p, 'S'))} квадратных сантиметров`
        : `В бак в форме правильной четырёхугольной призмы со стороной основания ${ch(num(p, 'a'))} см`;
      return `${bak} налита жидкость. Чтобы узнать объём детали сложной формы, её целиком опускают в жидкость, и уровень поднимается на ${ch(num(p, 'x'))} см. Найдите объём детали в кубических сантиметрах.`;
    },
    reshit(p, s) {
      const x = num(p, 'x');
      const S = cilindr ? num(p, 'S') : num(p, 'a') ** 2;
      const etapy = cilindr
        ? [etap('Площадь основания', `$S = ${t(S)}$ см$^2$.`)]
        : [etap('Площадь основания', `Основание — квадрат: $S = ${t(num(p, 'a'))}^2 = ${t(S)}$.`)];
      return {
        x: S * x,
        etapy: [
          etap(
            'Идея',
            'Деталь вытеснила столько жидкости, сколько её объём: это «столбик» высотой $x$ над прежним уровнем.',
          ),
          ...etapy,
          etap('Объём детали', `$V = S \\cdot x = ${t(S)} \\cdot ${t(x)} = ${t(S * x)}$.`),
        ],
        hints: [
          vopros(
            'Чему равен объём детали?',
            'объёму вытесненной жидкости',
            ['объёму всего бака', 'объёму жидкости до погружения'],
            s,
          ),
          vopros(
            'Найдите объём детали.',
            v(S * x),
            [v(S + x), v(cilindr ? 2 * S * x : num(p, 'a') * x)],
            s + 1,
          ),
        ],
      };
    },
    proverka: (p) =>
      cilindr ? num(p, 'x') * num(p, 'S') : num(p, 'x') * num(p, 'a') * num(p, 'a'),
    risunok: (p) =>
      cilindr
        ? risCilindr({ voda: 0.45, novyy: 0.7, S: num(p, 'S') })
        : risKorobka(
            num(p, 'a'),
            num(p, 'a'),
            Math.max(num(p, 'a'), 2 * num(p, 'x')),
            { a: num(p, 'a'), voda: 0.45, novyy: 0.7 },
            'Схема: бак-призма, уровень поднялся',
          ),
  });
}

/** Деталь в баке: уровень вырос в несколько раз. */
function vyrosVRaz(id: string, gruppa: string, cilindr: boolean): Prototip {
  return prototip({
    id,
    gruppa,
    title: cilindr
      ? 'Деталь в баке-цилиндре: уровень вырос в несколько раз'
      : 'Деталь в баке-призме: уровень вырос в несколько раз',
    zadach: 30,
    gen(rng) {
      return { V: rng.int(2, 20), k: rng.int(11, 25) };
    },
    text(p) {
      const k = num(p, 'k') / 10;
      const bak = cilindr
        ? 'В бак цилиндрической формы'
        : 'В бак в форме правильной четырёхугольной призмы';
      return `${bak} налили ${ch(num(p, 'V'))} л воды. Деталь целиком опустили в воду, и уровень воды стал ${vRaz(k)} выше. Найдите объём детали в кубических сантиметрах. В одном литре $1000$ кубических сантиметров.`;
    },
    reshit(p, s) {
      const V = num(p, 'V');
      const k = num(p, 'k') / 10;
      const x = round(V * (k - 1));
      return {
        x: x * 1000,
        etapy: [
          etap(
            'Идея',
            'Объём воды в баке пропорционален высоте уровня: уровень вырос в $k$ раз — объём под уровнем тоже.',
          ),
          etap('Вода с деталью', `$${t(V)} \\cdot ${t(k)} = ${t(round(V * k))}$ л.`),
          etap(
            'Объём детали',
            `$${t(round(V * k))} - ${t(V)} = ${t(x)}$ л $= ${t(x * 1000)}$ см$^3$.`,
          ),
        ],
        hints: [
          vopros(
            'Какой объём под новым уровнем?',
            `$${t(round(V * k))}$ л`,
            [`$${t(round(V + k))}$ л`, `$${t(V)}$ л`],
            s,
          ),
          vopros(
            'Найдите объём детали в кубических сантиметрах.',
            v(x * 1000),
            [v(round(V * k) * 1000), v(x * 100)],
            s + 1,
          ),
        ],
      };
    },
    proverka: (p) => num(p, 'V') * num(p, 'k') * 100 - num(p, 'V') * 1000,
    risunok: (p) =>
      cilindr
        ? risCilindr({ voda: 0.4, novyy: (0.4 * num(p, 'k')) / 10 })
        : risKorobka(
            30,
            30,
            50,
            { voda: 0.4, novyy: (0.4 * num(p, 'k')) / 10 },
            'Схема: бак-призма, уровень вырос',
          ),
  });
}

const KOEF = [1.5, 2, 2.5, 3, 4, 5] as const;

/** Воду переливают в сосуд той же формы, размер основания в k раз другой. */
function perelit(id: string, gruppa: string, cilindr: boolean): Prototip {
  const chto = cilindr ? 'радиус основания' : 'сторона основания';
  return prototip({
    id,
    gruppa,
    title: cilindr
      ? 'Переливание: цилиндр с другим радиусом'
      : 'Переливание: призма с другой стороной основания',
    zadach: 30,
    gen(rng) {
      const k = rng.pick(KOEF);
      const b = rng.int(0, 1);
      if (b === 1) {
        const h = podobrat(
          () => round(rng.int(2, 30) * k * k),
          (x) => x <= 400 && Number.isInteger(round(x * 10)),
        );
        return { k, b, h };
      }
      return {
        k,
        b,
        h: podobrat(
          () => rng.int(2, 40),
          (x) => x * k * k <= 500,
        ),
      };
    },
    text(p) {
      const k = num(p, 'k');
      const sosud = cilindr ? 'цилиндрической формы' : 'в форме правильной четырёхугольной призмы';
      return `Вода в сосуде ${sosud} стоит на уровне $h = ${t(num(p, 'h'))}$ см. Воду переливают в другой сосуд такой же формы, у которого ${chto} ${vRaz(k)} ${num(p, 'b') === 1 ? 'больше' : 'меньше'}. На каком уровне окажется вода? Ответ дайте в сантиметрах.`;
    },
    reshit(p, s) {
      const [k, b, h] = [num(p, 'k'), num(p, 'b'), num(p, 'h')];
      const k2 = round(k * k);
      const x = b === 1 ? round(h / k2) : round(h * k2);
      return {
        x,
        etapy: [
          etap(
            'Объём не меняется',
            '$V = S \\cdot h$: во сколько раз больше площадь основания, во столько раз ниже уровень.',
          ),
          etap(
            'Площадь основания',
            `${cilindr ? 'Радиус' : 'Сторона'} ${vRaz(k)} ${b === 1 ? 'больше' : 'меньше'} — площадь ${b === 1 ? 'больше' : 'меньше'} в $${t(k)}^2 = ${t(k2)}$ ${raz(k2)}.`,
          ),
          etap(
            'Новый уровень',
            b === 1 ? `$${t(h)} : ${t(k2)} = ${t(x)}$.` : `$${t(h)} \\cdot ${t(k2)} = ${t(x)}$.`,
          ),
        ],
        hints: [
          vopros('Во сколько раз изменится площадь основания?', v(k2), [v(k), v(2 * k)], s),
          vopros(
            'На каком уровне окажется вода?',
            v(x),
            [v(b === 1 ? round(x * k) : round((x / k2) * k)), v(round(x + k))],
            s + 1,
            'Площадь растёт как квадрат размера.',
          ),
        ],
      };
    },
    proverka(p) {
      const [k, b, h] = [num(p, 'k'), num(p, 'b'), num(p, 'h')];
      const S1 = 1;
      const S2 = (b === 1 ? k : 1 / k) ** 2;
      return round((S1 * h) / S2);
    },
    risunok: (p) => risPerelit(num(p, 'k'), num(p, 'b') === 1, num(p, 'h'), !cilindr),
  });
}

const RAZY_M = [1.5, 2, 2.5, 3, 4, 4.5, 5, 6, 8, 9] as const;
const RAZY_N = [1.5, 2, 3, 4] as const;

/** Две коробки (призмы) или две кружки (цилиндры): отношение объёмов. */
function dvaTela(id: string, gruppa: string, kruzhki: boolean): Prototip {
  const ih = kruzhki ? 'кружки' : 'коробки';
  const otnoshenie = (p: Params) => {
    const [m, n, vy, sh] = [num(p, 'm'), num(p, 'n'), num(p, 'vy'), num(p, 'sh')];
    const hr = vy === 1 ? m : 1 / m;
    const wr = sh === 1 ? 1 / n : n;
    return { hr, wr, R: hr * wr * wr };
  };
  return prototip({
    id,
    gruppa,
    title: kruzhki
      ? 'Две кружки: во сколько раз объём больше'
      : 'Две коробки: во сколько раз объём больше',
    zadach: 30,
    gen(rng) {
      return podobrat(
        () => ({
          m: rng.pick(RAZY_M),
          n: rng.pick(RAZY_N),
          vy: rng.int(0, 1),
          sh: rng.int(0, 1),
          o: rng.int(0, 1),
        }),
        (p) => {
          const { R } = otnoshenie(p);
          const X = R > 1 ? R : 1 / R;
          return Math.abs(R - 1) > 1e-9 && akkuratno(X) && X <= 200;
        },
      );
    },
    text(p) {
      const [m, n, vy, sh] = [num(p, 'm'), num(p, 'n'), num(p, 'vy'), num(p, 'sh')];
      const { R } = otnoshenie(p);
      const pervayaBolshe = R > 1;
      const vopr =
        num(p, 'o') === 0
          ? pervayaBolshe
            ? 'объём первой больше объёма второй'
            : 'объём второй больше объёма первой'
          : pervayaBolshe
            ? 'объём второй меньше объёма первой'
            : 'объём первой меньше объёма второй';
      const tela = kruzhki
        ? 'Две кружки имеют форму цилиндров.'
        : 'Две коробки имеют форму правильных четырёхугольных призм и стоят на основаниях.';
      return `${tela} Первая ${ih.slice(0, -1)}а ${vRaz(m)} ${vy === 1 ? 'выше' : 'ниже'} второй, а вторая ${vRaz(n)} ${sh === 1 ? 'шире' : 'уже'} первой. Во сколько раз ${vopr}?`;
    },
    reshit(p, s) {
      const [m, n, vy, sh] = [num(p, 'm'), num(p, 'n'), num(p, 'vy'), num(p, 'sh')];
      const n2 = round(n * n);
      const { R } = otnoshenie(p);
      const X = round(R > 1 ? R : 1 / R);
      const osnBolshe = sh === 1 ? 'второй' : 'первой';
      const vysBolshe = vy === 1 ? 'первой' : 'второй';
      const vmeste = osnBolshe === vysBolshe;
      return {
        x: X,
        etapy: [
          etap('Объём', `$V = S \\cdot h$, а площадь основания пропорциональна квадрату ширины.`),
          etap(
            'Основание и высота',
            `Основание ${osnBolshe} ${ih.slice(0, -1)}и больше в $${t(n)}^2 = ${t(n2)}$ ${raz(n2)}.`,
            `Высота ${vysBolshe} больше ${vRaz(m)}.`,
          ),
          etap(
            'Отношение объёмов',
            vmeste
              ? `Оба множителя у одной ${ih.slice(0, -1)}и: $${t(n2)} \\cdot ${t(m)} = ${t(X)}$.`
              : `Множители у разных ${kruzhki ? 'кружек' : 'коробок'}: $${t(Math.max(n2, m))} : ${t(Math.min(n2, m))} = ${t(X)}$.`,
          ),
        ],
        hints: [
          vopros('Во сколько раз отличаются площади оснований?', v(n2), [v(n), v(2 * n)], s),
          vopros(
            'Найдите ответ.',
            v(X),
            [v(round(m * n)), v(vmeste ? round(m + n2) : round(n2 * m))],
            s + 1,
            'Ширина входит в объём во второй степени.',
          ),
        ],
      };
    },
    proverka(p) {
      const { hr, wr } = otnoshenie(p);
      const V1 = 1 * 1;
      const V2 = (1 / hr) * (1 / wr) ** 2;
      const R = V1 / V2;
      return round(R > 1 ? R : 1 / R);
    },
    risunok(p) {
      const { hr, wr } = otnoshenie(p);
      return kruzhki ? risKruzhki(hr, wr) : risDveKorobki(hr, wr);
    },
  });
}

/** Деталь — призма с Г-образным торцом: объём или поверхность. */
function detal(id: string, poverhnost: boolean): Prototip {
  return prototip({
    id,
    gruppa: 'A',
    title: poverhnost
      ? 'Деталь из прямоугольников: площадь поверхности'
      : 'Деталь из прямоугольников: объём',
    zadach: 30,
    gen(rng) {
      const A = rng.int(3, 9);
      const C = rng.int(3, 9);
      return { A, C, B: rng.int(2, 9), p: rng.int(1, A - 1), r: rng.int(1, C - 1) };
    },
    text: () =>
      `Деталь имеет форму многогранника, изображённого на рисунке; все его двугранные углы прямые. Числа на рисунке — длины рёбер в сантиметрах. Найдите ${poverhnost ? 'площадь поверхности детали в квадратных сантиметрах' : 'объём детали в кубических сантиметрах'}.`,
    reshit(p, s) {
      const [A, B, C, pp, r] = [num(p, 'A'), num(p, 'B'), num(p, 'C'), num(p, 'p'), num(p, 'r')];
      const Sg = A * C - pp * r;
      const torec = etap(
        'Площадь торца',
        `Торец — прямоугольник $${t(A)} \\times ${t(C)}$ без уголка $${t(pp)} \\times ${t(r)}$: $${t(A * C)} - ${t(pp * r)} = ${t(Sg)}$.`,
      );
      if (!poverhnost) {
        return {
          x: Sg * B,
          etapy: [
            torec,
            etap('Объём призмы', `$V = S \\cdot h = ${t(Sg)} \\cdot ${t(B)} = ${t(Sg * B)}$.`),
          ],
          hints: [
            vopros('Чему равна площадь торца?', v(Sg), [v(A * C), v(A * C + pp * r)], s),
            vopros(
              'Чему равен объём?',
              v(Sg * B),
              [v(A * B * C), v(Sg + B)],
              s + 1,
              'Деталь — прямая призма: площадь торца на длину.',
            ),
          ],
        };
      }
      const Pt = 2 * (A + C);
      const x = 2 * Sg + Pt * B;
      return {
        x,
        etapy: [
          torec,
          etap(
            'Боковые грани',
            `Периметр Г-образного торца равен периметру прямоугольника $${t(A)} \\times ${t(C)}$: $2(${t(A)} + ${t(C)}) = ${t(Pt)}$.`,
            `Боковые грани вместе: $${t(Pt)} \\cdot ${t(B)} = ${t(Pt * B)}$.`,
          ),
          etap(
            'Вся поверхность',
            `Два торца и боковые грани: $2 \\cdot ${t(Sg)} + ${t(Pt * B)} = ${t(x)}$.`,
          ),
        ],
        hints: [
          vopros(
            'Чему равен периметр торца?',
            v(Pt),
            [v(Pt - 2 * pp), v(Pt - pp - r)],
            s,
            'Вырез переносит две стороны внутрь, но длина обхода не меняется.',
          ),
          vopros(
            'Чему равна площадь поверхности?',
            v(x),
            [v(Sg + Pt * B), v(2 * (A * C + A * B + B * C))],
            s + 1,
          ),
        ],
      };
    },
    proverka(p) {
      const [A, B, C, pp, r] = [num(p, 'A'), num(p, 'B'), num(p, 'C'), num(p, 'p'), num(p, 'r')];
      /* Две части-коробки: (A − p) × C и p × (C − r). */
      if (!poverhnost) return (A - pp) * C * B + pp * (C - r) * B;
      const torcy = 2 * ((A - pp) * C + pp * (C - r));
      const bok = [A, C - r, pp, r, A - pp, C].reduce((x, y) => x + y * B, 0);
      return torcy + bok;
    },
    risunok: (p) => risDetal(num(p, 'A'), num(p, 'B'), num(p, 'C'), num(p, 'p'), num(p, 'r')),
  });
}

/* ══ B. Пирамида ═════════════════════════════════════════════════ */

const PIRAMIDY = [
  { imya: 'Хеопса', a: 230, h: 147, shag: 23 },
  { imya: 'Хефрена', a: 210, h: 136, shag: 21 },
  { imya: 'Снофру', a: 220, h: 104, shag: 11 },
] as const;

const P10 = prototip({
  id: 'P10',
  gruppa: 'B',
  title: 'Музейная копия пирамиды',
  zadach: 30,
  gen(rng) {
    const vv = rng.int(0, 2);
    const pir = PIRAMIDY[vv] ?? PIRAMIDY[0];
    return { v: vv, c: pir.shag * rng.int(1, pir.shag === 11 ? 20 : 10) };
  },
  text(p) {
    const pir = sy(PIRAMIDY, p);
    return `Пирамида ${pir.imya} — правильная четырёхугольная пирамида со стороной основания ${ch(pir.a)} м и высотой ${ch(pir.h)} м. У её точной музейной копии сторона основания ${ch(num(p, 'c'))} см. Найдите высоту копии в сантиметрах.`;
  },
  reshit(p, s) {
    const pir = sy(PIRAMIDY, p);
    const c = num(p, 'c');
    const x = round((pir.h * c) / pir.a);
    return {
      x,
      etapy: [
        etap(
          'Подобие',
          'Точная копия подобна оригиналу: все размеры уменьшены в одно и то же число раз.',
        ),
        etap(
          'Пропорция',
          `$\\dfrac{h}{${t(c)}} = \\dfrac{${t(pir.h)}}{${t(pir.a)}}$, $h = \\dfrac{${t(pir.h)} \\cdot ${t(c)}}{${t(pir.a)}} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Как связаны размеры копии и оригинала?',
          'пропорциональны',
          ['отличаются на одно и то же число', 'никак не связаны'],
          s,
        ),
        vopros(
          'Чему равна высота копии?',
          v(x),
          [v(round(pir.h - (pir.a - c))), v(round(c * 1.5))],
          s + 1,
          `Высота пирамиды относится к стороне основания как $${t(pir.h)} : ${t(pir.a)}$.`,
        ),
      ],
    };
  },
  proverka(p) {
    const pir = sy(PIRAMIDY, p);
    return round((num(p, 'c') / pir.shag) * (pir.h / (pir.a / pir.shag)));
  },
  risunok: () => risPiramida(),
});

/* ══ C. Цилиндр ══════════════════════════════════════════════════ */

const P11 = prototip({
  id: 'P11',
  gruppa: 'C',
  title: 'Окраска трубы по обхвату',
  zadach: 30,
  gen: (rng) => ({ L: rng.int(2, 12), C: rng.int(10, 60) }),
  text: (p) =>
    `Прямой участок трубы длиной ${ch(num(p, 'L'))} м нужно покрасить снаружи; торцы трубы открыты, их не красят. Внешний обхват трубы (длина окружности сечения) ${ch(num(p, 'C'))} см. Найдите площадь окрашиваемой поверхности в квадратных сантиметрах.`,
  reshit(p, s) {
    const L = num(p, 'L') * 100;
    const C = num(p, 'C');
    return {
      x: L * C,
      etapy: [
        etap(
          'Развёртка',
          'Боковая поверхность трубы разворачивается в прямоугольник: одна сторона — обхват, другая — длина.',
        ),
        etap(
          'Площадь',
          `Длина $${t(num(p, 'L'))}$ м $= ${t(L)}$ см; $${t(L)} \\cdot ${t(C)} = ${t(L * C)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Во что разворачивается боковая поверхность трубы?',
          'в прямоугольник',
          ['в круг', 'в треугольник'],
          s,
        ),
        vopros(
          'Чему равна площадь?',
          v(L * C),
          [v(num(p, 'L') * C), v(L * C * 2)],
          s + 1,
          'Метры перевожу в сантиметры.',
        ),
      ],
    };
  },
  proverka: (p) => num(p, 'L') * num(p, 'C') * 100,
});

const P12 = prototip({
  id: 'P12',
  gruppa: 'C',
  title: 'Объём бака-цилиндра в литрах',
  zadach: 30,
  gen: (rng) => ({ h: rng.int(3, 12) * 10, S: rng.int(8, 30) * 10 }),
  text: (p) =>
    `Бак цилиндрической формы имеет высоту ${ch(num(p, 'h'))} см, площадь его основания ${ch(num(p, 'S'))} квадратных сантиметров. Найдите объём бака в литрах. В одном литре $1000$ кубических сантиметров.`,
  reshit(p, s) {
    const [h, S] = [num(p, 'h'), num(p, 'S')];
    return {
      x: (S * h) / 1000,
      etapy: [
        etap('Объём цилиндра', `$V = S \\cdot h = ${t(S)} \\cdot ${t(h)} = ${t(S * h)}$ см$^3$.`),
        etap('В литрах', `$${t(S * h)} : 1000 = ${t((S * h) / 1000)}$.`),
      ],
      hints: [
        vopros(
          'Как найти объём цилиндра?',
          '$V = S \\cdot h$',
          ['$V = \\frac{1}{3} S h$', '$V = 2 S h$'],
          s,
        ),
        vopros('Сколько это литров?', v((S * h) / 1000), [v((S * h) / 100), v(S * h)], s + 1),
      ],
    };
  },
  proverka: (p) => (num(p, 'S') / 10) * (num(p, 'h') / 100),
  risunok: (p) => risCilindr({ vysota: num(p, 'h'), S: num(p, 'S') }),
});

/* ══ D. Конус ════════════════════════════════════════════════════ */

const DOLI: readonly (readonly [number, number])[] = [
  [1, 2],
  [1, 3],
  [2, 3],
  [1, 4],
  [3, 4],
  [1, 5],
  [2, 5],
  [3, 5],
  [4, 5],
  [5, 6],
  [2, 7],
  [3, 7],
  [4, 7],
  [6, 7],
];

type RezhimKonusa = 'zhidkost' | 'sosud' | 'dolit';

function konus(id: string, rezhim: RezhimKonusa): Prototip {
  const title = {
    zhidkost: 'Сосуд-конус: объём жидкости по объёму сосуда',
    sosud: 'Сосуд-конус: объём сосуда по объёму жидкости',
    dolit: 'Сосуд-конус: сколько долить доверху',
  }[rezhim];
  return prototip({
    id,
    gruppa: 'D',
    title,
    zadach: 30,
    gen(rng) {
      const [m, n] = rng.pick(DOLI);
      const q = podobrat(
        () => rng.int(1, 40),
        (x) => x * n ** 3 <= 3000 && x * m ** 3 >= 4,
      );
      return { m, n, q };
    },
    text(p) {
      const [m, n, q] = [num(p, 'm'), num(p, 'n'), num(p, 'q')];
      const dolya = `$\\dfrac{${m}}{${n}}$ высоты`;
      if (rezhim === 'zhidkost') {
        return `Сосуд имеет форму конуса, стоящего вершиной вниз; жидкость налита до ${dolya}. Объём сосуда ${ch(q * n ** 3)} мл. Найдите объём налитой жидкости в миллилитрах.`;
      }
      const zh = `Сосуд имеет форму конуса, стоящего вершиной вниз; жидкость налита до ${dolya}, её объём ${ch(q * m ** 3)} мл.`;
      return rezhim === 'sosud'
        ? `${zh} Найдите объём сосуда в миллилитрах.`
        : `${zh} Сколько миллилитров жидкости нужно долить, чтобы заполнить сосуд доверху?`;
    },
    reshit(p, s) {
      const [m, n, q] = [num(p, 'm'), num(p, 'n'), num(p, 'q')];
      const [m3, n3] = [m ** 3, n ** 3];
      const Vs = q * n3;
      const Vz = q * m3;
      const podobie = etap(
        'Подобие',
        `Жидкость занимает конус, подобный сосуду, с коэффициентом $\\dfrac{${m}}{${n}}$. Объёмы подобных тел относятся как куб коэффициента: $\\left(\\dfrac{${m}}{${n}}\\right)^3 = \\dfrac{${m3}}{${n3}}$.`,
      );
      const dolyaHint = vopros(
        'Какую часть объёма сосуда занимает жидкость?',
        `$\\dfrac{${m3}}{${n3}}$`,
        [`$\\dfrac{${m}}{${n}}$`, `$\\dfrac{${m * m}}{${n * n}}$`],
        s,
        'Объёмы подобных тел относятся как куб коэффициента подобия.',
      );
      if (rezhim === 'zhidkost') {
        return {
          x: Vz,
          etapy: [
            podobie,
            etap('Объём жидкости', `$${t(Vs)} \\cdot \\dfrac{${m3}}{${n3}} = ${t(Vz)}$.`),
          ],
          hints: [
            dolyaHint,
            vopros('Найдите объём жидкости.', v(Vz), [v(q * m * n * n), v(Vs - Vz)], s + 1),
          ],
        };
      }
      const sosud = etap('Объём сосуда', `$${t(Vz)} \\cdot \\dfrac{${n3}}{${m3}} = ${t(Vs)}$.`);
      if (rezhim === 'sosud') {
        return {
          x: Vs,
          etapy: [podobie, sosud],
          hints: [
            dolyaHint,
            vopros('Найдите объём сосуда.', v(Vs), [v(Vs - Vz), v(Vz * n)], s + 1),
          ],
        };
      }
      return {
        x: Vs - Vz,
        etapy: [podobie, sosud, etap('Долить', `$${t(Vs)} - ${t(Vz)} = ${t(Vs - Vz)}$.`)],
        hints: [
          dolyaHint,
          vopros('Сколько нужно долить?', v(Vs - Vz), [v(Vs), v(Vz * n - Vz)], s + 1),
        ],
      };
    },
    proverka(p) {
      const k = num(p, 'm') / num(p, 'n');
      const Vz = num(p, 'q') * num(p, 'm') ** 3;
      const Vs = round(Vz / (k * k * k));
      if (rezhim === 'zhidkost') return Vz;
      return rezhim === 'sosud' ? Vs : Vs - Vz;
    },
    risunok: (p) => risKonusSosud(num(p, 'm') / num(p, 'n'), `${num(p, 'm')}/${num(p, 'n')} h`),
  });
}

const TOCHKI = [
  { f: 0.5, slova: 'середина образующей' },
  { f: 0.25, slova: 'точка, делящая образующую в отношении $1 : 3$, считая от вершины' },
  { f: 0.75, slova: 'точка, делящая образующую в отношении $3 : 1$, считая от вершины' },
  { f: 0.2, slova: 'точка, делящая образующую в отношении $1 : 4$, считая от вершины' },
  { f: 0.4, slova: 'точка, делящая образующую в отношении $2 : 3$, считая от вершины' },
  { f: 0.6, slova: 'точка, делящая образующую в отношении $3 : 2$, считая от вершины' },
] as const;

const P20 = prototip({
  id: 'P20',
  gruppa: 'D',
  title: 'Конус для 3D-печати: точка смены цвета',
  zadach: 30,
  gen: (rng) => ({ v: rng.int(0, TOCHKI.length - 1), r: round(rng.int(4, 24) / 2) }),
  text(p) {
    const tk = sy(TOCHKI, p);
    return `Двухцветный конус печатают на 3D-принтере по трём параметрам: радиус основания, угол наклона образующей к основанию и точка смены цвета на образующей. Заданы радиус ${ch(num(p, 'r'))} см, угол $60^\\circ$, точка смены цвета — ${tk.slova}. На каком расстоянии от вершины конуса окажется точка смены цвета? Ответ дайте в сантиметрах.`;
  },
  reshit(p, s) {
    const tk = sy(TOCHKI, p);
    const r = num(p, 'r');
    const L = 2 * r;
    const x = round(L * tk.f);
    return {
      x,
      etapy: [
        etap(
          'Образующая',
          'Радиус, высота и образующая образуют прямоугольный треугольник; радиус прилежит к углу $60^\\circ$.',
          `$\\cos 60^\\circ = \\dfrac{r}{l} = \\dfrac{1}{2}$, значит $l = 2r = ${t(L)}$.`,
        ),
        etap(
          'Точка на образующей',
          `От вершины — доля $${t(tk.f)}$ образующей: $${t(L)} \\cdot ${t(tk.f)} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Чему равна образующая?',
          v(L),
          [v(r), v(round(r * 1.5))],
          s,
          'Катет против угла $30^\\circ$ равен половине гипотенузы.',
        ),
        vopros(
          'Найдите расстояние от вершины.',
          v(x),
          [v(round(L - x)), v(round(r * tk.f))],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const l = round(num(p, 'r') / Math.cos(Math.PI / 3));
    return round(l * sy(TOCHKI, p).f);
  },
  risunok: (p) => risKonusPechat(num(p, 'r'), sy(TOCHKI, p).f),
});

/* ══ E. Шар ══════════════════════════════════════════════════════ */

const P21 = prototip({
  id: 'P21',
  gruppa: 'E',
  title: 'Масса шара другого диаметра',
  zadach: 30,
  gen(rng) {
    const d1 = rng.int(2, 6);
    const d2 = podobrat(
      () => rng.int(1, 6),
      (x) => x !== d1,
    );
    return {
      d1,
      d2,
      q: podobrat(
        () => rng.int(1, 12),
        (q) => q * d1 ** 3 <= 1500,
      ),
    };
  },
  text(p) {
    const [d1, d2] = [num(p, 'd1'), num(p, 'd2')];
    const m1 = num(p, 'q') * d1 ** 3;
    return `Однородный шар диаметром ${ch(d1)} см имеет массу ${ch(m1)} ${slovo(m1, ['грамм', 'грамма', 'граммов'])}. Какова масса в граммах шара диаметром ${ch(d2)} см из того же материала?`;
  },
  reshit(p, s) {
    const [d1, d2, q] = [num(p, 'd1'), num(p, 'd2'), num(p, 'q')];
    const m1 = q * d1 ** 3;
    const x = q * d2 ** 3;
    return {
      x,
      etapy: [
        etap(
          'Масса и объём',
          'Материал один — масса пропорциональна объёму, а объём шара — кубу диаметра.',
        ),
        etap(
          'Пропорция',
          `$m = ${t(m1)} \\cdot \\left(\\dfrac{${d2}}{${d1}}\\right)^3 = ${t(m1)} \\cdot \\dfrac{${d2 ** 3}}{${d1 ** 3}} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Как масса шара зависит от диаметра?',
          'пропорциональна кубу диаметра',
          ['пропорциональна диаметру', 'пропорциональна квадрату диаметра'],
          s,
        ),
        vopros(
          'Найдите массу второго шара.',
          v(x),
          [v(q * d2 * d1 * d1), v(q * d2 * d2 * d1)],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const [d1, d2] = [num(p, 'd1'), num(p, 'd2')];
    const ob = (d: number) => (4 / 3) * Math.PI * (d / 2) ** 3;
    return round(((num(p, 'q') * d1 ** 3) / ob(d1)) * ob(d2));
  },
  risunok: (p) => risShary(num(p, 'd1'), num(p, 'd2')),
});

/* ══ F. Вершины, рёбра, грани ════════════════════════════════════ */

interface Mnogogrannik {
  vin: string;
  V: number;
  E: number;
  F: number;
  ris: Telo;
}

const TELA_SECH: readonly Mnogogrannik[] = [
  { vin: 'куб', V: 8, E: 12, F: 6, ris: 'kub' },
  { vin: 'правильную треугольную призму', V: 6, E: 9, F: 5, ris: 'prizma3' },
  { vin: 'тетраэдр', V: 4, E: 6, F: 4, ris: 'tetraedr' },
  { vin: 'правильную пятиугольную призму', V: 10, E: 15, F: 7, ris: 'prizma5' },
  { vin: 'правильную шестиугольную призму', V: 12, E: 18, F: 8, ris: 'prizma6' },
];

/** Родительный падеж множественного числа: вершин, рёбер, граней. */
const ELEMENTY = ['вершин', 'рёбер', 'граней'] as const;
const troyka3 = (V: number, E: number, F: number): readonly [number, number, number] => [V, E, F];

const P22 = prototip({
  id: 'P22',
  gruppa: 'F',
  title: 'Плоскость отсекает угол многогранника',
  zadach: 30,
  gen(rng) {
    const q = rng.int(0, 2);
    return {
      tt: rng.int(0, TELA_SECH.length - 1),
      q,
      c: podobrat(
        () => rng.int(0, 2),
        (x) => x !== q,
      ),
      b: rng.int(0, 1),
    };
  },
  text(p) {
    const telo = sy(TELA_SECH, p, 'tt');
    return `Плоскость, проходящая через точки $A$, $B$ и $C$ (см. рисунок), рассекает ${telo.vin} на два многогранника. Найдите число ${ELEMENTY[num(p, 'q')] ?? ''} у того из них, у которого ${ELEMENTY[num(p, 'c')] ?? ''} ${num(p, 'b') === 1 ? 'больше' : 'меньше'}.`;
  },
  reshit(p, s) {
    const telo = sy(TELA_SECH, p, 'tt');
    const q = num(p, 'q');
    const malyy = troyka3(4, 6, 4);
    const ostatok = troyka3(telo.V + 2, telo.E + 3, telo.F + 1);
    const nuzhen = num(p, 'b') === 1 ? ostatok : malyy;
    const x = nuzhen[q] ?? 0;
    return {
      x,
      etapy: [
        etap(
          'Отсечённая часть',
          'Точки $A$, $B$, $C$ лежат на трёх рёбрах, выходящих из одной вершины: плоскость отсекает треугольную пирамиду — у неё $4$ вершины, $6$ рёбер, $4$ грани.',
        ),
        etap(
          'Оставшаяся часть',
          `У тела было $${telo.V}$ вершин, $${telo.E}$ рёбер, $${telo.F}$ граней. Одна вершина ушла, появились $A$, $B$, $C$; добавились $3$ ребра и грань $ABC$.`,
          `Итого: $${ostatok[0]}$ вершин, $${ostatok[1]}$ рёбер, $${ostatok[2]}$ граней — по всем трём числам больше, чем у пирамиды.`,
        ),
        etap(
          'Ответ на вопрос',
          `Нужна ${num(p, 'b') === 1 ? 'большая часть' : 'отсечённая пирамида'}: ${ELEMENTY[q] ?? ''} — $${x}$.`,
        ),
      ],
      hints: [
        vopros(
          'Какой многогранник отсекает плоскость?',
          'треугольную пирамиду',
          ['треугольную призму', 'четырёхугольную пирамиду'],
          s,
        ),
        vopros(
          `Сколько ${ELEMENTY[q] ?? ''} у нужной части?`,
          v(x),
          [
            v(num(p, 'b') === 1 ? (malyy[q] ?? 0) : (ostatok[q] ?? 0)),
            v(num(p, 'b') === 1 ? ([telo.V, telo.E, telo.F][q] ?? 0) : x + 1),
          ],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const telo = sy(TELA_SECH, p, 'tt');
    /* Остаток: вершины и грани считаю, рёбра — по формуле Эйлера. */
    const V = telo.V - 1 + 3;
    const F = telo.F + 1;
    const ost = [V, V + F - 2, F];
    const mal = [4, 4 + 4 - 2, 4];
    return (num(p, 'b') === 1 ? ost : mal)[num(p, 'q')] ?? Number.NaN;
  },
  risunok: (p) => risSechenie(sy(TELA_SECH, p, 'tt').ris),
});

const UGOLNAYA = [
  '',
  '',
  '',
  'треугольн',
  'четырёхугольн',
  'пятиугольн',
  'шестиугольн',
  'семиугольн',
  'восьмиугольн',
] as const;
const VOPROS_EL = ['вершин', 'рёбер', 'граней'] as const;

/** Название тела: призма или пирамида с n-угольным основанием. */
function imyaTela(prizma: boolean, n: number): string {
  if (prizma && n === 4) return 'деревянного кубика';
  if (!prizma && n === 3) return 'деревянного тетраэдра';
  return `деревянной правильной ${UGOLNAYA[n] ?? ''}ой ${prizma ? 'призмы' : 'пирамиды'}`;
}

const P23 = prototip({
  id: 'P23',
  gruppa: 'F',
  title: 'Отпилили все вершины многогранника',
  zadach: 30,
  gen: (rng) => ({ pi: rng.int(0, 1), n: rng.int(3, 8), q: rng.int(0, 2) }),
  text: (p) =>
    `От ${imyaTela(num(p, 'pi') === 0, num(p, 'n'))} отпилили все вершины: у каждой вершины плоскостью срезали маленький уголок. Сколько ${VOPROS_EL[num(p, 'q')] ?? ''} у получившегося многогранника?`,
  reshit(p, s) {
    const prizma = num(p, 'pi') === 0;
    const [n, q] = [num(p, 'n'), num(p, 'q')];
    const [V, E, F] = prizma ? [2 * n, 3 * n, n + 2] : [n + 1, 2 * n, n + 1];
    const novye = [2 * E, 3 * E, F + V];
    const x = novye[q] ?? 0;
    return {
      x,
      etapy: [
        etap(
          'Исходное тело',
          `${prizma ? 'Призма' : 'Пирамида'} с $${n}$-угольным основанием: $${V}$ вершин, $${E}$ рёбер, $${F}$ граней.`,
        ),
        etap(
          'Что даёт срез',
          'На месте каждой вершины — новая грань-многоугольник; у неё столько вершин, сколько рёбер сходилось в вершине. Каждое ребро тела даёт две новые вершины.',
          `Вершины: $2 \\cdot ${E} = ${novye[0]}$. Рёбра: старые $${E}$ и стороны новых граней $2 \\cdot ${E}$ — всего $${novye[1]}$. Грани: $${F} + ${V} = ${novye[2]}$.`,
        ),
        etap('Ответ', `${VOPROS_EL[q] ?? ''}: $${x}$.`),
      ],
      hints: [
        vopros(
          'Сколько новых граней появляется?',
          v(V),
          [v(E), v(F)],
          s,
          'По одной на каждую отпиленную вершину.',
        ),
        vopros(
          `Сколько ${VOPROS_EL[q] ?? ''} у нового многогранника?`,
          v(x),
          [v([V, E, F][q] ?? 0), v(x + V)],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const n = num(p, 'n');
    const prizma = num(p, 'pi') === 0;
    /* Сумма степеней вершин = 2E; грани: старые + по одной на вершину; рёбра — по Эйлеру. */
    const V0 = prizma ? 2 * n : n + 1;
    const stepeni = prizma ? 3 * V0 : 3 * n + n;
    const V = stepeni;
    const F = (prizma ? n + 2 : n + 1) + V0;
    return [V, V + F - 2, F][num(p, 'q')] ?? Number.NaN;
  },
});

const P24 = prototip({
  id: 'P24',
  gruppa: 'F',
  title: 'К призме приклеили пирамиду',
  zadach: 15,
  gen: (rng) => ({ n: rng.int(3, 8), q: rng.int(0, 2) }),
  text(p) {
    const n = num(p, 'n');
    const kor = UGOLNAYA[n] ?? '';
    const prizma =
      n === 4 ? 'кубу с ребром $1$' : `правильной ${kor}ой призме со стороной основания $1$`;
    return `К ${prizma} приклеили правильную ${kor}ую пирамиду со стороной основания $1$ так, что их ${n === 4 ? 'квадратные грани' : 'основания'} совпали. Сколько ${VOPROS_EL[num(p, 'q')] ?? ''} у получившегося многогранника?`;
  },
  reshit(p, s) {
    const [n, q] = [num(p, 'n'), num(p, 'q')];
    const otv = [2 * n + 1, 4 * n, 2 * n + 1];
    const x = otv[q] ?? 0;
    return {
      x,
      etapy: [
        etap(
          'Призма и пирамида',
          `Призма: $${2 * n}$ вершин, $${3 * n}$ рёбер, $${n + 2}$ граней. Пирамида: $${n + 1}$ вершин, $${2 * n}$ рёбер, $${n + 1}$ граней.`,
        ),
        etap(
          'Склейка',
          `Общее основание: его $${n}$ вершин и $${n}$ рёбер считаю один раз, а две совпавшие грани уходят внутрь.`,
          `Вершины: $${2 * n} + 1 = ${otv[0]}$. Рёбра: $${3 * n} + ${n} = ${otv[1]}$. Грани: $(${n + 2} - 1) + ${n} = ${otv[2]}$.`,
        ),
        etap('Ответ', `${VOPROS_EL[q] ?? ''}: $${x}$.`),
      ],
      hints: [
        vopros(
          'Сколько граней пропадает при склейке?',
          '$2$ — совпавшие основания',
          ['$1$', 'ни одной'],
          s,
        ),
        vopros(
          `Сколько ${VOPROS_EL[q] ?? ''} у нового многогранника?`,
          v(x),
          [v([3 * n + 1, 5 * n, 2 * n + 3][q] ?? 0), v([4 * n + 1, 3 * n, 2 * n][q] ?? 0)],
          s + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const n = num(p, 'n');
    const V = 2 * n + 1;
    const F = n + 2 + (n + 1) - 2;
    return [V, V + F - 2, F][num(p, 'q')] ?? Number.NaN;
  },
});

/* ══ G. Двускатная крыша ═════════════════════════════════════════ */

const P25 = prototip({
  id: 'P25',
  gruppa: 'G',
  title: 'Рубероид на двускатную крышу',
  zadach: 30,
  gen(rng) {
    const [pol, h] = troyka(
      rng,
      [0.5, 1, 1.5, 2],
      (x, y, z) => x >= 2 && y >= 1.5 && z <= 13 && x * 2 <= 16,
    );
    return {
      b: round(2 * pol),
      h,
      a: podobrat(
        () => rng.int(5, 20),
        (a) => a !== round(2 * pol),
      ),
    };
  },
  text: (p) =>
    `Двускатную крышу дома, в основании которого прямоугольник, нужно целиком покрыть рубероидом. Под крышей — две торцевые стены по ${ch(num(p, 'b'))} м (над ними треугольные фронтоны) и две стены по ${ch(num(p, 'a'))} м. Высота крыши ${ch(num(p, 'h'))} м, скаты одинаковые. Сколько квадратных метров рубероида нужно?`,
  reshit(p, s) {
    const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'h')];
    const pol = round(b / 2);
    const l2 = round(pol * pol + h * h);
    const l = round(Math.sqrt(l2));
    const x = round(2 * a * l);
    return {
      x,
      etapy: [
        etap(
          'Ширина ската',
          `Высота крыши, половина торцевой стены и скат — прямоугольный треугольник: $l^2 = ${t(pol)}^2 + ${t(h)}^2 = ${t(l2)}$, $l = ${t(l)}$.`,
        ),
        etap(
          'Два ската',
          `Каждый скат — прямоугольник $${t(a)} \\times ${t(l)}$: $2 \\cdot ${t(a)} \\cdot ${t(l)} = ${t(x)}$.`,
        ),
      ],
      hints: [
        vopros(
          'Какой катет лежит в основании треугольника фронтона?',
          `$${t(pol)}$ — половина торцевой стены`,
          [`$${t(b)}$ — вся торцевая стена`, `$${t(a)}$`],
          s,
        ),
        vopros('Сколько нужно рубероида?', v(x), [v(round(a * l)), v(round(2 * a * b))], s + 1),
      ],
    };
  },
  proverka(p) {
    const [a, b, h] = [num(p, 'a'), num(p, 'b'), num(p, 'h')];
    let l = 0;
    while (l * l < (b / 2) ** 2 + h * h - 1e-9) l = round(l + 0.5);
    return round(a * l + a * l);
  },
  risunok: (p) => risKryshaDoma(num(p, 'a'), num(p, 'b'), num(p, 'h')),
});

/* ══ Список ══════════════════════════════════════════════════════ */

export const PROTOTIPY_11: Prototip[] = [
  P01,
  P02,
  P03,
  podnyalsya('P04', 'A', false),
  vyrosVRaz('P05', 'A', false),
  perelit('P06', 'A', false),
  dvaTela('P07', 'A', false),
  detal('P08', false),
  detal('P09', true),
  P10,
  P11,
  P12,
  podnyalsya('P13', 'C', true),
  vyrosVRaz('P14', 'C', true),
  perelit('P15', 'C', true),
  dvaTela('P16', 'C', true),
  konus('P17', 'zhidkost'),
  konus('P18', 'sosud'),
  konus('P19', 'dolit'),
  P20,
  P21,
  P22,
  P23,
  P24,
  P25,
];
