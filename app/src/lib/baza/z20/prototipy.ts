/**
 * База, задание «Текстовые задачи»: прототипы тренажёра.
 *
 * Четыре группы, как в открытом банке: смеси и сплавы, движение,
 * средняя скорость, совместная работа. Числа подбираются «от ответа»:
 * сначала скорости, времена и массы, потом по ним — условие, поэтому
 * ответ всегда целый или конечная десятичная дробь.
 *
 * Считается в целых и в дробях (числитель и знаменатель): плавающей
 * точки в ответе нет. proverka пересчитывает ответ другим путём —
 * перебором скорости, времени или массы по условию задачи.
 */

import { konechna, nod, slovo } from '../chisla';
import {
  chTekst,
  chTex,
  chislo,
  etap,
  num,
  otvetStroka,
  podobrat,
  type Rng,
  syuzhet,
  vopros,
} from '../kirpichi';
import type { GruppaBazy, Params, Prototip, Resheno } from '../types';

export const GRUPPY_20: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Смеси и сплавы', znak: '\\%', ton: 'green' },
  { id: 'B', nazvanie: 'Движение', znak: 's = vt', ton: 'blue' },
  { id: 'C', nazvanie: 'Средняя скорость', znak: '\\dfrac{s}{t}', ton: 'orange' },
  { id: 'D', nazvanie: 'Совместная работа', znak: '\\dfrac{1}{t}', ton: 'navy' },
];

/* ── Общее ─────────────────────────────────────────────────────── */

/** Конечна ли m/n и не длиннее ли знаков после запятой, чем znakov. */
function korotkaya(m: number, n: number, znakov = 1): boolean {
  return (m * 10 ** znakov) % n === 0;
}

/** Дробь в TeX: «\dfrac{7}{3}» или целое. */
function drobTex(m: number, n: number): string {
  const d = nod(m, n);
  const a = m / d;
  const b = n / d;
  return b === 1 ? String(a) : `\\dfrac{${a}}{${b}}`;
}

/** Среднее арифметическое как неверный вариант — если оно конечно. */
const srednee = (m: number, n: number): string[] => (konechna(m, n) ? [chislo(m, n)] : []);

/** Ответ-число записью бланка и в TeX. */
const otv = (m: number, n = 1) => ({ z: chislo(m, n), t: chTex(m, n) });

/** Неверные варианты: соседние числа, без повторов верного. */
function ryadom(verno: number, ...drugie: number[]): string[] {
  return [...drugie, verno + 1, verno - 1, verno + 2]
    .filter((x) => x > 0 && x !== verno && Number.isFinite(x))
    .map((x) => chislo(Math.round(x * 100), 100));
}

const CHASOV = ['час', 'часа', 'часов'] as const;
const CHASTI = ['часть', 'части', 'частей'] as const;

/** Коэффициент при n: «n», а не «1n». */
const kn = (k: number): string => (k === 1 ? 'n' : `${k}n`);

/* ══ A. Смеси и сплавы ═══════════════════════════════════════════ */

const VESHCHESTVA = ['вещества', 'соли', 'сахара', 'кислоты'] as const;

/* ── P01. Добавили воду ── */
const P01: Prototip = {
  id: 'P01',
  gruppa: 'A',
  title: 'Раствор разбавили водой',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const { v, w, p } = podobrat(
      () => ({ v: rng.int(2, 12), w: rng.int(2, 14), p: rng.int(6, 40) }),
      ({ v, w, p }) => korotkaya(v * p, v + w),
    );
    return { v, w, p, s: rng.int(0, VESHCHESTVA.length - 1) };
  },
  text(p) {
    const s = syuzhet(VESHCHESTVA, p, 's');
    return `В сосуд, содержащий ${num(p, 'v')} ${slovo(num(p, 'v'), ['литр', 'литра', 'литров'])} ${num(p, 'p')}-процентного водного раствора ${s}, добавили ${num(p, 'w')} ${slovo(num(p, 'w'), ['литр', 'литра', 'литров'])} воды. Сколько процентов составляет концентрация получившегося раствора?`;
  },
  solve(p) {
    const v = num(p, 'v');
    const w = num(p, 'w');
    const pr = num(p, 'p');
    const veshch = otv(v * pr, 100);
    const o = otv(v * pr, v + w);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Вещество не меняется',
          `В растворе $${v} \\cdot ${chTex(pr, 100)} = ${veshch.t}$ л вещества. Вода его не добавляет и не убирает.`,
        ),
        etap('Новый объём', `$${v} + ${w} = ${v + w}$ л.`),
        etap(
          'Концентрация',
          `$\\dfrac{${veshch.t}}{${v + w}} \\cdot 100\\% = ${o.t}\\%$.`,
          otvetStroka(o.z),
        ),
      ],
      hints: [
        vopros(
          'Сколько литров вещества в растворе?',
          veshch.z,
          [chislo(v * pr, 10), chislo(pr, 100)],
          v,
          `$${pr}\\%$ от $${v}$ л — это $${v} \\cdot ${chTex(pr, 100)}$.`,
        ),
        vopros('Каков объём нового раствора?', `${v + w} л`, [`${w} л`, `${v} л`], v + 1),
        vopros(
          'Какая концентрация получилась?',
          o.z,
          ryadom(Number(o.z.replace(',', '.')), (pr * w) / (v + w), pr / 2),
          w,
        ),
      ],
    };
  },
  proverka(p) {
    /* Перебор концентрации с шагом 0,1 %: вещество в новом растворе
       должно совпасть с веществом в старом. */
    const v = num(p, 'v');
    const w = num(p, 'w');
    for (let c = 0; c <= 1000; c += 1)
      if (c * (v + w) === v * num(p, 'p') * 10) return chislo(c, 10);
    return '?';
  },
};

