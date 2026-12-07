/**
 * База, задание «Задачи на смекалку»: прототипы тренажёра.
 *
 * Пять групп по приёму решения: подсчёт (улитка, провода, глобус),
 * перебор и делимость (таблица, листы книги, викторина), разрезы и
 * отрезки (палки, ленты, прямоугольник), дома и квартиры, обмены и
 * средние. Числа подбираются так, чтобы ответ был единственным.
 *
 * proverka — честный перебор по смыслу задачи: улитка ползёт по дням,
 * кузнечик прыгает, квартиры нумеруются по порядку, подъезды и этажи
 * перебираются все. Формула разбора с перебором не делится ни строкой.
 */

import { slovo } from '../chisla';
import { chTex, chislo, etap, num, otvetStroka, podobrat, syuzhet, vopros } from '../kirpichi';
import type { GruppaBazy, Params, Prototip } from '../types';

export const GRUPPY_21: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Подсчёт и графы', znak: '\\dfrac{nk}{2}', ton: 'blue' },
  { id: 'B', nazvanie: 'Перебор и делимость', znak: '\\exists!', ton: 'orange' },
  { id: 'C', nazvanie: 'Разрезы и отрезки', znak: 'n - 1', ton: 'green' },
  { id: 'D', nazvanie: 'Дома и квартиры', znak: '\\lceil x \\rceil', ton: 'navy' },
  { id: 'E', nazvanie: 'Обмены и средние', znak: '\\overline{x}', ton: 'terra' },
];

/* ── Общее ─────────────────────────────────────────────────────── */

/** Неверные варианты: заданные и соседние числа, положительные. */
function ryadom(verno: number, ...drugie: number[]): string[] {
  return [...drugie, verno + 1, verno - 1, verno + 2]
    .filter((x) => x > 0 && x !== verno && Number.isInteger(x))
    .map(String);
}

const DNEY = ['день', 'дня', 'дней'] as const;
const SHTUK = (formy: readonly [string, string, string]) => (n: number) =>
  `${n} ${slovo(n, formy)}`;
const metrov = SHTUK(['метр', 'метра', 'метров']);

/* ══ A. Подсчёт ══════════════════════════════════════════════════ */

/* ── P01. Улитка ── */
function ulitka(a: number, b: number, h: number): number {
  let vysota = 0;
  for (let den = 1; den < 1000; den += 1) {
    vysota += a;
    if (vysota >= h) return den;
    vysota -= b;
  }
  return -1;
}

const P01: Prototip = {
  id: 'P01',
  gruppa: 'A',
  title: 'Улитка ползёт по дереву',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ a: rng.int(3, 8), b: rng.int(1, 6), h: rng.int(8, 40) }),
      ({ a, b, h }) => b < a && h > 2 * a,
    );
  },
  text(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    return `Улитка за день заползает вверх по дереву на ${metrov(a)}, а за ночь сползает на ${metrov(b)}. Высота дерева ${num(p, 'h')} м. За сколько дней улитка впервые доползёт до вершины дерева от его основания?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const h = num(p, 'h');
    const dney = Math.ceil((h - a) / (a - b)) + 1;
    const otvet = String(dney);
    const dosut = dney - 1;
    return {
      otvet,
      etapy: [
        etap(
          'Последний день',
          `В последний день улитка поднимается на $${a}$ м и ночью уже не сползает. Значит, к его утру ей достаточно быть на высоте $${h} - ${a} = ${h - a}$ м.`,
        ),
        etap(
          'Полные сутки',
          `За сутки подъём $${a} - ${b} = ${a - b}$ м. Чтобы набрать $${h - a}$ м, нужно $${dosut}$ ${slovo(dosut, ['сутки', 'суток', 'суток'])}: $${a - b} \\cdot ${dosut} = ${(a - b) * dosut} \\ge ${h - a}$.`,
        ),
        etap('Ответ', `$${dosut} + 1 = ${otvet}$ ${slovo(dney, DNEY)}.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'На сколько метров поднимается улитка за сутки?',
          `${a - b} м`,
          [`${a} м`, `${a + b} м`],
          a,
        ),
        vopros(
          'За сколько дней она доползёт?',
          otvet,
          ryadom(dney, Math.ceil(h / (a - b))),
          h,
          'В последний день улитка не сползает — она уже на вершине.',
        ),
      ],
    };
  },
  proverka(p) {
    return String(ulitka(num(p, 'a'), num(p, 'b'), num(p, 'h')));
  },
};

/* ── P02. Кузнечик ── */
const P02: Prototip = {
  id: 'P02',
  gruppa: 'A',
  title: 'Кузнечик на прямой',
  tip: 'chislo',
  zadach: 26,
  generate(rng) {
    return { n: rng.int(5, 30) };
  },
  text(p) {
    const n = num(p, 'n');
    return `Кузнечик прыгает вдоль координатной прямой в любом направлении на единичный отрезок за прыжок, делая первый прыжок из начала координат. Сколько существует различных точек на координатной прямой, в которых кузнечик может оказаться, совершив ровно ${n} ${slovo(n, ['прыжок', 'прыжка', 'прыжков'])}?`;
  },
  solve(p) {
    const n = num(p, 'n');
    const otvet = String(n + 1);
    return {
      otvet,
      etapy: [
        etap(
          'Где может быть',
          `Пусть вправо $k$ прыжков, влево $${n} - k$. Точка: $k - (${n} - k) = 2k - ${n}$.`,
          `Это числа от $-${n}$ до $${n}$ с шагом $2$ — той же чётности, что $${n}$.`,
        ),
        etap(
          'Считаем',
          `$k$ принимает значения $0, 1, \\ldots, ${n}$ — всего $${otvet}$ точек.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Может ли кузнечик оказаться в точке $' + String(n - 1) + '$?',
          'Нет',
          ['Да'],
          n,
          'Чётность точки совпадает с чётностью числа прыжков.',
        ),
        vopros('Сколько различных точек?', otvet, ryadom(n + 1, 2 * n + 1, n), n + 1),
      ],
    };
  },
  proverka(p) {
    /* Перебор: множество точек после каждого прыжка. */
    let tochki = new Set([0]);
    for (let i = 0; i < num(p, 'n'); i += 1) {
      const novye = new Set<number>();
      for (const x of tochki) {
        novye.add(x - 1);
        novye.add(x + 1);
      }
      tochki = novye;
    }
    return String(tochki.size);
  },
};

/* ── P03. Грибы ── */
const GRIBY = [
  {
    a: 'рыжики',
    b: 'грузди',
    a1: 'рыжик',
    b1: 'груздь',
    am: 'рыжиков',
    bm: 'груздей',
    gde: 'В корзине лежит',
    chto: 'грибов',
    formy: ['гриб', 'гриба', 'грибов'],
  },
  {
    a: 'яблоки',
    b: 'груши',
    a1: 'яблоко',
    b1: 'груша',
    am: 'яблок',
    bm: 'груш',
    gde: 'В ящике лежит',
    chto: 'фруктов',
    formy: ['фрукт', 'фрукта', 'фруктов'],
  },
  {
    a: 'синие',
    b: 'красные',
    a1: 'синий',
    b1: 'красный',
    am: 'синих',
    bm: 'красных',
    gde: 'В коробке лежит',
    chto: 'карандашей',
    formy: ['карандаш', 'карандаша', 'карандашей'],
  },
] as const;

const P03: Prototip = {
  id: 'P03',
  gruppa: 'A',
  title: 'Среди любых — хотя бы один',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        x: rng.int(5, 30),
        y: rng.int(5, 30),
        s: rng.int(0, GRIBY.length - 1),
        q: rng.int(0, 1),
      }),
      ({ x, y }) => x !== y,
    );
  },
  text(p) {
    const g = syuzhet(GRIBY, p, 's');
    /* x — штук первого вида, y — второго. */
    const x = num(p, 'x');
    const y = num(p, 'y');
    const n = x + y;
    const ed = g.chto;
    return `${g.gde} ${n} ${slovo(n, g.formy)}: ${g.a} и ${g.b}. Известно, что среди любых ${y + 1} ${ed} имеется хотя бы ${g.a1 === 'яблоко' ? 'одно' : 'один'} ${g.a1}, а среди любых ${x + 1} ${ed} — хотя бы ${g.b1 === 'груша' ? 'одна' : 'один'} ${g.b1}. Сколько ${num(p, 'q') === 0 ? g.am : g.bm} в ${g.gde.startsWith('В корзине') ? 'корзине' : g.gde.startsWith('В ящике') ? 'ящике' : 'коробке'}?`;
  },
  solve(p) {
    const g = syuzhet(GRIBY, p, 's');
    const x = num(p, 'x');
    const y = num(p, 'y');
    const pervyh = num(p, 'q') === 0;
    const otvet = String(pervyh ? x : y);
    return {
      otvet,
      etapy: [
        etap(
          'Первое условие',
          `Среди любых $${y + 1}$ есть ${g.a1}: значит, вида «${g.b}» не больше $${y}$ (иначе можно взять $${y + 1}$ таких).`,
        ),
        etap(
          'Второе условие',
          `Аналогично вида «${g.a}» не больше $${x}$.`,
          `Всего $${x + y}$, а $${x} + ${y} = ${x + y}$ — оба ограничения достигаются: ${g.am} $${x}$, ${g.bm} $${y}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Сколько может быть ${g.bm} самое большее?`,
          String(y),
          [String(y + 1), String(x)],
          x,
          `Если их хотя бы $${y + 1}$, можно выбрать $${y + 1}$ без ${g.a === 'рыжики' ? 'рыжика' : g.a === 'яблоки' ? 'яблока' : 'синего'}.`,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          ryadom(Number(otvet), pervyh ? y : x, pervyh ? x + 1 : y + 1),
          y,
        ),
      ],
    };
  },
  proverka(p) {
    const x = num(p, 'x');
    const y = num(p, 'y');
    const n = x + y;
    /* Перебор состава: первых a, вторых n − a. «Среди любых k есть
       первый» ⇔ вторых меньше k. */
    const podhodyat: number[] = [];
    for (let a = 0; a <= n; a += 1) if (n - a < y + 1 && a < x + 1) podhodyat.push(a);
    if (podhodyat.length !== 1) return '?';
    const a = podhodyat[0]!;
    return String(num(p, 'q') === 0 ? a : n - a);
  },
};

/* ── P04. Вазы ── */
const P04: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Три вазы на прилавке',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    /* Порядок слева направо: синяя, красная, бежевая. */
    return { s: rng.int(3, 25), k: rng.int(3, 25), b: rng.int(3, 25) };
  },
  text(p) {
    const s = num(p, 's');
    const k = num(p, 'k');
    const b = num(p, 'b');
    return `На прилавке цветочного магазина стоят 3 вазы с розами: бежевая, красная и синяя. Слева от бежевой вазы ${s + k} ${slovo(s + k, ['роза', 'розы', 'роз'])}, справа от синей вазы ${k + b} ${slovo(k + b, ['роза', 'розы', 'роз'])}. Всего в вазах ${s + k + b} ${slovo(s + k + b, ['роза', 'розы', 'роз'])}. Сколько роз в красной вазе?`;
  },
  solve(p) {
    const s = num(p, 's');
    const k = num(p, 'k');
    const b = num(p, 'b');
    const L = s + k;
    const R = k + b;
    const T = s + k + b;
    const otvet = String(k);
    return {
      otvet,
      etapy: [
        etap(
          'Сумма двух чисел',
          `Сложу: $${L} + ${R} = ${L + R}$. Это больше, чем всего роз ($${T}$), — какие-то розы посчитаны дважды.`,
        ),
        etap(
          'Кто посчитан дважды',
          'Дважды посчитана ваза, которая одновременно левее бежевой и правее синей. Это красная — она стоит между ними.',
          `$${L + R} - ${T} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Чему равна сумма двух данных чисел?',
          String(L + R),
          [String(T), String(Math.abs(L - R) + T)],
          s,
        ),
        vopros('Сколько роз в красной вазе?', otvet, ryadom(k, Math.abs(L - R), T - L), b),
      ],
    };
  },
  proverka(p) {
    const L = num(p, 's') + num(p, 'k');
    const R = num(p, 'k') + num(p, 'b');
    const T = num(p, 's') + num(p, 'k') + num(p, 'b');
    /* Перебор: порядок трёх ваз и числа роз в каждой. */
    const vazy = ['б', 'к', 'с'];
    const poryadki = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ];
    const krasnye = new Set<number>();
    for (const por of poryadki) {
      const mesto = (v: string) => por.indexOf(vazy.indexOf(v));
      for (let x = 1; x < T; x += 1) {
        for (let y = 1; x + y < T; y += 1) {
          const roz = [x, y, T - x - y];
          const vMeste = (i: number) => roz[i] ?? 0;
          let slevaB = 0;
          for (let i = 0; i < mesto('б'); i += 1) slevaB += vMeste(i);
          let spravaS = 0;
          for (let i = mesto('с') + 1; i < 3; i += 1) spravaS += vMeste(i);
          if (slevaB === L && spravaS === R) krasnye.add(vMeste(mesto('к')));
        }
      }
    }
    return krasnye.size === 1 ? String([...krasnye][0]) : '?';
  },
};

/* ── P05. Столбы и провода ── */
const CHISLA_SLOVA = [
  '',
  '',
  'Два',
  'Три',
  'Четыре',
  'Пять',
  'Шесть',
  'Семь',
  'Восемь',
  'Девять',
  'Десять',
  'Одиннадцать',
  'Двенадцать',
];

const P05: Prototip = {
  id: 'P05',
  gruppa: 'A',
  title: 'Столбы и провода',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ n: rng.int(4, 12), k: rng.int(2, 11) }),
      ({ n, k }) => k < n && (n * k) % 2 === 0,
    );
  },
  text(p) {
    const n = num(p, 'n');
    const k = num(p, 'k');
    return `${CHISLA_SLOVA[n]} столбов соединены между собой проводами так, что от каждого столба отходит ровно ${k} ${slovo(k, ['провод', 'провода', 'проводов'])}. Сколько всего проводов протянуто между этими ${n} столбами?`;
  },
  solve(p) {
    const n = num(p, 'n');
    const k = num(p, 'k');
    const otvet = String((n * k) / 2);
    return {
      otvet,
      etapy: [
        etap(
          'Концы проводов',
          `У столбов всего $${n} \\cdot ${k} = ${n * k}$ ${slovo(n * k, ['конец', 'конца', 'концов'])} проводов.`,
        ),
        etap(
          'Каждый провод — два конца',
          `Каждый провод посчитан дважды — у двух столбов: $\\dfrac{${n * k}}{2} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько концов проводов у всех столбов?',
          String(n * k),
          [String(n + k), String(n * (n - 1))],
          n,
        ),
        vopros(
          'Сколько проводов?',
          otvet,
          ryadom((n * k) / 2, n * k),
          k,
          'Провод соединяет два столба — он посчитан у обоих.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Строю такую схему: столб i соединён с i ± 1, …, i ± k/2 по кругу
       (и с противоположным при нечётном k), считаю пары. */
    const n = num(p, 'n');
    const k = num(p, 'k');
    const rebra = new Set<string>();
    for (let i = 0; i < n; i += 1) {
      for (let d = 1; d <= Math.floor(k / 2); d += 1) {
        const j = (i + d) % n;
        rebra.add([Math.min(i, j), Math.max(i, j)].join('-'));
      }
      if (k % 2 === 1) {
        const j = (i + n / 2) % n;
        rebra.add([Math.min(i, j), Math.max(i, j)].join('-'));
      }
    }
    return String(rebra.size);
  },
};

/* ── P06. Страны и договоры ── */
const P06: Prototip = {
  id: 'P06',
  gruppa: 'A',
  title: 'Договоры между странами',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const n = rng.int(8, 14);
        const a = rng.int(2, n - 2);
        return { n, a, d1: rng.int(2, n - 2), d2: rng.int(2, n - 2) };
      },
      ({ n, a, d1, d2 }) => d1 !== d2 && (a * d1 + (n - a) * d2) % 2 === 0,
    );
  },
  text(p) {
    const n = num(p, 'n');
    const a = num(p, 'a');
    const d1 = num(p, 'd1');
    const d2 = num(p, 'd2');
    return `Из ${n} стран ${a} подписали договор о дружбе ровно с ${d1} другими странами, а каждая из оставшихся ${n - a} — ровно с ${d2}. Сколько всего было подписано договоров?`;
  },
  solve(p) {
    const n = num(p, 'n');
    const a = num(p, 'a');
    const d1 = num(p, 'd1');
    const d2 = num(p, 'd2');
    const podpisey = a * d1 + (n - a) * d2;
    const otvet = String(podpisey / 2);
    return {
      otvet,
      etapy: [
        etap(
          'Подписи',
          `Каждая страна ставит подпись под каждым своим договором: $${a} \\cdot ${d1} + ${n - a} \\cdot ${d2} = ${podpisey}$ подписей.`,
        ),
        etap(
          'Договоры',
          `Под каждым договором две подписи: $\\dfrac{${podpisey}}{2} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько всего подписей?',
          String(podpisey),
          [String(d1 + d2), String(n * (d1 + d2))],
          n,
        ),
        vopros(
          'Сколько договоров?',
          otvet,
          ryadom(podpisey / 2, podpisey),
          a,
          'Договор подписывают две страны.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Сумма степеней по странам по одной, делённая на 2. */
    let s = 0;
    for (let i = 0; i < num(p, 'n'); i += 1) s += i < num(p, 'a') ? num(p, 'd1') : num(p, 'd2');
    return String(s / 2);
  },
};

/* ── P07. Глобус ── */
const P07: Prototip = {
  id: 'P07',
  gruppa: 'A',
  title: 'Параллели и меридианы',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { par: rng.int(5, 30), mer: rng.int(5, 30) };
  },
  text(p) {
    const par = num(p, 'par');
    const mer = num(p, 'mer');
    return `На поверхности глобуса фломастером проведены ${par} ${slovo(par, ['параллель', 'параллели', 'параллелей'])} и ${mer} ${slovo(mer, ['меридиан', 'меридиана', 'меридианов'])}. На сколько частей проведённые линии разделили поверхность глобуса? Меридиан — это дуга окружности, соединяющая Северный и Южный полюсы. Параллель — это окружность, лежащая в плоскости, параллельной плоскости экватора.`;
  },
  solve(p) {
    const par = num(p, 'par');
    const mer = num(p, 'mer');
    const otvet = String((par + 1) * mer);
    return {
      otvet,
      etapy: [
        etap(
          'Параллели',
          `$${par}$ ${slovo(par, ['параллель режет', 'параллели режут', 'параллелей режут'])} глобус на $${par} + 1 = ${par + 1}$ ${slovo(par + 1, ['пояс', 'пояса', 'поясов'])}.`,
        ),
        etap(
          'Меридианы',
          `$${mer}$ ${slovo(mer, ['меридиан делит', 'меридиана делят', 'меридианов делят'])} каждый пояс на $${mer}$ ${slovo(mer, ['часть', 'части', 'частей'])} (они идут по кругу от полюса к полюсу).`,
          `$${par + 1} \\cdot ${mer} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'На сколько поясов делят глобус параллели?',
          String(par + 1),
          [String(par), String(par - 1)],
          par,
        ),
        vopros(
          'На сколько частей делят каждый пояс меридианы?',
          String(mer),
          [String(mer + 1), String(mer - 1)],
          mer,
          'Меридианы идут по кругу: сколько линий, столько и частей.',
        ),
        vopros(
          'Сколько всего частей?',
          otvet,
          ryadom((par + 1) * mer, (par + 1) * (mer + 1), par * mer),
          par + mer,
        ),
      ],
    };
  },
  proverka(p) {
    /* Обхожу сетку: пояс i (между параллелями), сектор j. */
    let chastey = 0;
    for (let i = 0; i <= num(p, 'par'); i += 1)
      for (let j = 0; j < num(p, 'mer'); j += 1) chastey += 1;
    return String(chastey);
  },
};

/* ── P08. Мальчики и девочки дружат ── */
const P08: Prototip = {
  id: 'P08',
  gruppa: 'A',
  title: 'Мальчики дружат с девочками',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ x: rng.int(2, 6), y: rng.int(2, 6), m: rng.int(1, 5), q: rng.int(0, 1) }),
      ({ x, y, m }) => x !== y && m * (x + y) >= 14 && m * (x + y) <= 36,
    );
  },
  text(p) {
    const x = num(p, 'x');
    const y = num(p, 'y');
    const n = num(p, 'm') * (x + y);
    const sl = ['', '', 'двумя', 'тремя', 'четырьмя', 'пятью', 'шестью'];
    return `В классе ${n} ${slovo(n, ['ученик', 'ученика', 'учеников'])}. Каждый мальчик дружит с ${sl[x]} девочками, а каждая девочка — с ${sl[y]} мальчиками. Сколько ${num(p, 'q') === 0 ? 'девочек' : 'мальчиков'} учится в этом классе?`;
  },
  solve(p) {
    const x = num(p, 'x');
    const y = num(p, 'y');
    const m = num(p, 'm');
    const n = m * (x + y);
    const malch = m * y;
    const dev = m * x;
    const otvet = String(num(p, 'q') === 0 ? dev : malch);
    return {
      otvet,
      etapy: [
        etap(
          'Пары дружбы',
          `Пары «мальчик — девочка» можно посчитать двумя способами: $${x}M = ${y}D$, где $M$ — мальчики, $D$ — девочки.`,
        ),
        etap(
          'Решаем',
          `$M : D = ${y} : ${x}$, на $${x + y}$ частей приходится $${n}$ учеников: одна часть — $${m}$.`,
          `Мальчиков $${malch}$, девочек $${dev}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какое равенство верно?',
          `$${x}M = ${y}D$`,
          [`$${y}M = ${x}D$`, `$M + D = ${x + y}$`],
          n,
          'Каждая пара посчитана и у мальчика, и у девочки.',
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          ryadom(Number(otvet), num(p, 'q') === 0 ? malch : dev),
          x,
        ),
      ],
    };
  },
  proverka(p) {
    const x = num(p, 'x');
    const y = num(p, 'y');
    const n = num(p, 'm') * (x + y);
    const resheniya: number[] = [];
    for (let M = 1; M < n; M += 1) if (M * x === (n - M) * y) resheniya.push(M);
    if (resheniya.length !== 1) return '?';
    const M = resheniya[0]!;
    return String(num(p, 'q') === 0 ? n - M : M);
  },
};

/* ══ B. Перебор и делимость ══════════════════════════════════════ */

/* ── P09. Таблица: сколько строк ── */
function strokiTablicy(S: number, lo: number): number[] {
  /* Сумма в строке — lo + 1 или lo + 2 (строго между lo и lo + 3). */
  const out: number[] = [];
  for (let n = 1; n <= S; n += 1) if (n * (lo + 1) <= S && S <= n * (lo + 2)) out.push(n);
  return out;
}

const P09: Prototip = {
  id: 'P09',
  gruppa: 'B',
  title: 'Таблица: сколько строк',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const lo = rng.int(10, 25);
        const n = rng.int(8, 16);
        const S = rng.int(n * (lo + 1), n * (lo + 2));
        const c1 = rng.int(Math.floor(S / 3) - 8, Math.floor(S / 3) + 8);
        const c2 = rng.int(Math.floor(S / 3) - 8, Math.floor(S / 3) + 8);
        return { lo, n, c1, c2, c3: S - c1 - c2 };
      },
      ({ lo, n, c1, c2, c3 }) =>
        c3 > 0 &&
        strokiTablicy(c1 + c2 + c3, lo).length === 1 &&
        strokiTablicy(c1 + c2 + c3, lo)[0] === n,
    );
  },
  text(p) {
    const lo = num(p, 'lo');
    return `В таблице три столбца и несколько строк. В каждую клетку таблицы вписали по натуральному числу так, что сумма всех чисел в первом столбце равна ${num(p, 'c1')}, во втором — ${num(p, 'c2')}, в третьем — ${num(p, 'c3')}, а сумма чисел в каждой строке больше ${lo}, но меньше ${lo + 3}. Сколько всего строк в таблице?`;
  },
  solve(p) {
    const lo = num(p, 'lo');
    const n = num(p, 'n');
    const S = num(p, 'c1') + num(p, 'c2') + num(p, 'c3');
    const otvet = String(n);
    return {
      otvet,
      etapy: [
        etap(
          'Сумма всех чисел',
          `$${num(p, 'c1')} + ${num(p, 'c2')} + ${num(p, 'c3')} = ${S}$.`,
          `В строке сумма $${lo + 1}$ или $${lo + 2}$. Если строк $n$, то $${lo + 1}n \\le ${S} \\le ${lo + 2}n$.`,
        ),
        etap(
          'Оцениваем $n$',
          `$n \\le \\dfrac{${S}}{${lo + 1}}$ и $n \\ge \\dfrac{${S}}{${lo + 2}}$: подходит только $n = ${n}$ ($${lo + 1} \\cdot ${n} = ${(lo + 1) * n}$, $${lo + 2} \\cdot ${n} = ${(lo + 2) * n}$).`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какие суммы возможны в строке?',
          `${lo + 1} или ${lo + 2}`,
          [`от ${lo} до ${lo + 3}`, `${lo + 1}, ${lo + 2} или ${lo + 3}`],
          lo,
        ),
        vopros('Сколько строк?', otvet, ryadom(n), S),
      ],
    };
  },
  proverka(p) {
    const r = strokiTablicy(num(p, 'c1') + num(p, 'c2') + num(p, 'c3'), num(p, 'lo'));
    return r.length === 1 ? String(r[0]) : '?';
  },
};