/* ── P02. Смешали поровну ── */
const P02: Prototip = {
  id: 'P02',
  gruppa: 'A',
  title: 'Смешали поровну два раствора',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const { a, b } = podobrat(
      () => ({ a: rng.int(5, 45), b: rng.int(5, 45) }),
      ({ a, b }) => Math.abs(a - b) >= 2,
    );
    return { a, b, s: rng.int(0, VESHCHESTVA.length - 1) };
  },
  text(p) {
    const s = syuzhet(VESHCHESTVA, p, 's');
    return `Смешали некоторое количество ${num(p, 'a')}-процентного раствора ${s} с таким же количеством ${num(p, 'b')}-процентного раствора ${s}. Сколько процентов составляет концентрация получившегося раствора?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const o = otv(a + b, 2);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Берём по 1 литру',
          'Количество одинаковое, значит, можно взять любое — например, по 1 литру каждого раствора.',
          `Вещества: $${chTex(a, 100)} + ${chTex(b, 100)} = ${chTex(a + b, 100)}$ л в $2$ л раствора.`,
        ),
        etap(
          'Концентрация',
          `$\\dfrac{${chTex(a + b, 100)}}{2} \\cdot 100\\% = ${o.t}\\%$ — среднее арифметическое концентраций.`,
          otvetStroka(o.z),
        ),
      ],
      hints: [
        vopros(
          'Сколько вещества в двух литрах смеси?',
          `${chislo(a + b, 100)} л`,
          [`${a + b} л`, `${chislo(a + b, 200)} л`],
          a,
        ),
        vopros(
          'Чему равна концентрация смеси?',
          o.z,
          [chislo(a + b, 1), chislo(Math.abs(a - b), 1)],
          b,
          'Поровну — значит, концентрация равна среднему арифметическому.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Смешиваем по 3 литра: перебор концентрации с шагом 0,5 %. */
    const vesh = 3 * num(p, 'a') + 3 * num(p, 'b');
    for (let c = 0; c <= 200; c += 1) if (c * 6 === vesh * 2) return chislo(c, 2);
    return '?';
  },
};

/* ── P03. Смешали разные объёмы ── */
const P03: Prototip = {
  id: 'P03',
  gruppa: 'A',
  title: 'Смешали разные объёмы',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        v1: rng.int(2, 15),
        a: rng.int(5, 40),
        v2: rng.int(2, 15),
        b: rng.int(5, 40),
        s: rng.int(0, VESHCHESTVA.length - 1),
      }),
      ({ v1, a, v2, b }) =>
        v1 !== v2 && a !== b && korotkaya(v1 * a + v2 * b, v1 + v2) && Math.abs(a - b) >= 4,
    );
  },
  text(p) {
    const s = syuzhet(VESHCHESTVA, p, 's');
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    return `Смешали ${v1} ${slovo(v1, ['литр', 'литра', 'литров'])} ${num(p, 'a')}-процентного раствора ${s} с ${v2} ${slovo(v2, ['литром', 'литрами', 'литрами'])} ${num(p, 'b')}-процентного раствора ${s}. Сколько процентов составляет концентрация получившегося раствора?`;
  },
  solve(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const a = num(p, 'a');
    const b = num(p, 'b');
    const o = otv(v1 * a + v2 * b, v1 + v2);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Вещество в каждом растворе',
          `Первый: $${v1} \\cdot ${chTex(a, 100)} = ${chTex(v1 * a, 100)}$ л. Второй: $${v2} \\cdot ${chTex(b, 100)} = ${chTex(v2 * b, 100)}$ л.`,
        ),
        etap(
          'Смесь',
          `Вещества $${chTex(v1 * a + v2 * b, 100)}$ л в $${v1 + v2}$ л раствора.`,
          `$\\dfrac{${chTex(v1 * a + v2 * b, 100)}}{${v1 + v2}} \\cdot 100\\% = ${o.t}\\%$.`,
          otvetStroka(o.z),
        ),
      ],
      hints: [
        vopros(
          'Сколько всего вещества в смеси?',
          `${chislo(v1 * a + v2 * b, 100)} л`,
          [`${chislo((v1 + v2) * (a + b), 100)} л`, `${chislo(a + b, 100)} л`],
          v1,
        ),
        vopros(
          'Какая концентрация получилась?',
          o.z,
          [chislo(a + b, 2), ...ryadom(Number(o.z.replace(',', '.')))],
          v2,
          'Среднее арифметическое концентраций годится, только если объёмы равны.',
        ),
      ],
    };
  },
  proverka(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const vesh = v1 * num(p, 'a') + v2 * num(p, 'b');
    for (let c = 0; c <= 1000; c += 1) if (c * (v1 + v2) === vesh * 10) return chislo(c, 10);
    return '?';
  },
};

/* ── Сплавы ── */
const METALLY = ['меди', 'никеля', 'олова', 'цинка'] as const;

function splav(rng: Rng) {
  return podobrat(
    () => {
      const p1 = rng.int(1, 9) * 5;
      const p2 = rng.int(1, 9) * 5;
      const p3 = rng.int(Math.min(p1, p2) + 1, Math.max(p1, p2) - 1);
      const m1 = rng.int(1, 12) * 5;
      return { p1, p2, p3, m1, s: rng.int(0, METALLY.length - 1) };
    },
    ({ p1, p2, p3, m1 }) => {
      if (Math.abs(p1 - p2) < 6) return false;
      const m2 = (m1 * (p1 - p3)) / (p3 - p2);
      return Number.isInteger(m2) && m2 > 0 && m2 <= 200 && m2 !== m1;
    },
  );
}

const massa2 = (p: Params) =>
  (num(p, 'm1') * (num(p, 'p1') - num(p, 'p3'))) / (num(p, 'p3') - num(p, 'p2'));

/** Перебор массы второго сплава с шагом 1 кг: металл третьего — сумма металлов. */
function pereborM2(p: Params): number {
  const m1 = num(p, 'm1');
  for (let m2 = 1; m2 <= 1000; m2 += 1) {
    if (m1 * num(p, 'p1') + m2 * num(p, 'p2') === (m1 + m2) * num(p, 'p3')) return m2;
  }
  return -1;
}

function razborSplava(p: Params): { etapy: Resheno['etapy']; m2: number } {
  const p1 = num(p, 'p1');
  const p2 = num(p, 'p2');
  const p3 = num(p, 'p3');
  const m1 = num(p, 'm1');
  const m2 = massa2(p);
  const s = syuzhet(METALLY, p, 's');
  return {
    m2,
    etapy: [
      etap(
        'Уравнение по металлу',
        `Пусть масса второго сплава $x$ кг. ${s[0]?.toUpperCase()}${s.slice(1)} в третьем сплаве — сумма двух:`,
        `$${chTex(p1, 100)} \\cdot ${m1} + ${chTex(p2, 100)}x = ${chTex(p3, 100)}(${m1} + x)$.`,
      ),
      etap(
        'Решаем',
        `Умножу на 100: $${p1 * m1} + ${p2}x = ${p3 * m1} + ${p3}x$.`,
        `$${Math.abs(p2 - p3)}x = ${Math.abs(p1 * m1 - p3 * m1)}$, $x = ${m2}$.`,
      ),
    ],
  };
}

/* ── P04. Масса третьего сплава ── */
const P04: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Два сплава: масса третьего',
  tip: 'chislo',
  zadach: 30,
  generate: (rng) => splav(rng),
  text(p) {
    const s = syuzhet(METALLY, p, 's');
    return `Имеются два сплава. Первый сплав содержит ${num(p, 'p1')}% ${s}, второй — ${num(p, 'p2')}% ${s}. Из этих двух сплавов получили третий сплав, содержащий ${num(p, 'p3')}% ${s}. Масса первого сплава равна ${num(p, 'm1')} кг. Найдите массу третьего сплава. Ответ дайте в килограммах.`;
  },
  solve(p) {
    const m1 = num(p, 'm1');
    const { etapy, m2 } = razborSplava(p);
    const otvet = String(m1 + m2);
    return {
      otvet,
      etapy: [
        ...etapy,
        etap('Масса третьего', `$${m1} + ${m2} = ${otvet}$ кг.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros('Чему равна масса второго сплава?', `${m2} кг`, [`${m1} кг`, `${m1 + m2} кг`], m1),
        vopros(
          'Чему равна масса третьего сплава?',
          otvet,
          ryadom(m1 + m2, m2, Math.abs(m2 - m1)),
          m2,
          'Третий сплав — это первый и второй вместе.',
        ),
      ],
    };
  },
  proverka(p) {
    return String(num(p, 'm1') + pereborM2(p));
  },
};