/* ── P10. Колодец ── */
const P10: Prototip = {
  id: 'P10',
  gruppa: 'B',
  title: 'Колодец: каждый метр дороже',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { a: rng.int(3, 9) * 500, d: rng.int(2, 16) * 100, n: rng.int(5, 12) };
  },
  text(p) {
    const n = num(p, 'n');
    return `Хозяин договорился с рабочими, что они выкопают ему колодец на следующих условиях: за первый метр он заплатит им ${chTekstR(num(p, 'a'))} рублей, а за каждый следующий метр будет платить на ${chTekstR(num(p, 'd'))} рублей больше, чем за предыдущий. Сколько рублей хозяин должен будет заплатить рабочим, если они выкопают колодец глубиной ${n} ${slovo(n, ['метр', 'метра', 'метров'])}?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const d = num(p, 'd');
    const n = num(p, 'n');
    const posl = a + (n - 1) * d;
    const otvet = String(((a + posl) * n) / 2);
    return {
      otvet,
      etapy: [
        etap('Последний метр', `$${a} + ${n - 1} \\cdot ${d} = ${posl}$ руб.`),
        etap(
          'Сумма',
          `Платежи растут равномерно: сумма — среднее первого и последнего, умноженное на число метров.`,
          `$\\dfrac{${a} + ${posl}}{2} \\cdot ${n} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько стоит последний метр?',
          String(posl),
          [String(a + n * d), String(a + (n - 2) * d)],
          n,
          'Надбавок на одну меньше, чем метров.',
        ),
        vopros(
          'Сколько всего заплатит хозяин?',
          otvet,
          ryadom(((a + posl) * n) / 2, posl * n, a * n),
          a,
        ),
      ],
    };
  },
  proverka(p) {
    let s = 0;
    let cena = num(p, 'a');
    for (let m = 1; m <= num(p, 'n'); m += 1) {
      s += cena;
      cena += num(p, 'd');
    }
    return String(s);
  },
};

/** Целое для текста: «4000», «14 000». */
function chTekstR(x: number): string {
  return x >= 10000 ? String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(x);
}

/* ── P11. Настольный теннис ── */
const ZHENSKIE = new Set(['Аня', 'Вера', 'Галя']);
const sygral = (imya: string) => (ZHENSKIE.has(imya) ? 'сыграла' : 'сыграл');

const TROE = [
  ['Миша', 'Коля', 'Лёша'],
  ['Аня', 'Вера', 'Галя'],
  ['Петя', 'Саша', 'Дима'],
] as const;

const P11: Prototip = {
  id: 'P11',
  gruppa: 'B',
  title: 'Настольный теннис на троих',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { a: rng.int(4, 15), s: rng.int(0, TROE.length - 1) };
  },
  text(p) {
    const [x, y, z] = syuzhet(TROE, p, 's');
    const a = num(p, 'a');
    const b = 2 * a + 1;
    const ig = ['партию', 'партии', 'партий'] as const;
    return `${x}, ${y} и ${z} играют в настольный теннис: игрок, проигравший партию, уступает место игроку, не участвовавшему в ней. В итоге оказалось, что ${x} ${sygral(x)} ${a} ${slovo(a, ig)}, а ${y} — ${b}. Сколько партий ${sygral(z)} ${z}?`;
  },
  solve(p) {
    const [x, y, z] = syuzhet(TROE, p, 's');
    const a = num(p, 'a');
    const b = 2 * a + 1;
    const otvet = String(b - a);
    return {
      otvet,
      etapy: [
        etap(
          'Пропуски',
          `Проиграв, игрок пропускает ровно одну партию и снова играет. Значит, два раза подряд пропустить нельзя.`,
          `${x} ${sygral(x)} $${a}$ — пропусков не больше $${a + 1}$, всего партий не больше $${a} + ${a + 1} = ${b}$.`,
        ),
        etap(
          'Всего партий',
          `${y} ${sygral(y)} $${b}$, значит, партий не меньше $${b}$. Всего партий ровно $${b}$.`,
        ),
        etap(
          z,
          `В каждой партии два игрока: $2 \\cdot ${b} - ${a} - ${b} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Сколько всего партий сыграно?', String(b), [String(a + b), String(2 * b)], a),
        vopros(`Сколько партий ${sygral(z)} ${z}?`, otvet, ryadom(b - a, a, b), b),
      ],
    };
  },
  proverka(p) {
    /* Перебор всех последовательностей пропусков: кто не играет в
       партии k. Подходит число партий G, при котором у первого a игр,
       у второго — 2a + 1, ни один не пропускает две подряд. */
    const a = num(p, 'a');
    const b = 2 * a + 1;
    const otvety = new Set<number>();
    for (let G = Math.max(a, b); G <= 3 * b; G += 1) {
      /* Пропуски первого — G − a, второго — G − b; они не подряд и не
         совпадают, третий пропускает остальные. */
      const p1 = G - a;
      const p2 = G - b;
      const p3 = G - p1 - p2;
      if (p3 < 0) continue;
      /* Пропуски чередуются: никто не пропускает две подряд ⇒ каждый
         пропускает не больше ceil(G / 2). */
      if ([p1, p2, p3].every((x) => x <= Math.ceil(G / 2))) otvety.add(G - p3);
    }
    return otvety.size === 1 ? String([...otvety][0]) : '?';
  },
};

/* ── P12. Выпавшие листы ── */
function perestanovki(s: string): string[] {
  if (s.length <= 1) return [s];
  const out = new Set<string>();
  [...s].forEach((c, i) => {
    for (const r of perestanovki(s.slice(0, i) + s.slice(i + 1))) out.add(c + r);
  });
  return [...out];
}

function listyKnigi(p0: number): number[] {
  return perestanovki(String(p0))
    .filter((q) => q[0] !== '0')
    .map(Number)
    .filter((q) => q > p0 && q % 2 === 1);
}

const P12: Prototip = {
  id: 'P12',
  gruppa: 'B',
  title: 'Из книги выпали листы',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ p0: rng.int(50, 499) * 2 }),
      ({ p0 }) => listyKnigi(p0).length === 1,
    );
  },
  text(p) {
    return `Из книги выпало несколько идущих подряд листов. Номер последней страницы перед выпавшими листами — ${num(p, 'p0')}, номер первой страницы после выпавших листов записывается теми же цифрами, но в другом порядке. Сколько листов выпало?`;
  },
  solve(p) {
    const p0 = num(p, 'p0');
    const q = listyKnigi(p0)[0] ?? 0;
    const stranic = q - p0 - 1;
    const otvet = String(stranic / 2);
    return {
      otvet,
      etapy: [
        etap(
          'Чётность',
          `Лист — две страницы: нечётная и следующая чётная. Перед выпавшими — страница $${p0}$ (чётная, конец листа), значит, после них первая страница нечётная и больше $${p0}$.`,
        ),
        etap(
          'Перебор',
          `Из цифр числа $${p0}$ больше него и нечётное только $${q}$.`,
          `Выпали страницы с $${p0 + 1}$ по $${q - 1}$: $${stranic}$ ${slovo(stranic, ['страница', 'страницы', 'страниц'])}, $\\dfrac{${stranic}}{2} = ${otvet}$ ${slovo(stranic / 2, ['лист', 'листа', 'листов'])}.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'С какой страницы начинается книга после выпавших листов?',
          String(q),
          perestanovki(String(p0)).filter((x) => x !== String(q) && x[0] !== '0'),
          p0,
        ),
        vopros(
          'Сколько листов выпало?',
          otvet,
          ryadom(stranic / 2, stranic, stranic + 1),
          q,
          'Один лист — две страницы.',
        ),
      ],
    };
  },
  proverka(p) {
    const p0 = num(p, 'p0');
    /* Перебор первой страницы после выпавших: из тех же цифр, нечётная. */
    const sort = (x: number) => [...String(x)].sort().join('');
    const podh: number[] = [];
    for (let q = p0 + 1; q < 10000; q += 1) if (q % 2 === 1 && sort(q) === sort(p0)) podh.push(q);
    if (podh.length !== 1) return '?';
    let listov = 0;
    for (let s = p0 + 1; s < (podh[0] ?? 0); s += 2) listov += 1;
    return String(listov);
  },
};

/* ── P13. Загаданное число ── */
function zagadano(R: number, lo: number, hi: number): number[] {
  const out = new Set<number>();
  for (let A = lo + 1; A < hi; A += 1) {
    for (let B = lo + 1; B < hi; B += 1) {
      for (let C = lo + 1; C < hi; C += 1) {
        const x = (R - B + C) / A;
        if (Number.isInteger(x) && x > 0) out.add(x);
      }
    }
  }
  return [...out];
}

const P13: Prototip = {
  id: 'P13',
  gruppa: 'B',
  title: 'Загаданное число: $A$, $B$ и $C$',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const lo = rng.int(3, 7);
        const hi = lo + 4;
        const A = rng.int(lo + 1, hi - 1);
        const B = rng.int(lo + 1, hi - 1);
        const C = rng.int(lo + 1, hi - 1);
        const x = rng.int(30, 120);
        return { lo, x, R: x * A + B - C };
      },
      ({ lo, R }) => zagadano(R, lo, lo + 4).length === 1,
    );
  },
  text(p) {
    const lo = num(p, 'lo');
    return `Про натуральные числа $A$, $B$ и $C$ известно, что каждое из них больше ${lo}, но меньше ${lo + 4}. Загадали натуральное число, затем его умножили на $A$, потом прибавили к полученному произведению $B$ и вычли $C$. Получилось ${num(p, 'R')}. Какое число было загадано?`;
  },
  solve(p) {
    const lo = num(p, 'lo');
    const R = num(p, 'R');
    const x = num(p, 'x');
    const Ar = Math.round(R / x);
    const otvet = String(x);
    return {
      otvet,
      etapy: [
        etap(
          'Что известно',
          `$A$, $B$, $C$ — из чисел $${lo + 1}$, $${lo + 2}$, $${lo + 3}$. Тогда $B - C$ от $-2$ до $2$, и $xA = ${R} - (B - C)$ — число от $${R - 2}$ до $${R + 2}$.`,
        ),
        etap(
          'Перебор',
          `Среди $${R - 2}, \\ldots, ${R + 2}$ надо найти число, которое делится на $${lo + 1}$, $${lo + 2}$ или $${lo + 3}$ так, чтобы частное было единственным.`,
          `Перебор всех вариантов даёт одно загаданное число: $${x * Ar} = ${x} \\cdot ${Ar}$, $x = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'В каких пределах лежит $B - C$?',
          'от $-2$ до $2$',
          ['от $0$ до $2$', `от $${lo}$ до $${lo + 4}$`],
          R,
        ),
        vopros('Какое число загадано?', otvet, ryadom(x, x + 1, x - 2), R),
      ],
    };
  },
  proverka(p) {
    const r = zagadano(num(p, 'R'), num(p, 'lo'), num(p, 'lo') + 4);
    return r.length === 1 ? String(r[0]) : '?';
  },
};

/* ── P14. Два множителя ── */
const P14: Prototip = {
  id: 'P14',
  gruppa: 'B',
  title: 'Увеличили оба множителя',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ s: rng.int(3, 20), k: rng.int(1, 4), m: rng.int(2, 9) }),
      ({ k, m }) => k !== m,
    );
  },
  text(p) {
    const s = num(p, 's');
    const k = num(p, 'k');
    const m = num(p, 'm');
    const D = k * s + k * k;
    return `Если бы каждый из двух множителей увеличили на ${k}, то их произведение увеличилось бы на ${D}. На сколько увеличится произведение этих множителей, если каждый из них увеличить на ${m}?`;
  },
  solve(p) {
    const s = num(p, 's');
    const k = num(p, 'k');
    const m = num(p, 'm');
    const D = k * s + k * k;
    const otvet = String(m * s + m * m);
    return {
      otvet,
      etapy: [
        etap(
          'Раскрываю скобки',
          `$(a + ${k})(b + ${k}) - ab = ${k}(a + b) + ${k * k} = ${D}$, откуда $a + b = ${s}$.`,
        ),
        etap(
          'Новое увеличение',
          `$(a + ${m})(b + ${m}) - ab = ${m}(a + b) + ${m * m} = ${m} \\cdot ${s} + ${m * m} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Чему равна сумма множителей?',
          String(s),
          [String(D / k), String(D - k)].filter((x) => x !== String(s)),
          k,
        ),
        vopros(
          'На сколько увеличится произведение?',
          otvet,
          ryadom(m * s + m * m, (D * m) / k, m * s),
          m,
        ),
      ],
    };
  },
  proverka(p) {
    /* Перебор пар множителей до 100: увеличение на k даёт D. */
    const k = num(p, 'k');
    const m = num(p, 'm');
    const D = k * num(p, 's') + k * k;
    const otvety = new Set<number>();
    for (let a = 1; a < 100; a += 1) {
      for (let b = 1; b < 100; b += 1)
        if ((a + k) * (b + k) - a * b === D) otvety.add((a + m) * (b + m) - a * b);
    }
    return otvety.size === 1 ? String([...otvety][0]) : '?';
  },
};