/* ── P05. Насколько масса одного больше другого ── */
const P05: Prototip = {
  id: 'P05',
  gruppa: 'A',
  title: 'Два сплава: разность масс',
  tip: 'chislo',
  zadach: 30,
  generate: (rng) => splav(rng),
  text(p) {
    const s = syuzhet(METALLY, p, 's');
    const m2 = massa2(p);
    const slovoR = m2 > num(p, 'm1') ? 'меньше' : 'больше';
    return `Имеются два сплава. Первый содержит ${num(p, 'p1')}% ${s}, второй — ${num(p, 'p2')}% ${s}. Из этих двух сплавов получили третий сплав, содержащий ${num(p, 'p3')}% ${s}. Масса первого сплава равна ${num(p, 'm1')} кг. На сколько килограммов масса первого сплава была ${slovoR} массы второго сплава?`;
  },
  solve(p) {
    const m1 = num(p, 'm1');
    const { etapy, m2 } = razborSplava(p);
    const otvet = String(Math.abs(m2 - m1));
    return {
      otvet,
      etapy: [
        ...etapy,
        etap(
          'Разность',
          `$${Math.max(m1, m2)} - ${Math.min(m1, m2)} = ${otvet}$ кг.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Чему равна масса второго сплава?', `${m2} кг`, [`${m1} кг`, `${m1 + m2} кг`], m1),
        vopros('На сколько массы отличаются?', otvet, ryadom(Math.abs(m2 - m1), m1 + m2), m2),
      ],
    };
  },
  proverka(p) {
    return String(Math.abs(pereborM2(p) - num(p, 'm1')));
  },
};

/* ══ B. Движение ═════════════════════════════════════════════════ */

/* ── P06. Навстречу одновременно: время встречи ── */
const P06: Prototip = {
  id: 'P06',
  gruppa: 'B',
  title: 'Навстречу: через сколько встретятся',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ v1: rng.int(8, 18) * 5, v2: rng.int(8, 18) * 5, t2: rng.int(4, 16) }),
      ({ v1, v2, t2 }) => v1 !== v2 && ((v1 + v2) * t2) % 2 === 0,
    );
  },
  text(p) {
    const s = ((num(p, 'v1') + num(p, 'v2')) * num(p, 't2')) / 2;
    return `Из двух городов, расстояние между которыми равно ${chTekst(s)} км, навстречу друг другу одновременно выехали два автомобиля. Через сколько часов автомобили встретятся, если их скорости равны ${num(p, 'v1')} км/ч и ${num(p, 'v2')} км/ч?`;
  },
  solve(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const s = ((v1 + v2) * num(p, 't2')) / 2;
    const o = otv(num(p, 't2'), 2);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Скорость сближения',
          `Едут навстречу — расстояние сокращается на $${v1} + ${v2} = ${v1 + v2}$ км каждый час.`,
        ),
        etap('Время', `$t = \\dfrac{${s}}{${v1 + v2}} = ${o.t}$ ч.`, otvetStroka(o.z)),
      ],
      hints: [
        vopros(
          'С какой скоростью сближаются автомобили?',
          `${v1 + v2} км/ч`,
          [`${Math.abs(v1 - v2)} км/ч`, `${(v1 + v2) / 5} км/ч`],
          v1,
        ),
        vopros('Через сколько часов встреча?', o.z, ryadom(num(p, 't2') / 2, num(p, 't2')), v2),
      ],
    };
  },
  proverka(p) {
    /* Перебор по получасам: сумма пройденного равна расстоянию. */
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const s = ((v1 + v2) * num(p, 't2')) / 2;
    for (let pol = 1; pol < 200; pol += 1)
      if ((v1 * pol) / 2 + (v2 * pol) / 2 === s) return chislo(pol, 2);
    return '?';
  },
};

/* ── P07. Встретились на расстоянии от B ── */
const P07: Prototip = {
  id: 'P07',
  gruppa: 'B',
  title: 'Навстречу: скорость по месту встречи',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ va: rng.int(8, 22) * 5, vb: rng.int(8, 22) * 5, t: rng.int(2, 6) }),
      ({ va, vb }) => va !== vb,
    );
  },
  text(p) {
    const t = num(p, 't');
    const s = (num(p, 'va') + num(p, 'vb')) * t;
    return `Из городов $A$ и $B$, расстояние между которыми равно ${chTekst(s)} км, навстречу друг другу одновременно выехали два автомобиля и встретились через ${t} ${slovo(t, ['час', 'часа', 'часов'])} на расстоянии ${num(p, 'vb') * t} км от города $B$. Найдите скорость автомобиля, выехавшего из города $A$. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const t = num(p, 't');
    const va = num(p, 'va');
    const vb = num(p, 'vb');
    const s = (va + vb) * t;
    const otvet = String(va);
    return {
      otvet,
      etapy: [
        etap(
          'Путь первого',
          `До встречи автомобиль из $A$ проехал всё, кроме участка у $B$: $${s} - ${vb * t} = ${va * t}$ км.`,
        ),
        etap('Скорость', `$v = \\dfrac{${va * t}}{${t}} = ${va}$ км/ч.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Сколько километров проехал автомобиль из $A$?',
          `${va * t} км`,
          [`${vb * t} км`, `${s} км`],
          va,
          'Место встречи отсчитано от $B$, а автомобиль ехал из $A$.',
        ),
        vopros('Чему равна его скорость?', otvet, ryadom(va, vb, (va + vb) / 2), vb),
      ],
    };
  },
  proverka(p) {
    const t = num(p, 't');
    const s = (num(p, 'va') + num(p, 'vb')) * t;
    for (let v = 1; v < 1000; v += 1) if (v * t + num(p, 'vb') * t === s) return String(v);
    return '?';
  },
};

/* ── P08. Пешеход и велосипедист ── */
const P08: Prototip = {
  id: 'P08',
  gruppa: 'B',
  title: 'Пешеход и велосипедист навстречу',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return { v: rng.int(3, 7), dv: rng.int(2, 14), t: rng.int(1, 4) };
  },
  text(p) {
    const v = num(p, 'v');
    const dv = num(p, 'dv');
    const t = num(p, 't');
    const s = (2 * v + dv) * t;
    return `Пешеход и велосипедист одновременно отправились из посёлков, расстояние между которыми ${s} км, навстречу друг другу. Они встретились через ${t} ${slovo(t, ['час', 'часа', 'часов'])}. Скорость велосипедиста на ${dv} км/ч больше скорости пешехода. Найдите скорость пешехода. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const v = num(p, 'v');
    const dv = num(p, 'dv');
    const t = num(p, 't');
    const s = (2 * v + dv) * t;
    const otvet = String(v);
    return {
      otvet,
      etapy: [
        etap(
          'Скорость сближения',
          `За $${t}$ ч вместе прошли $${s}$ км: сближались со скоростью $\\dfrac{${s}}{${t}} = ${2 * v + dv}$ км/ч.`,
        ),
        etap(
          'Уравнение',
          `Пешеход $x$, велосипедист $x + ${dv}$: $2x + ${dv} = ${2 * v + dv}$, $x = ${v}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Чему равна скорость сближения?',
          `${2 * v + dv} км/ч`,
          [`${s} км/ч`, `${v + dv} км/ч`],
          v,
        ),
        vopros('Чему равна скорость пешехода?', otvet, ryadom(v, v + dv, (2 * v + dv) / 2), dv),
      ],
    };
  },
  proverka(p) {
    const t = num(p, 't');
    const dv = num(p, 'dv');
    const s = (2 * num(p, 'v') + dv) * t;
    for (let x = 1; x < 100; x += 1) if ((x + x + dv) * t === s) return String(x);
    return '?';
  },
};

/* ── P09. Подъём и спуск ── */
const P09: Prototip = {
  id: 'P09',
  gruppa: 'B',
  title: 'Подъём и спуск',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ v: rng.int(2, 5), dv: rng.int(1, 3), T: rng.int(4, 9), td: rng.int(1, 4) }),
      ({ T, td }) => td < T - 1,
    );
  },
  text(p) {
    const v = num(p, 'v');
    const dv = num(p, 'dv');
    const T = num(p, 'T');
    const td = num(p, 'td');
    const L = v * (T - td) + (v + dv) * td;
    return `Дорога между пунктами $A$ и $B$ состоит из подъёма и спуска, а её длина равна ${L} км. Путь из $A$ в $B$ занял у туриста ${T} ${slovo(T, CHASOV)}, из которых ${td} ${slovo(td, CHASOV)} ушло на спуск. Найдите скорость туриста на спуске, если она больше скорости на подъёме на ${dv} км/ч. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const v = num(p, 'v');
    const dv = num(p, 'dv');
    const T = num(p, 'T');
    const td = num(p, 'td');
    const L = v * (T - td) + (v + dv) * td;
    const otvet = String(v + dv);
    return {
      otvet,
      etapy: [
        etap(
          'Обозначения',
          `Скорость на подъёме $x$, на спуске $x + ${dv}$. На подъём ушло $${T} - ${td} = ${T - td}$ ч.`,
        ),
        etap(
          'Уравнение',
          `$${T - td}x + ${td}(x + ${dv}) = ${L}$, $${T}x = ${L - td * dv}$, $x = ${v}$.`,
        ),
        etap('Спуск', `$${v} + ${dv} = ${otvet}$ км/ч.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros('Сколько часов длился подъём?', `${T - td} ч`, [`${T} ч`, `${td} ч`], T),
        vopros(
          'Чему равна скорость на подъёме?',
          `${v} км/ч`,
          [`${v + dv} км/ч`, `${v + 2 * dv} км/ч`],
          v,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          ryadom(v + dv, v),
          td,
          'Спрашивают скорость на спуске — она на $' + String(dv) + '$ км/ч больше.',
        ),
      ],
    };
  },
  proverka(p) {
    const dv = num(p, 'dv');
    const T = num(p, 'T');
    const td = num(p, 'td');
    const L = num(p, 'v') * (T - td) + (num(p, 'v') + dv) * td;
    for (let x = 1; x < 50; x += 1) if (x * (T - td) + (x + dv) * td === L) return String(x + dv);
    return '?';
  },
};

/* ── P10. Второй выехал позже: скорость первого ── */
const P10: Prototip = {
  id: 'P10',
  gruppa: 'B',
  title: 'Второй выехал позже: скорость первого',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        v1: rng.int(8, 18) * 5,
        v2: rng.int(8, 18) * 5,
        t2: rng.int(1, 5),
        k: rng.int(1, 3),
      }),
      ({ v1, v2 }) => v1 !== v2,
    );
  },
  text(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const t2 = num(p, 't2');
    const k = num(p, 'k');
    const x = v1 * (t2 + k);
    const s = x + v2 * t2;
    const cherez = ['', 'час', 'два часа', 'три часа'][k];
    return `Расстояние между городами $A$ и $B$ равно ${chTekst(s)} км. Из города $A$ в город $B$ выехал первый автомобиль, а через ${cherez} после этого навстречу ему из города $B$ выехал со скоростью ${v2} км/ч второй автомобиль. Найдите скорость первого автомобиля, если автомобили встретились на расстоянии ${x} км от города $A$. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const t2 = num(p, 't2');
    const k = num(p, 'k');
    const x = v1 * (t2 + k);
    const s = x + v2 * t2;
    const otvet = String(v1);
    return {
      otvet,
      etapy: [
        etap(
          'Второй автомобиль',
          `Он проехал $${s} - ${x} = ${v2 * t2}$ км за $\\dfrac{${v2 * t2}}{${v2}} = ${t2}$ ч.`,
        ),
        etap(
          'Первый автомобиль',
          `Он ехал на $${k}$ ч дольше: $${t2} + ${k} = ${t2 + k}$ ч и проехал $${x}$ км.`,
          `$v = \\dfrac{${x}}{${t2 + k}} = ${v1}$ км/ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько часов ехал второй автомобиль до встречи?',
          `${t2} ч`,
          [`${t2 + k} ч`, `${t2 + 2 * k} ч`],
          v1,
        ),
        vopros(
          'Сколько часов ехал первый?',
          `${t2 + k} ч`,
          [`${t2} ч`, `${t2 + 2 * k} ч`],
          v2,
          'Первый выехал раньше — он в пути дольше.',
        ),
        vopros('Чему равна скорость первого?', otvet, ryadom(v1, x / t2), k),
      ],
    };
  },
  proverka(p) {
    const v2 = num(p, 'v2');
    const t2 = num(p, 't2');
    const k = num(p, 'k');
    const x = num(p, 'v1') * (t2 + k);
    const s = x + v2 * t2;
    /* Перебор скорости: в момент встречи первый в x км от A, второй — там же. */
    for (let v = 1; v < 300; v += 1) {
      const t = x / v;
      if (Math.abs(v2 * (t - k) - (s - x)) < 1e-9) return String(v);
    }
    return '?';
  },
};

/* ── P11. Где встретятся ── */
const P11: Prototip = {
  id: 'P11',
  gruppa: 'B',
  title: 'Второй выехал позже: место встречи',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        v1: rng.int(8, 18) * 5,
        v2: rng.int(8, 18) * 5,
        t2: rng.int(1, 4),
        k: rng.int(1, 3),
      }),
      ({ v1, v2 }) => v1 !== v2,
    );
  },
  text(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const t2 = num(p, 't2');
    const k = num(p, 'k');
    const s = v1 * k + (v1 + v2) * t2;
    const cherez = ['', 'час', 'два часа', 'три часа'][k];
    return `Расстояние между городами $A$ и $B$ равно ${chTekst(s)} км. Из города $A$ в город $B$ со скоростью ${v1} км/ч выехал первый автомобиль, а через ${cherez} после этого навстречу ему из города $B$ выехал со скоростью ${v2} км/ч второй автомобиль. На каком расстоянии от города $A$ автомобили встретятся? Ответ дайте в километрах.`;
  },
  solve(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const t2 = num(p, 't2');
    const k = num(p, 'k');
    const s = v1 * k + (v1 + v2) * t2;
    const otvet = String(v1 * (t2 + k));
    return {
      otvet,
      etapy: [
        etap(
          'Фора первого',
          `За $${k}$ ч первый проехал $${v1 * k}$ км, между машинами осталось $${s} - ${v1 * k} = ${s - v1 * k}$ км.`,
        ),
        etap(
          'Встреча',
          `Дальше сближаются со скоростью $${v1 + v2}$ км/ч: $\\dfrac{${s - v1 * k}}{${v1 + v2}} = ${t2}$ ч.`,
        ),
        etap(
          'Расстояние от $A$',
          `Первый был в пути $${t2 + k}$ ч: $${v1} \\cdot ${t2 + k} = ${otvet}$ км.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какое расстояние между машинами, когда выехал второй?',
          `${s - v1 * k} км`,
          [`${s} км`, `${s - v2 * k} км`],
          v1,
        ),
        vopros(
          'Чему равно расстояние от $A$ до места встречи?',
          otvet,
          ryadom(v1 * (t2 + k), v1 * t2, v2 * t2),
          v2,
          'Первый ехал и до выезда второго, и после.',
        ),
      ],
    };
  },
  proverka(p) {
    const v1 = num(p, 'v1');
    const v2 = num(p, 'v2');
    const k = num(p, 'k');
    const s = v1 * k + (v1 + v2) * num(p, 't2');
    /* Перебор по минутам. */
    for (let m = 0; m < 6000; m += 1) {
      const a = (v1 * m) / 60;
      const b = m > 60 * k ? (v2 * (m - 60 * k)) / 60 : 0;
      if (Math.abs(a + b - s) < 1e-9) return String(a);
    }
    return '?';
  },
};

/* ── P12. Теплоход туда и обратно ── */
const P12: Prototip = {
  id: 'P12',
  gruppa: 'B',
  title: 'Теплоход по течению и обратно',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ v: rng.int(12, 30), u: rng.int(1, 5), m: rng.int(1, 4), st: rng.int(2, 10) }),
      ({ v, u, m }) => {
        const l = ((v + u) * (v - u)) / nod(v + u, v - u);
        const d = l * m;
        return d <= 600 && d / (v + u) + d / (v - u) <= 60;
      },
    );
  },
  text(p) {
    const { T } = teplohod(p);
    return `Теплоход, скорость которого в неподвижной воде равна ${num(p, 'v')} км/ч, проходит по течению реки и после стоянки возвращается в исходный пункт. Скорость течения равна ${num(p, 'u')} км/ч, стоянка длится ${num(p, 'st')} ${slovo(num(p, 'st'), CHASOV)}, а в исходный пункт теплоход возвращается через ${T} ${slovo(T, CHASOV)} после отплытия из него. Сколько километров прошёл теплоход за весь рейс?`;
  },
  solve(p) {
    const v = num(p, 'v');
    const u = num(p, 'u');
    const st = num(p, 'st');
    const { d, T } = teplohod(p);
    const otvet = String(2 * d);
    return {
      otvet,
      etapy: [
        etap('Время в пути', `Без стоянки: $${T} - ${st} = ${T - st}$ ч.`),
        etap(
          'Уравнение',
          `По течению $${v + u}$ км/ч, против — $${v - u}$ км/ч. Расстояние в одну сторону $x$:`,
          `$\\dfrac{x}{${v + u}} + \\dfrac{x}{${v - u}} = ${T - st}$, откуда $x = ${d}$ км.`,
        ),
        etap('Весь рейс', `Туда и обратно: $2 \\cdot ${d} = ${otvet}$ км.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Сколько часов теплоход был в движении?',
          `${T - st} ч`,
          [`${T} ч`, `${T + st} ч`],
          v,
        ),
        vopros(
          'Чему равно расстояние в одну сторону?',
          `${d} км`,
          [`${2 * d} км`, `${d + v} км`],
          u,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          ryadom(2 * d, d),
          st,
          'Спрашивают путь за весь рейс — туда и обратно.',
        ),
      ],
    };
  },
  proverka(p) {
    const v = num(p, 'v');
    const u = num(p, 'u');
    const { T } = teplohod(p);
    for (let x = 1; x < 2000; x += 1) {
      if (x * (v - u) + x * (v + u) === (T - num(p, 'st')) * (v + u) * (v - u))
        return String(2 * x);
    }
    return '?';
  },
};

function teplohod(p: Params): { d: number; T: number } {
  const v = num(p, 'v');
  const u = num(p, 'u');
  const d = (((v + u) * (v - u)) / nod(v + u, v - u)) * num(p, 'm');
  return { d, T: d / (v + u) + d / (v - u) + num(p, 'st') };
}

/* ── P13. Лодка: обратно на столько-то часов меньше ── */
const P13: Prototip = {
  id: 'P13',
  gruppa: 'B',
  title: 'Лодка против течения и обратно',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ v: rng.int(6, 22), u: rng.int(1, 4), m: rng.int(1, 3) }),
      ({ v, u, m }) => {
        const d = (((v + u) * (v - u)) / nod(v + u, v - u)) * m;
        return v > 2 * u && d <= 400 && d / (v - u) - d / (v + u) <= 12;
      },
    );
  },
  text(p) {
    const { d, dt } = lodka(p);
    return `Моторная лодка прошла против течения реки ${d} км и вернулась в пункт отправления, затратив на обратный путь на ${dt} ${slovo(dt, CHASOV)} меньше. Найдите скорость лодки в неподвижной воде, если скорость течения равна ${num(p, 'u')} км/ч. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const v = num(p, 'v');
    const u = num(p, 'u');
    const { d, dt } = lodka(p);
    const otvet = String(v);
    const t1 = d / (v - u);
    const t2 = d / (v + u);
    return {
      otvet,
      etapy: [
        etap(
          'Уравнение',
          `Скорость лодки $x$. Против течения $x - ${u}$, по течению $x + ${u}$:`,
          `$\\dfrac{${d}}{x - ${u}} - \\dfrac{${d}}{x + ${u}} = ${dt}$.`,
        ),
        etap(
          'Решаем',
          `$${d} \\cdot ${2 * u} = ${dt}(x^2 - ${u * u})$, $x^2 = ${v * v}$, $x = ${v}$ (скорость положительна).`,
        ),
        etap(
          'Проверка',
          `Против течения $\\dfrac{${d}}{${v - u}} = ${t1}$ ч, обратно $\\dfrac{${d}}{${v + u}} = ${t2}$ ч, разница $${dt}$ ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какое время против течения?',
          `$\\dfrac{${d}}{x - ${u}}$`,
          [`$\\dfrac{${d}}{x + ${u}}$`, `$\\dfrac{x - ${u}}{${d}}$`],
          v,
        ),
        vopros('Чему равна скорость лодки?', otvet, ryadom(v, v + u, v - u), d),
      ],
    };
  },
  proverka(p) {
    const u = num(p, 'u');
    const { d, dt } = lodka(p);
    for (let x = u + 1; x < 100; x += 1) {
      if (d * (x + u) - d * (x - u) === dt * (x - u) * (x + u)) return String(x);
    }
    return '?';
  },
};

function lodka(p: Params): { d: number; dt: number } {
  const v = num(p, 'v');
  const u = num(p, 'u');
  const d = (((v + u) * (v - u)) / nod(v + u, v - u)) * num(p, 'm');
  return { d, dt: d / (v - u) - d / (v + u) };
}

/* ══ C. Средняя скорость ═════════════════════════════════════════ */

/* ── P14. По часам ── */
const P14: Prototip = {
  id: 'P14',
  gruppa: 'C',
  title: 'Средняя скорость: участки по времени',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({
        t1: rng.int(1, 3),
        v1: rng.int(8, 18) * 5,
        t2: rng.int(1, 4),
        v2: rng.int(8, 18) * 5,
        t3: rng.int(1, 3),
        v3: rng.int(8, 18) * 5,
      }),
      ({ t1, v1, t2, v2, t3, v3 }) =>
        new Set([v1, v2, v3]).size === 3 && korotkaya(t1 * v1 + t2 * v2 + t3 * v3, t1 + t2 + t3, 1),
    );
  },
  text(p) {
    const ch = (t: number) => (t === 1 ? 'один час' : `${t} ${slovo(t, CHASOV)}`);
    const t1 = num(p, 't1');
    return `${t1 === 1 ? 'Первый час' : `Первые ${t1} ${slovo(t1, CHASOV)}`} автомобиль ехал со скоростью ${num(p, 'v1')} км/ч, следующие ${ch(num(p, 't2'))} — со скоростью ${num(p, 'v2')} км/ч, а затем ${ch(num(p, 't3'))} — со скоростью ${num(p, 'v3')} км/ч. Найдите среднюю скорость автомобиля на протяжении всего пути. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const t = [num(p, 't1'), num(p, 't2'), num(p, 't3')];
    const v = [num(p, 'v1'), num(p, 'v2'), num(p, 'v3')];
    const S = t.reduce((a, ti, i) => a + ti * (v[i] ?? 0), 0);
    const T = t[0]! + t[1]! + t[2]!;
    const o = otv(S, T);
    return {
      otvet: o.z,
      etapy: [
        etap('Весь путь', `$${t.map((ti, i) => `${v[i]} \\cdot ${ti}`).join(' + ')} = ${S}$ км.`),
        etap('Всё время', `$${t.join(' + ')} = ${T}$ ч.`),
        etap('Средняя скорость', `$v_{ср} = \\dfrac{${S}}{${T}} = ${o.t}$ км/ч.`, otvetStroka(o.z)),
      ],
      hints: [
        vopros(
          'Какой путь проехал автомобиль?',
          `${S} км`,
          [`${v[0]! + v[1]! + v[2]!} км`, `${S + T} км`],
          S,
        ),
        vopros(
          'Чему равна средняя скорость?',
          o.z,
          [...srednee(v[0]! + v[1]! + v[2]!, 3), ...ryadom(S / T)],
          T,
          'Средняя скорость — весь путь делить на всё время, а не среднее скоростей.',
        ),
      ],
    };
  },
  proverka(p) {
    /* По минутам: путь за каждую минуту. */
    const t = [num(p, 't1'), num(p, 't2'), num(p, 't3')];
    const v = [num(p, 'v1'), num(p, 'v2'), num(p, 'v3')];
    let put = 0;
    let min = 0;
    t.forEach((ti, i) => {
      for (let m = 0; m < ti * 60; m += 1) {
        put += v[i] ?? 0;
        min += 1;
      }
    });
    return chislo(put, min);
  },
};

/* ── P15. По километрам ── */
const P15: Prototip = {
  id: 'P15',
  gruppa: 'C',
  title: 'Средняя скорость: участки по длине',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const v = [rng.int(6, 18) * 5, rng.int(6, 18) * 5, rng.int(6, 18) * 5];
        const t = [rng.int(1, 3), rng.int(1, 3), rng.int(1, 3)];
        const dva = rng.int(0, 1) > 0;
        return {
          v1: v[0]!,
          v2: v[1]!,
          v3: v[2]!,
          t1: t[0]!,
          t2: t[1]!,
          t3: dva ? t[2]! * 2 : t[2]!,
          d: dva ? 2 : 1,
        };
      },
      ({ v1, v2, v3, t1, t2, t3, d }) => {
        const S = v1 * t1 + v2 * t2 + (v3 * t3) / d;
        const T = t1 + t2 + t3 / d;
        return (
          new Set([v1, v2, v3]).size === 3 && Number.isInteger(S) && korotkaya(S * d, T * d, 1)
        );
      },
    );
  },
  text(p) {
    const s = uchastki(p);
    return `Первые ${s[0]} км автомобиль ехал со скоростью ${num(p, 'v1')} км/ч, следующие ${s[1]} км — со скоростью ${num(p, 'v2')} км/ч, а затем ${s[2]} км — со скоростью ${num(p, 'v3')} км/ч. Найдите среднюю скорость автомобиля на протяжении всего пути. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const s = uchastki(p);
    const v = [num(p, 'v1'), num(p, 'v2'), num(p, 'v3')];
    const d = num(p, 'd');
    const S = s[0]! + s[1]! + s[2]!;
    const tTex = [num(p, 't1'), num(p, 't2')].map(String).concat(chTex(num(p, 't3'), d));
    const Tx2 = num(p, 't1') * d + num(p, 't2') * d + num(p, 't3');
    const o = otv(S * d, Tx2);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Время на участках',
          s.map((si, i) => `$\\dfrac{${si}}{${v[i]}} = ${tTex[i]}$ ч`).join(', ') + '.',
        ),
        etap(
          'Путь и время',
          `Путь $${s.join(' + ')} = ${S}$ км, время $${tTex.join(' + ')} = ${chTex(Tx2, d)}$ ч.`,
        ),
        etap(
          'Средняя скорость',
          `$v_{ср} = \\dfrac{${S}}{${chTex(Tx2, d)}} = ${o.t}$ км/ч.`,
          otvetStroka(o.z),
        ),
      ],
      hints: [
        vopros(
          'Сколько часов длилась поездка?',
          `${chislo(Tx2, d)} ч`,
          [`${chislo(Tx2 + d, d)} ч`, '3 ч'],
          S,
        ),
        vopros(
          'Чему равна средняя скорость?',
          o.z,
          [...srednee(v[0]! + v[1]! + v[2]!, 3), ...ryadom((S * d) / Tx2)],
          Tx2,
          'Среднее арифметическое скоростей здесь не годится: участки разной длительности.',
        ),
      ],
    };
  },
  proverka(p) {
    const s = uchastki(p);
    const v = [num(p, 'v1'), num(p, 'v2'), num(p, 'v3')];
    /* Время в минутах по каждому участку. */
    const min = s.reduce((a, si, i) => a + (si * 60) / (v[i] ?? 1), 0);
    const S = s[0]! + s[1]! + s[2]!;
    return chislo(S * 60, min);
  },
};

function uchastki(p: Params): number[] {
  const d = num(p, 'd');
  return [
    num(p, 'v1') * num(p, 't1'),
    num(p, 'v2') * num(p, 't2'),
    (num(p, 'v3') * num(p, 't3')) / d,
  ];
}

/* ── P16. Трети пути ── */
const TRETI: [number, number, number][] = [];
for (let a = 10; a <= 120; a += 5) {
  for (let b = 10; b <= 120; b += 5) {
    for (let c = 10; c <= 120; c += 5) {
      const ch = 3 * a * b * c;
      const zn = a * b + b * c + a * c;
      if (a !== b && b !== c && a !== c && ch % zn === 0) TRETI.push([a, b, c]);
    }
  }
}

const P16: Prototip = {
  id: 'P16',
  gruppa: 'C',
  title: 'Средняя скорость: трети пути',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const [a, b, c] = rng.pick(TRETI);
    return { a, b, c };
  },
  text(p) {
    return `Первую треть пути автомобиль ехал со скоростью ${num(p, 'a')} км/ч, вторую треть — со скоростью ${num(p, 'b')} км/ч, а последнюю — со скоростью ${num(p, 'c')} км/ч. Найдите среднюю скорость автомобиля на протяжении всего пути. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const c = num(p, 'c');
    const NOK = lcm3(a, b, c);
    const T = NOK / a + NOK / b + NOK / c;
    const otvet = String((3 * NOK) / T);
    return {
      otvet,
      etapy: [
        etap(
          'Удобная длина',
          `Путь можно взять любой. Пусть каждая треть — $${NOK}$ км (делится на все скорости).`,
        ),
        etap(
          'Время',
          `$\\dfrac{${NOK}}{${a}} + \\dfrac{${NOK}}{${b}} + \\dfrac{${NOK}}{${c}} = ${NOK / a} + ${NOK / b} + ${NOK / c} = ${T}$ ч.`,
        ),
        etap(
          'Средняя скорость',
          `$v_{ср} = \\dfrac{3 \\cdot ${NOK}}{${T}} = ${otvet}$ км/ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какой путь удобно взять за треть?',
          `${NOK} км`,
          [`${a + b + c} км`, `${NOK * 2} км`],
          a,
          'Путь, который делится на каждую скорость, — время получится целым.',
        ),
        vopros(
          'Чему равна средняя скорость?',
          otvet,
          [...srednee(a + b + c, 3), ...ryadom((3 * NOK) / T)],
          b,
          'Не среднее арифметическое: на медленный участок уходит больше времени.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Длина трети 1 км, время — дробью. */
    const a = num(p, 'a');
    const b = num(p, 'b');
    const c = num(p, 'c');
    return chislo(3 * a * b * c, a * b + b * c + a * c);
  },
};

function lcm3(a: number, b: number, c: number): number {
  const l = (a * b) / nod(a, b);
  return (l * c) / nod(l, c);
}

/* ── P17. Туда на одном, обратно на другом ── */
const PARY_SR: [number, number][] = [];
for (let a = 10; a <= 120; a += 1) {
  for (let b = a + 10; b <= 400; b += 1) if ((2 * a * b) % (a + b) === 0) PARY_SR.push([a, b]);
}

const TRANSPORT = [
  {
    t: (a: number, b: number) =>
      `Путешественник переплыл море на яхте со средней скоростью ${a} км/ч. Обратно он летел на спортивном самолёте со скоростью ${b} км/ч.`,
  },
  {
    t: (a: number, b: number) =>
      `Турист проплыл по озеру до острова на байдарке со скоростью ${a} км/ч, а обратно его довезли на катере со скоростью ${b} км/ч.`,
  },
  {
    t: (a: number, b: number) =>
      `Велосипедист доехал до соседнего города со скоростью ${a} км/ч, а обратно вернулся на автобусе, который шёл со скоростью ${b} км/ч.`,
  },
] as const;

const P17: Prototip = {
  id: 'P17',
  gruppa: 'C',
  title: 'Туда и обратно с разной скоростью',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const [a, b] = rng.pick(PARY_SR);
    return { a, b, s: rng.int(0, TRANSPORT.length - 1) };
  },
  text(p) {
    return `${syuzhet(TRANSPORT, p, 's').t(num(p, 'a'), num(p, 'b'))} Найдите среднюю скорость на протяжении всего пути. Ответ дайте в км/ч.`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const otvet = String((2 * a * b) / (a + b));
    const L = (a * b) / nod(a, b);
    return {
      otvet,
      etapy: [
        etap(
          'Удобная длина',
          `Пусть в одну сторону $${L}$ км. Туда $\\dfrac{${L}}{${a}} = ${L / a}$ ч, обратно $\\dfrac{${L}}{${b}} = ${L / b}$ ч.`,
        ),
        etap(
          'Средняя скорость',
          `$v_{ср} = \\dfrac{2 \\cdot ${L}}{${L / a + L / b}} = ${otvet}$ км/ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько часов заняла дорога туда и обратно?',
          `${L / a + L / b} ч`,
          [`${L / a} ч`, `${L / b} ч`],
          a,
        ),
        vopros(
          'Чему равна средняя скорость?',
          otvet,
          [chislo(a + b, 2), ...ryadom((2 * a * b) / (a + b))],
          b,
          'Медленно ехали дольше, поэтому средняя ближе к меньшей скорости.',
        ),
      ],
    };
  },
  proverka(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    for (let v = 1; v < 1000; v += 1) if (v * (a + b) === 2 * a * b) return String(v);
    return '?';
  },
};

/* ══ D. Совместная работа ════════════════════════════════════════ */

const PARY_RAB: [number, number][] = [];
for (let a = 3; a <= 90; a += 1) {
  for (let b = a + 1; b <= 120; b += 1) if ((a * b) % (a + b) === 0) PARY_RAB.push([a, b]);
}

const RABOTA2 = [
  {
    t: (a: number, b: number) =>
      `Один мастер может выполнить заказ за ${a} ${slovo(a, CHASOV)}, а другой — за ${b} ${slovo(b, CHASOV)}. За сколько часов выполнят заказ оба мастера, работая вместе?`,
    ed: 'ч',
  },
  {
    t: (a: number, b: number) =>
      `Первая труба наполняет бассейн за ${a} ${slovo(a, ['минуту', 'минуты', 'минут'])}, а вторая — за ${b} ${slovo(b, ['минуту', 'минуты', 'минут'])}. За сколько минут наполнят бассейн обе трубы, работая одновременно?`,
    ed: 'мин',
  },
  {
    t: (a: number, b: number) =>
      `Первый принтер печатает тираж за ${a} ${slovo(a, CHASOV)}, а второй — за ${b} ${slovo(b, CHASOV)}. За сколько часов напечатают тираж оба принтера, работая вместе?`,
    ed: 'ч',
  },
] as const;

/* ── P18. Вдвоём ── */
const P18: Prototip = {
  id: 'P18',
  gruppa: 'D',
  title: 'Работают вдвоём',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const [a, b] = rng.pick(PARY_RAB);
    return rng.int(0, 1) > 0
      ? { a, b, s: rng.int(0, RABOTA2.length - 1) }
      : { a: b, b: a, s: rng.int(0, RABOTA2.length - 1) };
  },
  text(p) {
    return syuzhet(RABOTA2, p, 's').t(num(p, 'a'), num(p, 'b'));
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const ed = syuzhet(RABOTA2, p, 's').ed;
    const L = (a * b) / nod(a, b);
    const otvet = String((a * b) / (a + b));
    return {
      otvet,
      etapy: [
        etap(
          'Производительность',
          `Пусть работа — $${L}$ ${slovo(L, CHASTI)}. За ${ed === 'ч' ? 'час' : 'минуту'} первый делает $\\dfrac{${L}}{${a}} = ${L / a}$, второй — $${L / b}$.`,
        ),
        etap(
          'Вместе',
          `Вместе $${L / a} + ${L / b} = ${L / a + L / b}$ ${slovo(L / a + L / b, CHASTI)}, время $\\dfrac{${L}}{${L / a + L / b}} = ${otvet}$ ${ed}.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какую часть работы делают вдвоём за единицу времени?',
          `$${drobTex(a + b, a * b)}$`,
          [`$${drobTex(1, a + b)}$`, `$${drobTex(2, a + b)}$`],
          a,
          `$\\dfrac{1}{${a}} + \\dfrac{1}{${b}}$.`,
        ),
        vopros(
          'За сколько выполнят вместе?',
          otvet,
          ryadom((a * b) / (a + b), a + b, (a + b) / 2),
          b,
        ),
      ],
    };
  },
  proverka(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    for (let t = 1; t < 500; t += 1) if (t * b + t * a === a * b) return String(t);
    return '?';
  },
};

/* ── P19. Три насоса ── */
const TROYKI: [number, number, number][] = [];
for (let a = 4; a <= 60; a += 1) {
  for (let b = a + 1; b <= 80; b += 1) {
    for (let c = b + 1; c <= 120; c += 1) {
      const zn = a * b + b * c + a * c;
      if ((a * b * c) % zn === 0) TROYKI.push([a, b, c]);
    }
  }
}

const P19: Prototip = {
  id: 'P19',
  gruppa: 'D',
  title: 'Работают втроём',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const t = [...rng.pick(TROYKI)];
    const [a, b, c] = rng.sample(t, 3);
    return { a: a!, b: b!, c: c! };
  },
  text(p) {
    const m = ['минуту', 'минуты', 'минут'] as const;
    return `Первый насос наполняет бак за ${num(p, 'a')} ${slovo(num(p, 'a'), m)}, второй — за ${num(p, 'b')} ${slovo(num(p, 'b'), m)}, а третий — за ${num(p, 'c')} ${slovo(num(p, 'c'), m)}. За сколько минут наполнят бак три насоса, работая одновременно?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const c = num(p, 'c');
    const L = lcm3(a, b, c);
    const sum = L / a + L / b + L / c;
    const otvet = String(L / sum);
    return {
      otvet,
      etapy: [
        etap(
          'Бак — в частях',
          `Пусть бак — $${L}$ ${slovo(L, CHASTI)}. За минуту насосы наливают $${L / a}$, $${L / b}$ и $${L / c}$.`,
        ),
        etap(
          'Вместе',
          `$${L / a} + ${L / b} + ${L / c} = ${sum}$ ${slovo(sum, CHASTI)} в минуту, время $\\dfrac{${L}}{${sum}} = ${otvet}$ мин.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Сколько частей наливают втроём за минуту, если бак — ${L} ${slovo(L, CHASTI)}?`,
          String(sum),
          [String(sum + 1), String(L / a)],
          a,
        ),
        vopros('За сколько минут наполнят бак?', otvet, ryadom(L / sum, (a + b + c) / 3), c),
      ],
    };
  },
  proverka(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const c = num(p, 'c');
    for (let t = 1; t < 500; t += 1)
      if (t * (b * c + a * c + a * b) === a * b * c) return String(t);
    return '?';
  },
};

/* ── P20. Вместе и один ── */
const IMENA = [
  ['Катя', 'Настя', 'Кати', 'Насти', 'Катя', 'пропалывают грядку', 'пропалывает грядку'],
  ['Лёша', 'Дима', 'Лёши', 'Димы', 'Лёша', 'красят забор', 'красит забор'],
  ['Оля', 'Маша', 'Оли', 'Маши', 'Оля', 'моют окна', 'моет окна'],
] as const;

const P20: Prototip = {
  id: 'P20',
  gruppa: 'D',
  title: 'Вместе и одна: время второй',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const [a, b] = rng.pick(PARY_RAB);
    /* Вместе t = ab/(a+b), один — b; найти a. */
    return { a, b, s: rng.int(0, IMENA.length - 1) };
  },
  text(p) {
    const [x, y, , , , vmeste, odin] = syuzhet(IMENA, p, 's');
    const a = num(p, 'a');
    const b = num(p, 'b');
    const t = (a * b) / (a + b);
    const m = ['минуту', 'минуты', 'минут'] as const;
    return `${x} и ${y}, работая вместе, ${vmeste} за ${t} ${slovo(t, m)}, а ${y === 'Дима' ? 'один' : 'одна'} ${y} — за ${b} ${slovo(b, m)}. За сколько минут ${odin} ${x === 'Лёша' ? 'один' : 'одна'} ${x}?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const t = (a * b) / (a + b);
    const L = (t * b) / nod(t, b);
    const [x, y] = syuzhet(IMENA, p, 's');
    const otvet = String(a);
    return {
      otvet,
      etapy: [
        etap(
          'Работа — в частях',
          `Пусть работа — $${L}$ ${slovo(L, CHASTI)}. За минуту вместе делают $\\dfrac{${L}}{${t}} = ${L / t}$, ${y} — $\\dfrac{${L}}{${b}} = ${L / b}$.`,
        ),
        etap(
          x,
          `$${L / t} - ${L / b} = ${L / t - L / b}$ ${slovo(L / t - L / b, CHASTI)} в минуту, время $\\dfrac{${L}}{${L / t - L / b}} = ${otvet}$ мин.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Какую часть работы делает ${x} за минуту?`,
          `$${drobTex(1, a)}$`,
          [`$${drobTex(1, b - t)}$`, `$${drobTex(1, t + b)}$`],
          a,
          `$\\dfrac{1}{${t}} - \\dfrac{1}{${b}}$.`,
        ),
        vopros(`За сколько минут справится ${x}?`, otvet, ryadom(a, b - t, b + t), b),
      ],
    };
  },
  proverka(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const t = (a * b) / (a + b);
    for (let x = 1; x < 1000; x += 1) if (t * b + t * x === x * b) return String(x);
    return '?';
  },
};

/* ── P21. Тест: Петя и Ваня ── */
const P21: Prototip = {
  id: 'P21',
  gruppa: 'D',
  title: 'Кто дольше отвечал на тест',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ a: rng.int(8, 24), b: rng.int(9, 30), m: rng.int(2, 9) * 10 }),
      ({ a, b, m }) =>
        b > a && (m * a * b) % (60 * (b - a)) === 0 && (m * a * b) / (60 * (b - a)) <= 150,
    );
  },
  text(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const m = num(p, 'm');
    return `Петя и Ваня выполняют одинаковый тест. Петя отвечает за час на ${a} ${slovo(a, ['вопрос', 'вопроса', 'вопросов'])} теста, а Ваня — на ${b}. Они одновременно начали отвечать на вопросы теста, и Петя закончил свой тест позже Вани на ${m} минут. Сколько вопросов содержит тест?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const m = num(p, 'm');
    const n = (m * a * b) / (60 * (b - a));
    const otvet = String(n);
    return {
      otvet,
      etapy: [
        etap(
          'Уравнение',
          `Вопросов $n$. Петя тратит $\\dfrac{n}{${a}}$ ч, Ваня — $\\dfrac{n}{${b}}$ ч, разница $${drobTex(m, 60)}$ ч:`,
          `$\\dfrac{n}{${a}} - \\dfrac{n}{${b}} = ${drobTex(m, 60)}$.`,
        ),
        etap(
          'Решаем',
          `Умножу на $${(a * b) / nod(a, b)}$: $${kn(b / nod(a, b))} - ${kn(a / nod(a, b))} = ${drobTex(m * a * b, 60 * nod(a, b))}$, $n = ${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько часов составляют ' + String(m) + ' минут?',
          `$${drobTex(m, 60)}$`,
          [`$${chTex(m, 100)}$`, `$${m}$`],
          a,
          'В часе 60 минут, а не 100.',
        ),
        vopros('Сколько вопросов в тесте?', otvet, ryadom(n, a + b, b - a), b),
      ],
    };
  },
  proverka(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const m = num(p, 'm');
    /* Время в минутах: 60n/a − 60n/b = m. */
    for (let n = 1; n < 1000; n += 1) if (60 * n * b - 60 * n * a === m * a * b) return String(n);
    return '?';
  },
};

/* ── P22. Маляр и помощники ── */
const POMOSHCH: [number, number][] = [
  [6, 5],
  [3, 2],
  [5, 4],
  [2, 1],
  [7, 4],
];

const P22: Prototip = {
  id: 'P22',
  gruppa: 'D',
  title: 'Помощники работают быстрее',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => {
        const i = rng.int(0, POMOSHCH.length - 1);
        let j = rng.int(0, POMOSHCH.length - 1);
        if (j === i) j = (j + 1) % POMOSHCH.length;
        return { i, j, T: rng.int(6, 30) };
      },
      ({ i, j, T }) => {
        const [p1, q1] = POMOSHCH[i]!;
        const [p2, q2] = POMOSHCH[j]!;
        const zn = q1 * q2 + p1 * q2 + p2 * q1;
        return korotkaya(T * q1 * q2, zn, 2);
      },
    );
  },
  text(p) {
    const [p1, q1] = POMOSHCH[num(p, 'i')]!;
    const [p2, q2] = POMOSHCH[num(p, 'j')]!;
    const T = num(p, 'T');
    return `Поручение на окрашивание деталей маляр Сергей мог выполнить за ${T} ${slovo(T, CHASOV)}. Однако к нему на помощь были направлены ещё два маляра. Скорость работы первого в ${chTekst(p1, q1)} раза, а второго в ${chTekst(p2, q2)} раза больше, чем у Сергея. За какое время они втроём выполнят окрашивание деталей, порученных Сергею? Ответ выразите в часах.`;
  },
  solve(p) {
    const [p1, q1] = POMOSHCH[num(p, 'i')]!;
    const [p2, q2] = POMOSHCH[num(p, 'j')]!;
    const T = num(p, 'T');
    const zn = q1 * q2 + p1 * q2 + p2 * q1;
    const sum = chTex(zn, q1 * q2);
    const o = otv(T * q1 * q2, zn);
    return {
      otvet: o.z,
      etapy: [
        etap(
          'Скорости в «Сергеях»',
          `Скорость Сергея — $1$ (за час $\\dfrac{1}{${T}}$ работы). Вместе: $1 + ${chTex(p1, q1)} + ${chTex(p2, q2)} = ${sum}$ скорости Сергея.`,
        ),
        etap('Время', `$\\dfrac{${T}}{${sum}} = ${o.t}$ ч.`, otvetStroka(o.z)),
      ],
      hints: [
        vopros(
          'Во сколько раз втроём быстрее, чем один Сергей?',
          chislo(zn, q1 * q2),
          [chislo(p1 * q2 + p2 * q1, q1 * q2), '3'],
          T,
        ),
        vopros('За сколько часов справятся втроём?', o.z, ryadom((T * q1 * q2) / zn, T / 3), T + 1),
      ],
    };
  },
  proverka(p) {
    const [p1, q1] = POMOSHCH[num(p, 'i')]!;
    const [p2, q2] = POMOSHCH[num(p, 'j')]!;
    const T = num(p, 'T');
    /* Перебор времени по сотым часа. */
    for (let t = 1; t < 100000; t += 1) {
      if (t * (q1 * q2 + p1 * q2 + p2 * q1) === 100 * T * q1 * q2) return chislo(t, 100);
    }
    return '?';
  },
};

/* ── P23. Плиточник отклонялся от нормы ── */
const P23: Prototip = {
  id: 'P23',
  gruppa: 'D',
  title: 'Работал медленнее нормы',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    return podobrat(
      () => ({ n: rng.int(5, 14), m: rng.int(6, 20), d: rng.int(1, 6) }),
      ({ n, m, d }) => m > n && (m * d) % (m - n) === 0 && (n * m * d) / (m - n) <= 600,
    );
  },
  text(p) {
    const n = num(p, 'n');
    const m = num(p, 'm');
    return `Рабочий получил задание за ${n} полных дней вымостить плиткой парковочную площадку. Однако он выполнил задание не за ${n}, а за ${m} полных дней, так как каждый день не доделывал норму на ${num(p, 'd')} м². Чему равна площадь парковочной площадки? Ответ дайте в квадратных метрах.`;
  },
  solve(p) {
    const n = num(p, 'n');
    const m = num(p, 'm');
    const d = num(p, 'd');
    const x = (m * d) / (m - n);
    const otvet = String(n * x);
    return {
      otvet,
      etapy: [
        etap(
          'Уравнение',
          `Норма $x$ м² в день. Площадь: $${n}x = ${m}(x - ${d})$.`,
          `$${m - n}x = ${m * d}$, $x = ${x}$.`,
        ),
        etap('Площадь', `$${n} \\cdot ${x} = ${otvet}$ м².`, otvetStroka(otvet)),
      ],
      hints: [
        vopros('Чему равна дневная норма?', `${x} м²`, [`${x - d} м²`, `${x + d} м²`], n),
        vopros(
          'Чему равна площадь?',
          otvet,
          ryadom(n * x, x, m * x),
          m,
          'Площадь — норма, умноженная на плановое число дней.',
        ),
      ],
    };
  },
  proverka(p) {
    const n = num(p, 'n');
    const m = num(p, 'm');
    const d = num(p, 'd');
    for (let x = d + 1; x < 1000; x += 1) if (n * x === m * (x - d)) return String(n * x);
    return '?';
  },
};

export const PROTOTIPY_20: Prototip[] = [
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
];