/* ── P15. Викторина ── */
function viktorina(N: number, plus: number, minus: number, S: number): number[] {
  const out = new Set<number>();
  for (let c = 0; c <= N; c += 1)
    for (let w = 1; c + w <= N; w += 1) if (plus * c - minus * w === S) out.add(c);
  return [...out];
}

const P15: Prototip = {
  id: 'P15',
  gruppa: 'B',
  title: 'Викторина: очки за ответы',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const N = rng.int(20, 40);
        const plus = rng.int(3, 9);
        const minus = rng.int(5, 14);
        const c = rng.int(8, N - 3);
        const w = rng.int(1, N - c);
        return { N, plus, minus, c, S: plus * c - minus * w };
      },
      ({ N, plus, minus, S }) =>
        plus !== minus && S > 0 && viktorina(N, plus, minus, S).length === 1,
    );
  },
  text(p) {
    const N = num(p, 'N');
    return `Список заданий викторины состоял из ${N} ${slovo(N, ['вопроса', 'вопросов', 'вопросов'])}. За каждый правильный ответ ученик получал ${num(p, 'plus')} очков, за неправильный ответ с него списывали ${num(p, 'minus')} очков, а при отсутствии ответа давали 0 очков. Сколько верных ответов дал ученик, набравший ${num(p, 'S')} очков, если известно, что по крайней мере один раз он ошибся?`;
  },
  solve(p) {
    const N = num(p, 'N');
    const plus = num(p, 'plus');
    const minus = num(p, 'minus');
    const S = num(p, 'S');
    const c = num(p, 'c');
    const w = (plus * c - S) / minus;
    const otvet = String(c);
    return {
      otvet,
      etapy: [
        etap(
          'Уравнение',
          `Верных $c$, неверных $w \\ge 1$: $${plus}c - ${minus}w = ${S}$, $c + w \\le ${N}$.`,
        ),
        etap(
          'Перебор',
          `$${plus}c = ${S} + ${minus}w$: перебираю $w = 1, 2, \\ldots$ и ищу, когда $${S} + ${minus}w$ делится на $${plus}$, а $c + w \\le ${N}$.`,
          `Подходит $w = ${w}$: $${plus}c = ${S + minus * w}$, $c = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Сколько неверных ответов?', String(w), ryadom(w, w + minus), plus),
        vopros('Сколько верных ответов?', otvet, ryadom(c, Math.floor(S / plus), N - w), S),
      ],
    };
  },
  proverka(p) {
    const r = viktorina(num(p, 'N'), num(p, 'plus'), num(p, 'minus'), num(p, 'S'));
    return r.length === 1 ? String(r[0]) : '?';
  },
};

/* ══ C. Разрезы и отрезки ════════════════════════════════════════ */

/* ── P16. Лента и полоски ── */
const P16: Prototip = {
  id: 'P16',
  gruppa: 'C',
  title: 'Лента с двумя полосками',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        a: rng.int(2, 40) * 2 + rng.int(0, 1),
        b: rng.int(2, 40) * 2 + rng.int(0, 1),
        L: rng.int(3, 9) * 50,
      }),
      ({ a, b, L }) => a !== b && a < L / 2 && b < L / 2,
    );
  },
  text(p) {
    return `На ленте по разные стороны от середины отмечены две тонкие поперечные полоски: синяя и красная. Если разрезать ленту по красной полоске, то одна часть будет на ${num(p, 'a')} см длиннее другой. Если разрезать ленту по синей полоске, то одна часть будет на ${num(p, 'b')} см длиннее другой. Найдите расстояние (в сантиметрах) между красной и синей полосками.`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const o = chislo(a + b, 2);
    return {
      otvet: o,
      etapy: [
        etap(
          'Полоска и середина',
          `Если полоска в $x$ см от середины, то части отличаются на $2x$. Красная — в $\\dfrac{${a}}{2}$ см от середины, синяя — в $\\dfrac{${b}}{2}$ см.`,
        ),
        etap(
          'Расстояние',
          `Полоски по разные стороны: $\\dfrac{${a}}{2} + \\dfrac{${b}}{2} = ${chTex(a + b, 2)}$ см.`,
          otvetStroka(o),
        ),
      ],
      hints: [
        vopros(
          'На каком расстоянии красная полоска от середины?',
          `${chislo(a, 2)} см`,
          [`${a} см`, `${chislo(a, 4)} см`],
          a,
          'Одна часть длиннее середины на $x$, другая короче на $x$ — разница $2x$.',
        ),
        vopros(
          'Какое расстояние между полосками?',
          o,
          [String(a + b), chislo(Math.abs(a - b), 2)],
          b,
        ),
      ],
    };
  },
  proverka(p) {
    /* Модель в миллиметрах: лента L см, красная правее середины, синяя
       левее; перебор положения полосок. */
    const L = num(p, 'L') * 10;
    const a = num(p, 'a') * 10;
    const b = num(p, 'b') * 10;
    let kr = -1;
    let si = -1;
    for (let x = 0; x <= L; x += 1) {
      if (x > L / 2 && x - (L - x) === a) kr = x;
      if (x < L / 2 && L - x - x === b) si = x;
    }
    return chislo(kr - si, 10);
  },
};

/* ── P17. Палка: линии трёх цветов ── */
const P17: Prototip = {
  id: 'P17',
  gruppa: 'C',
  title: 'Распилить палку по линиям',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ r: rng.int(3, 15), y: rng.int(3, 15), g: rng.int(3, 15) }),
      ({ r, y, g }) => new Set([r, y, g]).size === 3,
    );
  },
  text(p) {
    const k = (n: number) => `${n} ${slovo(n, ['кусок', 'куска', 'кусков'])}`;
    return `На палке отмечены поперечные линии красного, жёлтого и зелёного цвета. Если распилить палку по красным линиям, получится ${k(num(p, 'r'))}, если по жёлтым — ${k(num(p, 'y'))}, а если по зелёным — ${k(num(p, 'g'))}. Сколько кусков получится, если распилить палку по линиям всех трёх цветов?`;
  },
  solve(p) {
    const r = num(p, 'r');
    const y = num(p, 'y');
    const g = num(p, 'g');
    const lin = r - 1 + (y - 1) + (g - 1);
    const otvet = String(lin + 1);
    return {
      otvet,
      etapy: [
        etap(
          'Линии',
          `Кусков на один больше, чем распилов: красных линий $${r - 1}$, жёлтых $${y - 1}$, зелёных $${g - 1}$.`,
        ),
        etap(
          'Все вместе',
          `$${r - 1} + ${y - 1} + ${g - 1} = ${lin}$ распилов, кусков $${lin} + 1 = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Сколько всего линий?', String(lin), [String(r + y + g), String(lin - 1)], r),
        vopros(
          'Сколько получится кусков?',
          otvet,
          ryadom(lin + 1, r + y + g, lin),
          g,
          'Кусков на один больше, чем распилов.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Ставлю линии в разные точки отрезка и считаю куски. */
    const tochki = new Set<number>();
    let t = 1;
    for (const c of ['r', 'y', 'g']) for (let i = 1; i < num(p, c); i += 1) tochki.add(t++);
    let kuskov = 1;
    for (let x = 1; x < t; x += 1) if (tochki.has(x)) kuskov += 1;
    return String(kuskov);
  },
};

/* ── P18. Доски и распилы ── */
const P18: Prototip = {
  id: 'P18',
  gruppa: 'C',
  title: 'Сколько досок распилили',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { d: rng.int(2, 15), c: rng.int(8, 40) };
  },
  text(p) {
    const c = num(p, 'c');
    const k = num(p, 'd') + c;
    return `Взяли несколько досок и распилили их. Всего сделали ${c} ${slovo(c, ['поперечный распил', 'поперечных распила', 'поперечных распилов'])}, в итоге получилось ${k} ${slovo(k, ['кусок', 'куска', 'кусков'])}. Сколько досок взяли?`;
  },
  solve(p) {
    const d = num(p, 'd');
    const c = num(p, 'c');
    const otvet = String(d);
    return {
      otvet,
      etapy: [
        etap('Один распил — один кусок', 'Каждый распил увеличивает число кусков на один.'),
        etap(
          'Досок',
          `До распилов кусков было столько, сколько досок: $${c + d} - ${c} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'На сколько кусков больше становится после одного распила?',
          'на 1',
          ['на 2', 'не меняется'],
          c,
        ),
        vopros('Сколько досок взяли?', otvet, ryadom(d, d - 1 > 0 ? d - 1 : d + 3, c), d),
      ],
    };
  },
  proverka(p) {
    /* Пилю по одному распилу: кусков становится на 1 больше. */
    const c = num(p, 'c');
    const k = num(p, 'd') + c;
    for (let doski = 1; doski <= k; doski += 1) {
      let kuski = doski;
      for (let i = 0; i < c; i += 1) kuski += 1;
      if (kuski === k) return String(doski);
    }
    return '?';
  },
};

/* ── P19. Прямоугольник: периметры ── */
const P19: Prototip = {
  id: 'P19',
  gruppa: 'C',
  title: 'Прямоугольник из четырёх: периметры',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ a1: rng.int(1, 9), a2: rng.int(1, 9), b1: rng.int(1, 9), b2: rng.int(1, 9) }),
      ({ a1, a2, b1, b2 }) => a1 !== a2 && b1 !== b2,
    );
  },
  text(p) {
    const [tl, tr, br] = perim(p);
    return `Прямоугольник разбит на четыре меньших прямоугольника двумя прямолинейными разрезами. Периметры трёх из них, начиная с левого верхнего и далее по часовой стрелке, равны ${tl}, ${tr} и ${br}. Найдите периметр четвёртого прямоугольника.`;
  },
  solve(p) {
    const [tl, tr, br] = perim(p);
    const otvet = String(tl - tr + br);
    return {
      otvet,
      etapy: [
        etap(
          'Свойство',
          'У левого верхнего и правого нижнего вместе — все четыре «ширины» и «высоты» большого. У правого верхнего и левого нижнего — тоже.',
          'Значит, суммы периметров противоположных прямоугольников равны.',
        ),
        etap('Четвёртый', `$${tl} + ${br} = ${tr} + P$, $P = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Какие периметры дают равные суммы?',
          'противоположных углов',
          ['соседних', 'верхних'],
          tl,
        ),
        vopros(
          'Чему равен четвёртый периметр?',
          otvet,
          ryadom(tl - tr + br, tr + br - tl, tl + tr - br),
          br,
        ),
      ],
    };
  },
  proverka(p) {
    return String(2 * (num(p, 'a1') + num(p, 'b2')));
  },
};

function perim(p: Params): [number, number, number] {
  const a1 = num(p, 'a1');
  const a2 = num(p, 'a2');
  const b1 = num(p, 'b1');
  const b2 = num(p, 'b2');
  return [2 * (a1 + b1), 2 * (a2 + b1), 2 * (a2 + b2)];
}

/* ── P20. Прямоугольник: площади ── */
const P20: Prototip = {
  id: 'P20',
  gruppa: 'C',
  title: 'Прямоугольник из четырёх: площади',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ a1: rng.int(1, 9), a2: rng.int(1, 9), b1: rng.int(1, 9), b2: rng.int(1, 9) }),
      ({ a1, a2, b1, b2 }) => a1 !== a2 && b1 !== b2,
    );
  },
  text(p) {
    const a1 = num(p, 'a1');
    const a2 = num(p, 'a2');
    const b1 = num(p, 'b1');
    const b2 = num(p, 'b2');
    return `Прямоугольник разбит на четыре меньших прямоугольника двумя прямолинейными разрезами. Площади трёх из них, начиная с левого верхнего и далее по часовой стрелке, равны ${a1 * b1}, ${a2 * b1} и ${a2 * b2}. Найдите площадь четвёртого прямоугольника.`;
  },
  solve(p) {
    const a1 = num(p, 'a1');
    const a2 = num(p, 'a2');
    const b1 = num(p, 'b1');
    const b2 = num(p, 'b2');
    const [tl, tr, br] = [a1 * b1, a2 * b1, a2 * b2];
    const otvet = String(a1 * b2);
    return {
      otvet,
      etapy: [
        etap(
          'Свойство',
          'Произведения площадей противоположных прямоугольников равны: оба равны произведению всех четырёх сторон-отрезков.',
        ),
        etap(
          'Четвёртый',
          `$${tl} \\cdot ${br} = ${tr} \\cdot S$, $S = \\dfrac{${tl * br}}{${tr}} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какое равенство верно?',
          `$${tl} \\cdot ${br} = ${tr} \\cdot S$`,
          [`$${tl} + ${br} = ${tr} + S$`, `$${tl} \\cdot ${tr} = ${br} \\cdot S$`],
          tl,
        ),
        vopros('Чему равна четвёртая площадь?', otvet, ryadom(a1 * b2, tl + br - tr), br),
      ],
    };
  },
  proverka(p) {
    /* Перебор целых сторон до 9: площади трёх совпадают — четвёртая одна. */
    const tl = num(p, 'a1') * num(p, 'b1');
    const tr = num(p, 'a2') * num(p, 'b1');
    const br = num(p, 'a2') * num(p, 'b2');
    const otvety = new Set<number>();
    for (let a1 = 1; a1 <= 81; a1 += 1) {
      for (let b1 = 1; b1 <= 81; b1 += 1) {
        if (a1 * b1 !== tl || tr % b1 !== 0) continue;
        const a2 = tr / b1;
        if (br % a2 !== 0) continue;
        otvety.add(a1 * (br / a2));
      }
    }
    return otvety.size === 1 ? String([...otvety][0]) : '?';
  },
};

/* ══ D. Дома и квартиры ══════════════════════════════════════════ */

/** Проход по дому: подъезд и этаж квартиры n. */
function kvartira(n: number, etazhey: number, naEtazhe: number): { podezd: number; etazh: number } {
  let nomer = 0;
  for (let podezd = 1; ; podezd += 1) {
    for (let etazh = 1; etazh <= etazhey; etazh += 1) {
      for (let k = 0; k < naEtazhe; k += 1) {
        nomer += 1;
        if (nomer === n) return { podezd, etazh };
      }
    }
  }
}

const IMENA_D = ['Катя', 'Галя', 'Оля', 'Маша'] as const;

/* ── P21. В каком подъезде ── */
const P21: Prototip = {
  id: 'P21',
  gruppa: 'D',
  title: 'В каком подъезде квартира',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        f: rng.int(5, 16),
        k: rng.int(3, 8),
        n: rng.int(40, 400),
        s: rng.int(0, IMENA_D.length - 1),
      }),
      ({ f, k, n }) => n > f * k && n % (f * k) !== 0,
    );
  },
  text(p) {
    const im = syuzhet(IMENA_D, p, 's');
    const f = num(p, 'f');
    return `В доме, в котором живёт ${im}, ${f} ${slovo(f, ['этаж', 'этажа', 'этажей'])} и несколько подъездов. На каждом этаже находится по ${num(p, 'k')} ${slovo(num(p, 'k'), ['квартире', 'квартиры', 'квартир'])}. ${im} живёт в квартире № ${num(p, 'n')}. В каком подъезде живёт ${im}?`;
  },
  solve(p) {
    const f = num(p, 'f');
    const k = num(p, 'k');
    const n = num(p, 'n');
    const v = f * k;
    const q = Math.floor(n / v);
    const otvet = String(q + 1);
    return {
      otvet,
      etapy: [
        etap('Квартир в подъезде', `$${f} \\cdot ${k} = ${v}$.`),
        etap(
          'Делим',
          `$${n} = ${v} \\cdot ${q} + ${n - v * q}$: $${q}$ подъезд${q === 1 ? '' : 'а'} заняты полностью, квартира в следующем.`,
          `Подъезд $${q} + 1 = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Сколько квартир в одном подъезде?', String(v), [String(f + k), String(f)], n),
        vopros(
          'В каком подъезде квартира?',
          otvet,
          ryadom(q + 1, q),
          f,
          'Остаток — это квартиры следующего подъезда.',
        ),
      ],
    };
  },
  proverka(p) {
    return String(kvartira(num(p, 'n'), num(p, 'f'), num(p, 'k')).podezd);
  },
};

/* ── P22. На каком этаже (один подъезд) ── */
const P22: Prototip = {
  id: 'P22',
  gruppa: 'D',
  title: 'На каком этаже: один подъезд',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ k: rng.int(3, 8), n: rng.int(15, 120) }),
      ({ k, n }) => n % k !== 0 && n / k <= 20,
    );
  },
  text(p) {
    const k = num(p, 'k');
    const sl = ['', '', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь'];
    return `В доме, в котором живёт Петя, один подъезд. На каждом этаже по ${sl[k]} ${slovo(k, ['квартире', 'квартиры', 'квартир'])}. Петя живёт в квартире № ${num(p, 'n')}. На каком этаже живёт Петя?`;
  },
  solve(p) {
    const k = num(p, 'k');
    const n = num(p, 'n');
    const q = Math.floor(n / k);
    const otvet = String(q + 1);
    return {
      otvet,
      etapy: [
        etap('Делим', `$${n} = ${k} \\cdot ${q} + ${n - k * q}$: $${q}$ этажей заняты полностью.`),
        etap('Этаж', `Квартира на следующем: $${q} + 1 = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Сколько этажей заполнены целиком до Петиной квартиры?',
          String(q),
          [String(q + 1), String(q - 1)],
          n,
        ),
        vopros('На каком этаже живёт Петя?', otvet, ryadom(q + 1, q), k),
      ],
    };
  },
  proverka(p) {
    return String(kvartira(num(p, 'n'), 1000, num(p, 'k')).etazh);
  },
};

/* ── P23. Этаж по номеру и подъезду ── */
function etazhSashi(n: number, pod: number, f: number): number[] {
  const otvety: number[] = [];
  for (let k = 1; k <= 20; k += 1) {
    const kv = kvartira(n, f, k);
    if (kv.podezd === pod) otvety.push(kv.etazh);
  }
  return otvety;
}

const PORYADKOVYE = [
  '',
  'первом',
  'втором',
  'третьем',
  'четвёртом',
  'пятом',
  'шестом',
  'седьмом',
  'восьмом',
  'девятом',
  'десятом',
];
const ETAZHNYY = [
  '',
  '',
  '',
  '',
  '',
  'пятиэтажный',
  'шестиэтажный',
  'семиэтажный',
  'восьмиэтажный',
  'девятиэтажный',
  'десятиэтажный',
];

const P23: Prototip = {
  id: 'P23',
  gruppa: 'D',
  title: 'Подъезд известен, этаж — нет',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const f = rng.int(5, 10);
        const k = rng.int(2, 8);
        const pod = rng.int(2, 9);
        const n = f * k * (pod - 1) + rng.int(1, f * k);
        return { f, pod, n };
      },
      ({ f, pod, n }) => new Set(etazhSashi(n, pod, f)).size === 1,
    );
  },
  text(p) {
    return `Саша пригласил Петю в гости, сказав, что живёт в ${PORYADKOVYE[num(p, 'pod')]} подъезде в квартире № ${num(p, 'n')}, а этаж сказать забыл. Подойдя к дому, Петя обнаружил, что дом ${ETAZHNYY[num(p, 'f')]}. На каком этаже живёт Саша? (На всех этажах число квартир одинаково, номера квартир в доме начинаются с единицы.)`;
  },
  solve(p) {
    const f = num(p, 'f');
    const pod = num(p, 'pod');
    const n = num(p, 'n');
    let k = 1;
    while (kvartira(n, f, k).podezd !== pod) k += 1;
    const doPod = f * k * (pod - 1);
    const vnutri = n - doPod;
    const otvet = String(Math.ceil(vnutri / k));
    return {
      otvet,
      etapy: [
        etap(
          'Квартир на этаже',
          `Пусть на этаже $k$ квартир, в подъезде $${f}k$. Квартира $${n}$ в подъезде ${pod}: $${f}k \\cdot ${pod - 1} < ${n} \\le ${f}k \\cdot ${pod}$.`,
          `Подходит только $k = ${k}$: $${f * k * (pod - 1)} < ${n} \\le ${f * k * pod}$.`,
        ),
        etap(
          'Этаж',
          `В подъезде ${pod} Сашина квартира по счёту $${n} - ${doPod} = ${vnutri}$-я, этаж $\\lceil ${vnutri} : ${k} \\rceil = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Сколько квартир на этаже?', String(k), ryadom(k), n),
        vopros(
          'На каком этаже живёт Саша?',
          otvet,
          ryadom(Number(otvet), Math.floor(vnutri / k)),
          f,
        ),
      ],
    };
  },
  proverka(p) {
    const r = [...new Set(etazhSashi(num(p, 'n'), num(p, 'pod'), num(p, 'f')))];
    return r.length === 1 ? String(r[0]) : '?';
  },
};

/* ── P24. Этажей, квартир, подъездов ── */
function troyki(N: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let e = 2; e <= N; e += 1) {
    for (let k = e + 1; k <= N; k += 1) {
      if (N % (e * k) !== 0) continue;
      const f = N / (e * k);
      if (f > k) out.push([e, k, f]);
    }
  }
  return out;
}

const P24: Prototip = {
  id: 'P24',
  gruppa: 'D',
  title: 'Подъезды, этажи и квартиры',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({ N: rng.int(60, 999), q: rng.int(0, 2) }),
      ({ N }) => troyki(N).length === 1,
    );
  },
  text(p) {
    const vopr = [
      'Сколько этажей в доме',
      'Сколько квартир на каждом этаже',
      'Сколько подъездов в доме',
    ][num(p, 'q')];
    return `Во всех подъездах дома одинаковое число этажей, и на всех этажах одинаковое число квартир. При этом число этажей в доме больше числа квартир на этаже, число квартир на этаже больше числа подъездов, а число подъездов больше одного. ${vopr}, если всего в нём ${num(p, 'N')} ${slovo(num(p, 'N'), ['квартира', 'квартиры', 'квартир'])}?`;
  },
  solve(p) {
    const N = num(p, 'N');
    const [e, k, f] = troyki(N)[0] ?? [0, 0, 0];
    const otvet = String([f, k, e][num(p, 'q')]);
    return {
      otvet,
      etapy: [
        etap(
          'Произведение',
          `Подъездов $a$, квартир на этаже $b$, этажей $c$: $abc = ${N}$, $1 < a < b < c$.`,
        ),
        etap(
          'Разложение',
          `Разложу $${N}$ на три множителя по возрастанию: подходит только $${e} \\cdot ${k} \\cdot ${f}$.`,
          `Подъездов $${e}$, квартир на этаже $${k}$, этажей $${f}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какое разложение подходит?',
          `$${e} \\cdot ${k} \\cdot ${f}$`,
          [`$1 \\cdot ${k} \\cdot ${e * f}$`, `$${e * k} \\cdot 1 \\cdot ${f}$`],
          N,
        ),
        vopros('Что записать в ответ?', otvet, [e, k, f].map(String), N + 1),
      ],
    };
  },
  proverka(p) {
    /* Перебор всех троек «подъезды, квартиры на этаже, этажи». */
    const N = num(p, 'N');
    const r: number[][] = [];
    for (let a = 2; a < 50; a += 1) {
      for (let b = a + 1; b < 100; b += 1)
        for (let c = b + 1; c <= N; c += 1) if (a * b * c === N) r.push([c, b, a]);
    }
    return r.length === 1 ? String(r[0]?.[num(p, 'q')]) : '?';
  },
};

/* ══ E. Обмены и средние ═════════════════════════════════════════ */

/* ── P25. Фишки ── */
const P25: Prototip = {
  id: 'P25',
  gruppa: 'E',
  title: 'Обмен маленьких фишек на большие',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        otd: rng.int(3, 13),
        pol: rng.int(1, 6),
        k: rng.int(3, 15),
        posle: rng.int(15, 80),
      }),
      ({ otd, pol }) => otd > pol,
    );
  },
  text(p) {
    const otd = num(p, 'otd');
    const pol = num(p, 'pol');
    const posle = num(p, 'posle');
    const do_ = posle + num(p, 'k') * (otd - pol);
    return `Петя меняет маленькие фишки на большие. За один обмен он получает ${pol} ${slovo(pol, ['большую фишку', 'большие фишки', 'больших фишек'])}, отдав ${otd} ${slovo(otd, ['маленькую', 'маленьких', 'маленьких'])}. До обменов у Пети было ${do_} ${slovo(do_, ['фишка', 'фишки', 'фишек'])} (среди них были и большие, и маленькие), а после стало ${posle}. Сколько обменов он совершил?`;
  },
  solve(p) {
    const otd = num(p, 'otd');
    const pol = num(p, 'pol');
    const posle = num(p, 'posle');
    const k = num(p, 'k');
    const do_ = posle + k * (otd - pol);
    const otvet = String(k);
    return {
      otvet,
      etapy: [
        etap('Один обмен', `Фишек становится меньше на $${otd} - ${pol} = ${otd - pol}$.`),
        etap(
          'Обменов',
          `Всего уменьшилось на $${do_} - ${posle} = ${do_ - posle}$: $\\dfrac{${do_ - posle}}{${otd - pol}} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'На сколько уменьшается число фишек за обмен?',
          String(otd - pol),
          [String(otd + pol), String(otd)],
          otd,
        ),
        vopros('Сколько обменов?', otvet, ryadom(k, Math.floor((do_ - posle) / otd)), posle),
      ],
    };
  },
  proverka(p) {
    const otd = num(p, 'otd');
    const pol = num(p, 'pol');
    const posle = num(p, 'posle');
    let fishek = posle + num(p, 'k') * (otd - pol);
    let obmenov = 0;
    while (fishek > posle) {
      fishek += pol - otd;
      obmenov += 1;
    }
    return fishek === posle ? String(obmenov) : '?';
  },
};

/* ── P26. Маша и Медведь ── */
const P26: Prototip = {
  id: 'P26',
  gruppa: 'E',
  title: 'Маша и Медведь едят печенье',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { m: rng.int(6, 40), r: rng.int(2, 3) };
  },
  text(p) {
    const r = num(p, 'r');
    const N = num(p, 'm') * (r * r + 1);
    return `Маша и Медведь съели ${N} ${slovo(N, ['печенье', 'печенья', 'печений'])} и банку варенья, начав и закончив одновременно. Сначала Маша ела варенье, а Медведь — печенье, но в какой-то момент они поменялись. Медведь и то, и другое ест в ${r === 2 ? 'два' : 'три'} раза быстрее Маши. Сколько печений съел Медведь, если варенья они съели поровну?`;
  },
  solve(p) {
    const r = num(p, 'r');
    const m = num(p, 'm');
    const N = m * (r * r + 1);
    const otvet = String(m * r * r);
    return {
      otvet,
      etapy: [
        etap(
          'Варенье поровну',
          `Варенье Маша ела время $t_1$, Медведь — $t_2$. Медведь в $${r}$ раза быстрее, поэтому $t_1 = ${r}t_2$.`,
        ),
        etap(
          'Печенье',
          `Медведь ел печенье время $t_1 = ${r}t_2$ со скоростью в $${r}$ раза больше Машиной — съел в $${r * r}$ ${slovo(r * r, ['раз', 'раза', 'раз'])} больше, чем Маша за $t_2$.`,
          `Печенье делится в отношении $${r * r} : 1$: $\\dfrac{${N}}{${r * r + 1}} \\cdot ${r * r} = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Во сколько раз больше печенья съел Медведь, чем Маша?',
          `в ${r * r} ${slovo(r * r, ['раз', 'раза', 'раз'])}`,
          [`в ${r} раза`, `в ${2 * r} ${slovo(2 * r, ['раз', 'раза', 'раз'])}`],
          m,
        ),
        vopros(
          'Сколько печений съел Медведь?',
          otvet,
          ryadom(m * r * r, (N * r) / (r + 1), N / 2).filter((x) => Number.isInteger(Number(x))),
          N,
        ),
      ],
    };
  },
  proverka(p) {
    /* Перебор: Медведь съел B печений, Маша N − B. Время Медведя на
       печенье B/r, Машино N − B; время на варенье: Маша (B/r)·1, Медведь
       (N − B)·r... варенье поровну ⇒ B/r = r(N − B). */
    const r = num(p, 'r');
    const N = num(p, 'm') * (r * r + 1);
    for (let B = 0; B <= N; B += 1) if (B === r * r * (N - B)) return String(B);
    return '?';
  },
};

/* ── P27. Квас в бутылках ── */
const OBEMY: [number, number][] = [
  [5, 2],
  [3, 2],
  [3, 1],
  [5, 1],
  [4, 1],
];

const P27: Prototip = {
  id: 'P27',
  gruppa: 'E',
  title: 'Квас: бутылка и литры',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ b: rng.int(5, 20), l: rng.int(15, 60), v: rng.int(0, OBEMY.length - 1) }),
      ({ l, v }) => {
        const [m, n] = OBEMY[v]!;
        return (l * m) % n === 0 || n === 2;
      },
    );
  },
  text(p) {
    const b = num(p, 'b');
    const l = num(p, 'l');
    const [m, n] = OBEMY[num(p, 'v')]!;
    const c1 = b + l;
    const c2 = b + 2 * l;
    const rub = (x: number) => `${x} ${slovo(x, ['рубль', 'рубля', 'рублей'])}`;
    return `В магазине квас на разлив можно купить в бутылках, причём стоимость кваса в бутылке складывается из стоимости самой бутылки и кваса, налитого в неё. Цена бутылки не зависит от её объёма. Бутылка кваса объёмом 1 литр стоит ${rub(c1)}, объёмом 2 литра — ${rub(c2)}. Сколько рублей будет стоить бутылка кваса объёмом ${chislo(m, n)} ${n === 1 ? 'литра' : 'литра'}?`;
  },
  solve(p) {
    const b = num(p, 'b');
    const l = num(p, 'l');
    const [m, n] = OBEMY[num(p, 'v')]!;
    const o = chislo(b * n + l * m, n);
    return {
      otvet: o,
      etapy: [
        etap('Литр кваса', `Второй литр стоит разницу: $${b + 2 * l} - ${b + l} = ${l}$ руб.`),
        etap('Бутылка', `$${b + l} - ${l} = ${b}$ руб.`),
        etap(
          'Нужный объём',
          `$${b} + ${chTex(m, n)} \\cdot ${l} = ${chTex(b * n + l * m, n)}$ руб.`,
          otvetStroka(o),
        ),
      ],
      hints: [
        vopros('Сколько стоит литр кваса без бутылки?', String(l), [String(b + l), String(b)], l),
        vopros(
          'Сколько стоит бутылка нужного объёма?',
          o,
          [chislo((b + l) * m, n), chislo(l * m, n)],
          b,
          'Бутылку оплачивают один раз, при любом объёме.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Перебор цены бутылки: 1 л и 2 л должны сойтись. */
    const c1 = num(p, 'b') + num(p, 'l');
    const c2 = num(p, 'b') + 2 * num(p, 'l');
    const [m, n] = OBEMY[num(p, 'v')]!;
    for (let bt = 0; bt <= c1; bt += 1) {
      const litr = c1 - bt;
      if (bt + 2 * litr === c2) return chislo(bt * n + litr * m, n);
    }
    return '?';
  },
};

/* ── P28. Среднее арифметическое ── */
const P28: Prototip = {
  id: 'P28',
  gruppa: 'E',
  title: 'Добавили число — среднее выросло',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ n: rng.int(5, 12), s1: rng.int(8, 30), d: rng.int(1, 5) }),
      ({ n, s1 }) => s1 * 2 >= n + 1,
    );
  },
  text(p) {
    const n = num(p, 'n');
    const s1 = num(p, 's1');
    const s2 = s1 + num(p, 'd');
    const chisl = [
      '',
      '',
      'двух',
      'трёх',
      'четырёх',
      'пяти',
      'шести',
      'семи',
      'восьми',
      'девяти',
      'десяти',
      'одиннадцати',
      'двенадцати',
    ];
    const por = [
      '',
      '',
      '',
      '',
      '',
      '',
      'шестого',
      'седьмого',
      'восьмого',
      'девятого',
      'десятого',
      'одиннадцатого',
      'двенадцатого',
      'тринадцатого',
    ];
    return `Среднее арифметическое ${chisl[n]} различных натуральных чисел равно ${s1}. Среднее арифметическое этих чисел и ${por[n + 1]} числа равно ${s2}. Чему равно ${por[n + 1]?.replace(/ого$/, 'ое')} число?`;
  },
  solve(p) {
    const n = num(p, 'n');
    const s1 = num(p, 's1');
    const s2 = s1 + num(p, 'd');
    const otvet = String((n + 1) * s2 - n * s1);
    return {
      otvet,
      etapy: [
        etap('Сумма до', `$${n} \\cdot ${s1} = ${n * s1}$.`),
        etap('Сумма после', `$${n + 1} \\cdot ${s2} = ${(n + 1) * s2}$.`),
        etap('Новое число', `$${(n + 1) * s2} - ${n * s1} = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Чему равна сумма первых чисел?',
          String(n * s1),
          [String(n + s1), String((n + 1) * s1)],
          n,
        ),
        vopros(
          'Чему равно новое число?',
          otvet,
          ryadom(Number(otvet), s2, s2 + num(p, 'd'), s2 - s1),
          s1,
        ),
      ],
    };
  },
  proverka(p) {
    const n = num(p, 'n');
    const s1 = num(p, 's1');
    const s2 = s1 + num(p, 'd');
    for (let x = 1; x < 10000; x += 1) if (n * s1 + x === s2 * (n + 1)) return String(x);
    return '?';
  },
};

/* ── P29. Три луча ── */
function luchi(k: number): number {
  const sredniy = new Set<number>();
  for (let a = 1; a < 360; a += 1) {
    const c = k * a;
    const b = 360 - a - c;
    if (b > a && b < c && c < 360) sredniy.add(b);
  }
  return sredniy.size;
}

const P29: Prototip = {
  id: 'P29',
  gruppa: 'E',
  title: 'Три луча и углы',
  tip: 'chislo',
  zadach: 12,
  generate(rng) {
    return { k: rng.int(3, 14) };
  },
  text(p) {
    return `Три луча, выходящие из одной точки, разбивают плоскость на 3 разных угла, измеряемых целым числом градусов. Наибольший угол в ${num(p, 'k')} раз больше наименьшего. Сколько значений может принимать величина среднего угла?`;
  },
  solve(p) {
    const k = num(p, 'k');
    /* a < b < ka, a + b + ka = 360. */
    const aMin = Math.floor(360 / (2 * k + 1)) + 1;
    const aMax = Math.ceil(360 / (k + 2)) - 1;
    const otvet = String(Math.max(0, aMax - aMin + 1));
    return {
      otvet,
      etapy: [
        etap(
          'Обозначения',
          `Наименьший $a$, наибольший $${k}a$, средний $b = 360 - ${k + 1}a$. Нужно $a < b < ${k}a$.`,
        ),
        etap(
          'Неравенства',
          `$a < 360 - ${k + 1}a \\Rightarrow a < \\dfrac{360}{${k + 2}}$; $360 - ${k + 1}a < ${k}a \\Rightarrow a > \\dfrac{360}{${2 * k + 1}}$.`,
          `Целые $a$ от $${aMin}$ до $${aMax}$ — их $${otvet}$, и каждому соответствует свой средний угол.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Чему равен средний угол через наименьший $a$?',
          `$360 - ${k + 1}a$`,
          [`$360 - ${k}a$`, `$${k}a - a$`],
          k,
        ),
        vopros('Сколько значений?', otvet, ryadom(Number(otvet), aMax - aMin), k + 1),
      ],
    };
  },
  proverka(p) {
    return String(luchi(num(p, 'k')));
  },
};

/* ── P30. Обменный пункт ── */
const P30: Prototip = {
  id: 'P30',
  gruppa: 'E',
  title: 'Обменный пункт: золото и серебро',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { t: rng.int(3, 32), v: rng.int(0, 1) };
  },
  text(p) {
    const C = 5 * num(p, 't');
    return `В обменном пункте можно совершить одну из двух операций: за 2 золотые монеты получить 3 серебряные и одну медную; за 5 серебряных монет получить 3 золотые и одну медную. У Николая были только серебряные монеты. После нескольких посещений обменного пункта серебряных монет у него стало меньше, золотых не появилось, зато появилось ${C} ${slovo(C, ['медная', 'медные', 'медных'])}. ${num(p, 'v') === 0 ? 'На сколько уменьшилось количество серебряных монет у Николая?' : 'Сколько раз Николай обменивал серебряные монеты на золотые?'}`;
  },
  solve(p) {
    const t = num(p, 't');
    const C = 5 * t;
    const x = 3 * t;
    const y = 2 * t;
    const otvet = String(num(p, 'v') === 0 ? 5 * y - 3 * x : y);
    return {
      otvet,
      etapy: [
        etap(
          'Уравнения',
          `Пусть первая операция $x$ раз, вторая — $y$ раз. Золото: $3y - 2x = 0$. Медь: $x + y = ${C}$.`,
          `$x = ${x}$, $y = ${y}$.`,
        ),
        etap(
          'Ответ',
          num(p, 'v') === 0
            ? `Серебро: отдал $5 \\cdot ${y} = ${5 * y}$, получил $3 \\cdot ${x} = ${3 * x}$; уменьшилось на $${otvet}$.`
            : `Серебро на золото меняли $y = ${otvet}$ раз.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько раз выполняли каждую операцию?',
          `${x} и ${y}`,
          [`${y} и ${x}`, `${C / 2} и ${C / 2}`],
          t,
        ),
        vopros('Что записать в ответ?', otvet, ryadom(Number(otvet), x, C), C),
      ],
    };
  },
  proverka(p) {
    const C = 5 * num(p, 't');
    for (let x = 0; x <= C; x += 1) {
      const y = C - x;
      if (3 * y - 2 * x === 0) return String(num(p, 'v') === 0 ? 5 * y - 3 * x : y);
    }
    return '?';
  },
};

export const PROTOTIPY_21: Prototip[] = [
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
  P28,
  P29,
  P30,
];
