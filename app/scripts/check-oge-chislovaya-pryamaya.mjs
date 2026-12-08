#!/usr/bin/env node
/* scripts/check-oge-chislovaya-pryamaya.mjs — ОГЭ, задание 7 «Числа,
   координатная прямая».

   Запуск: pnpm test:oge-chislovaya-pryamaya (сборка не нужна).

   1. Каталог: у каждого типа есть генератор, пример задачника и группа.
   2. Примеры задачника (content/oge/chislovaya-pryamaya/primery.ts —
      все 27 задач «Примеров прототипов» и «Примеров решений»): модель
      собирает задачу, ответ совпадает с ответом автора и с независимым
      пересчётом.
   3. Тренажёр задачника (TREN ниже — 138 задач, все, что есть в файле):
      ответов в файле нет, поэтому они решены вручную и сверяются
      дважды — с моделью и с независимым пересчётом. Положения точек
      сняты с рисунков.
   4. Генератор: на тысячах зёрен по каждому типу ответ пересчитан
      заново — числами с плавающей запятой и другим способом (ближайшая
      точка, сортировка, подстановка случайных чисел), а не функциями
      модели; proverit признаёт его верным; верный вариант ровно один,
      варианты не повторяются; ответ-число — конечная десятичная дробь;
      точки рисунка не на штрихах; нет NaN и undefined; каждая формула
      $…$ набирается KaTeX с throwOnError; знаки «<» и «>» — только
      внутри формул; все типы выпадают в режиме «Все типы».

   Ненулевой код возврата — расхождение, оно печатается. */

import { createRequire } from 'node:module';
import { requireSrc } from './lib/load-ts.mjs';

const require = createRequire(import.meta.url);
const katex = require('katex');

const Z = requireSrc('lib/oge/chislovaya-pryamaya/zadachi.ts');
const { KATALOG, GRUPPY } = requireSrc('lib/oge/chislovaya-pryamaya/katalog.ts');
const { PRIMERY } = requireSrc('content/oge/chislovaya-pryamaya/primery.ts');
const { drob } = requireSrc('lib/oge/chislovaya-pryamaya/drob.ts');
const { sluchay } = requireSrc('lib/oge/chisla.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { matem } = requireSrc('lib/oge/matem.ts');
const { typeset, typesetKrupno } = requireSrc('lib/tex.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Независимый пересчёт: числа с плавающей запятой ───────────── */
/* Данные задач держатся вдали от границ, поэтому плавающей точности
   хватает; если число всё же оказалось на границе (ближе 1e-9), это
   ошибка данных, а не повод округлять. */
const EPS = 1e-9;
const v = (d) => d.p / d.q;
function menshe(a, b) {
  if (Math.abs(a - b) < EPS) throw new Error(`число на границе: ${a} и ${b}`);
  return a < b;
}
const vnutri = (x, a, b) => menshe(a, x) && menshe(x, b);
const vseVernye = (flags) => flags.flatMap((f, i) => (f ? [i + 1] : []));
const blizhayshiy = (x, spisok) => {
  const d = spisok.map((y) => Math.abs(y - x));
  const min = Math.min(...d);
  /* Ближайшая точка должна быть заметно ближе остальных. */
  const vtoroy = Math.min(...d.filter((_, i) => i !== d.indexOf(min)));
  if (vtoroy - min < 1e-6) throw new Error('две точки на одном расстоянии');
  return [d.indexOf(min) + 1];
};
const desNum = (s) => Number(s.replace(',', '.'));

/** Номера верных вариантов (или [число] для ответа-числа) — по данным. */
const NEZAVISIMO = {
  'chislo-a': (d) =>
    vseVernye(
      d.utv.map((u) => {
        const e = u.vid === 'a-c' ? v(d.a) - u.c : u.c - v(d.a);
        return u.znak === '<' ? menshe(e, 0) : menshe(0, e);
      }),
    ),
  'dva-chisla': (d) => {
    const z = Object.fromEntries(d.tochki.map((t) => [t.imya, t.x]));
    const vyr = {
      summa: (x, y) => x + y,
      raznost: (x, y) => x - y,
      proizv: (x, y) => x * y,
      kvLevyy: (x, y) => x ** 2 * y,
      kvPravyy: (x, y) => x * y ** 2,
    };
    return vseVernye(
      d.utv.map((u) => {
        const e = vyr[u.vid](z[u.x], z[u.y]);
        const ok = u.znak === '<' ? e < 0 : e > 0;
        return ok === (d.ishchem === 'verno');
      }),
    );
  },
  moduli: (d) => {
    const [u, w] = d.tochki.map((t) => t.x);
    const por = d.poryadok === 0 ? ['<<', '><', '<>', '>>'] : ['<<', '<>', '>>', '><'];
    const fakt = `${u < w ? '<' : '>'}${Math.abs(u) < Math.abs(w) ? '<' : '>'}`;
    return vseVernye(por.map((p) => p === fakt));
  },
  raznosti: (d) => {
    const z = Object.fromEntries(d.tochki.map((t) => [t.imya, t.x]));
    return vseVernye([
      ...d.raznosti.map(([p, q]) => (d.ishchem === 'otric' ? z[p] - z[q] < 0 : z[p] - z[q] > 0)),
      false,
    ]);
  },
  stepeni: (d) => {
    const a = v(d.a);
    const zn = d.pokazateli.map((k) => a ** k);
    const min = Math.min(...zn);
    return vseVernye([...zn.map((x) => x === min), false]);
  },
  obratnye: (d) => {
    const z = { u: 1 / v(d.tochki[0].x), v: 1 / v(d.tochki[1].x), 1: 1 };
    return vseVernye(d.varianty.map((s) => menshe(z[s[0]], z[s[1]]) && menshe(z[s[1]], z[s[2]])));
  },
  'sravnenie-drobey': (d) => {
    /* Сто случайных пар a, b с нужным порядком: ответ не должен зависеть от пары. */
    const r = sluchay(d.k * 7 + 1);
    const nabor = new Set();
    for (let i = 0; i < 100; i += 1) {
      let a = r.ot(1, 1000) / 10;
      let b = r.ot(1, 1000) / 10;
      if (a === b) continue;
      if ((d.znak === '<') !== a < b) [a, b] = [b, a];
      const x = d.k / a;
      const y = d.k / b;
      nabor.add(x > y ? 1 : x < y ? 2 : 3);
    }
    return nabor.size === 1 ? [...nabor] : [4];
  },
  svoystva: (d) => {
    /* Утверждение неверно, если нарушается хоть при одной паре x < y. */
    const r = sluchay(99);
    const fn = {
      minus: (x, c) => x - c,
      plus: (x, c) => x + c,
      del: (x, c) => x / c,
      umn: (x, c) => c * x,
      delMinus: (x, c) => -x / c,
      umnMinus: (x, c) => -c * x,
    };
    const neverno = d.utv.map(() => false);
    for (let i = 0; i < 50; i += 1) {
      const x = r.ot(-500, 500) / 10;
      const y = x + r.ot(1, 300) / 10;
      d.utv.forEach((u, j) => {
        if (!(fn[u.vid](x, u.c) < fn[u.vid](y, u.c))) neverno[j] = true;
      });
    }
    return vseVernye(neverno);
  },
  'tochka-drob': (d) =>
    blizhayshiy(
      v(d.x),
      [0, 1, 2, 3].map((i) => d.k + 0.25 + 0.5 * i),
    ),
  'tochka-koren': (d) =>
    blizhayshiy(
      Math.sqrt(d.n),
      [0, 1, 2, 3].map((i) => d.k + 0.25 + 0.5 * i),
    ),
  'chislo-tochki-drob': (d) => blizhayshiy(v(d.tochka), d.varianty.map(v)),
  'chislo-tochki-koren': (d) => blizhayshiy(v(d.tochka), d.varianty.map(Math.sqrt)),
  'poryadok-desyatichnyh': (d) => {
    const zn = d.chisla.map(desNum);
    const x = zn[d.iskomoe];
    return [zn.filter((y) => y < x).length + 1];
  },
  'poryadok-drobey': (d) => {
    const zn = d.chisla.map(v);
    const x = zn[d.iskomoe];
    return [zn.filter((y) => y < x).length + 1];
  },
  'tochka-smeshannye': (d) => {
    const zn = d.chisla.map((c) => (c.vid === 'drob' ? v(c.d) : desNum(c.s)));
    const sort = [...zn].sort((a, b) => a - b);
    const x = sort[d.tochka];
    return d.sVariantami ? [zn.indexOf(x) + 1] : [x];
  },
  'shkala-drobey': (d) =>
    blizhayshiy(
      v(d.x),
      d.kletki.map((k) => (k + 0.5) / d.m),
    ),
  'mezhdu-celymi-drob': (d) => vseVernye(d.varianty.map(([a, b]) => vnutri(v(d.x), a, b))),
  'mezhdu-celymi-koren': (d) => vseVernye(d.varianty.map(([a, b]) => vnutri(Math.sqrt(d.n), a, b))),
  'promezhutok-drob': (d) =>
    vseVernye(d.varianty.map(([a, b]) => desNum(a) <= v(d.x) && v(d.x) <= desNum(b))),
  'promezhutok-koren': (d) =>
    vseVernye(d.varianty.map(([a, b]) => a <= Math.sqrt(d.n) && Math.sqrt(d.n) <= b)),
  'mezhdu-drobyami': (d) => {
    const [lo, hi] = [v(d.a), v(d.b)].sort((a, b) => a - b);
    return vseVernye(d.varianty.map((s) => vnutri(desNum(s), lo, hi)));
  },
  'otrezok-drob': (d) =>
    vseVernye(d.varianty.map((x) => d.otrezok[0] <= v(x) && v(x) <= d.otrezok[1])),
  'otrezok-koren': (d) =>
    vseVernye(d.varianty.map((n) => d.otrezok[0] <= Math.sqrt(n) && Math.sqrt(n) <= d.otrezok[1])),
  'celye-mezhdu-kornyami': (d) => {
    const A = d.a.k * Math.sqrt(d.a.n);
    const B = d.b.k * Math.sqrt(d.b.n);
    let n = 0;
    for (let m = Math.ceil(A); m <= Math.floor(B); m += 1) if (m > A + EPS && m < B - EPS) n += 1;
    return [n];
  },
};

/** Ответ модели в виде, сравнимом с независимым: номер или число. */
const otvetModeli = (z) =>
  z.klyuch.tip === 'cifry' ? Number(z.klyuch.otvet) : desNum(z.klyuch.otvet);

/* ── Набор формул и текст ──────────────────────────────────────── */
function proveritTekst(s, gde) {
  check(typeof s === 'string' && s.length > 0, `${gde}: пустая строка`);
  if (typeof s !== 'string') return;
  check(!/NaN|undefined|Infinity|null/.test(s), `${gde}: NaN/undefined в «${s}»`);
  const kuski = s.split('$');
  check(kuski.length % 2 === 1, `${gde}: непарные доллары в «${s}»`);
  kuski.forEach((k, i) => {
    if (i % 2 === 1) {
      try {
        katex.renderToString(k, { throwOnError: true });
      } catch (e) {
        failures.push(`${gde}: KaTeX «${k}» — ${e.message}`);
      }
    } else {
      /* Текст вне формул идёт в HTML как есть: «<» там сломает разметку. */
      check(!/[<>]/.test(k), `${gde}: знак сравнения вне формулы в «${s}»`);
    }
  });
  checks += 1;
  if (/katex-error/.test(typeset(matem(s))))
    failures.push(`${gde}: typeset(matem) с ошибкой «${s}»`);
  /* Условие и варианты на странице — крупными дробями (Uslovie.tsx). */
  checks += 1;
  if (/katex-error/.test(typesetKrupno(matem(s.replace(/\\frac/g, '\\dfrac')))))
    failures.push(`${gde}: typesetKrupno с ошибкой «${s}»`);
}

/* Типы, где ответ зависит от того, между какими штрихами стоит точка:
   там она не ближе 0,15 деления к штриху. В остальных (обратные числа,
   два числа) важен только порядок — достаточно не налезать на штрих. */
const CHTENIE = new Set([
  'chislo-a',
  'stepeni',
  'tochka-drob',
  'tochka-koren',
  'chislo-tochki-drob',
  'chislo-tochki-koren',
  'shkala-drobey',
]);

function proveritZadachu(z, gde) {
  for (const s of [z.tekst, z.vopros, ...(z.varianty ?? []), ...z.reshenie]) {
    if (s !== undefined) proveritTekst(s, gde);
  }
  if (z.klyuch.tip === 'cifry') {
    const n = Number(z.klyuch.otvet);
    check(/^[1-4]$/.test(z.klyuch.otvet), `${gde}: ответ «${z.klyuch.otvet}» — не номер 1–4`);
    check(
      z.varianty !== undefined && n <= z.varianty.length,
      `${gde}: номер ответа больше числа вариантов`,
    );
    check(new Set(z.varianty).size === z.varianty.length, `${gde}: варианты повторяются`);
  } else {
    check(z.klyuch.tip === 'chislo', `${gde}: тип ответа ${z.klyuch.tip}`);
    check(
      /^-?\d+(,\d+)?$/.test(z.klyuch.otvet),
      `${gde}: ответ «${z.klyuch.otvet}» — не конечная десятичная`,
    );
  }
  check(
    proverit(z.klyuch.otvet, z.klyuch).kind === 'right',
    `${gde}: proverit не принимает свой ответ`,
  );
  /* Рисунок: точки в поле, не на штрихах, не слипаются. */
  const p = z.risunok;
  if (p !== undefined) {
    const xs = p.shtrikhi.map((s) => s.x).sort((a, b) => a - b);
    const shag = xs.length >= 2 ? Math.min(...xs.slice(1).map((x, i) => x - xs[i])) : null;
    for (const t of p.tochki) {
      check(t.x > p.ot && t.x < p.do, `${gde}: точка ${t.imya} вне рисунка`);
      if (shag !== null) {
        const d = Math.min(...xs.map((x) => Math.abs(x - t.x))) / shag;
        const min = CHTENIE.has(z.tip) ? 0.15 : 0.05;
        check(
          d >= min - 1e-9,
          `${gde}: точка ${t.imya} ближе ${min} деления к штриху (${d.toFixed(3)})`,
        );
      }
    }
    const tx = p.tochki.map((t) => t.x).sort((a, b) => a - b);
    for (let i = 1; i < tx.length; i += 1) {
      check((tx[i] - tx[i - 1]) / (p.do - p.ot) > 0.03, `${gde}: точки слипаются`);
    }
    check(p.opisanie.length > 10, `${gde}: нет описания рисунка`);
  }
}

/* ── 1. Каталог ────────────────────────────────────────────────── */
check(KATALOG.length === 24, `в каталоге ${KATALOG.length} типов`);
check(new Set(KATALOG.map((t) => t.kod)).size === KATALOG.length, 'повторяются коды типов');
for (const t of KATALOG) {
  check(Z.GENERATORY[t.kod] !== undefined, `${t.kod}: нет генератора`);
  check(
    GRUPPY.some((g) => g.kod === t.gruppa),
    `${t.kod}: нет группы ${t.gruppa}`,
  );
  check(
    PRIMERY.some((p) => p.kod === t.kod),
    `${t.kod}: нет примера задачника`,
  );
  for (const pole of ['nazvanie', 'dano', 'sprosit', 'format', 'lovushka', 'istochnik']) {
    check(typeof t[pole] === 'string' && t[pole].length > 5, `${t.kod}: пусто поле ${pole}`);
  }
}

/* ── 2. Примеры задачника ──────────────────────────────────────── */
check(PRIMERY.length === 27, `примеров ${PRIMERY.length}, в задачнике 27 (14 + 10 + 3)`);
for (const p of PRIMERY) {
  const gde = `пример «${p.gde}»`;
  let z;
  try {
    z = Z.sobrat(p.kod, p.dannye);
  } catch (e) {
    failures.push(`${gde}: ${e.message}`);
    continue;
  }
  check(
    z.klyuch.otvet === p.otvetZadachnika,
    `${gde}: модель ${z.klyuch.otvet}, задачник ${p.otvetZadachnika}`,
  );
  const nez = NEZAVISIMO[p.kod](p.dannye);
  check(
    nez.length === 1 && nez[0] === otvetModeli(z),
    `${gde}: независимо ${nez}, модель ${z.klyuch.otvet}`,
  );
  proveritZadachu(z, gde);
}

/* ── 3. Тренажёр задачника ─────────────────────────────────────── */
const D = (p, q = 1) => drob(p, q);
/** «a-6<0» → { vid, znak, c }. */
const utvA = (s) => {
  const m = /^(?:a-(\d+)|(\d+)-a)([<>])0$/.exec(s);
  return m[1] !== undefined
    ? { vid: 'a-c', znak: m[3], c: Number(m[1]) }
    : { vid: 'c-a', znak: m[3], c: Number(m[2]) };
};
/** «x+y<0», «y-x>0», «xy<0», «x2y>0», «xy2>0». */
const utvDva = (s) => {
  const m = /^([a-z])(\+|-|2)?([a-z])(2)?([<>])0$/.exec(s);
  const [, x, op, y, kv, znak] = m;
  const vid =
    op === '+'
      ? 'summa'
      : op === '-'
        ? 'raznost'
        : op === '2'
          ? 'kvLevyy'
          : kv
            ? 'kvPravyy'
            : 'proizv';
  return { vid, x, y, znak };
};
const tchk = (spisok) => spisok.map(([imya, x]) => ({ imya, x }));
const pary = (s) => s.split(' ').map((p) => p.split('/').map(Number));

/* Ответы решены вручную (задачник ответов к тренажёру не даёт). */
const TREN = [
  /* Блок 1, № 1: число a — верное утверждение (положение a — по рисунку). */
  ...[
    [72, ['a-6<0', '6-a>0', 'a-7>0', '8-a<0'], '3'],
    [45, ['5-a<0', 'a-6>0', 'a-5<0', '4-a>0'], '3'],
    [66, ['a-4<0', 'a-6>0', '6-a>0', '7-a<0'], '2'],
    [76, ['8-a>0', '8-a<0', 'a-7<0', 'a-9>0'], '1'],
    [53, ['4-a>0', 'a-7<0', 'a-8>0', '8-a<0'], '2'],
    [42, ['4-a>0', 'a-4<0', 'a-3<0', '6-a>0'], '4'],
  ].map(([a, u, o], i) => ({
    kod: 'chislo-a',
    gde: `Б1 №1.${i + 1}`,
    d: { a: D(a, 10), utv: u.map(utvA) },
    o,
  })),
  /* Блок 1, № 2: два числа — верное утверждение. */
  ...[
    [
      [
        ['x', 4],
        ['y', -1],
      ],
      ['x+y<0', 'xy<0', 'y-x>0', 'x2y>0'],
      '2',
    ],
    [
      [
        ['a', 1],
        ['b', -3],
      ],
      ['a+b>0', 'a2b<0', 'ab>0', 'a-b<0'],
      '2',
    ],
    [
      [
        ['x', -3],
        ['y', 1],
      ],
      ['xy>0', 'x2y<0', 'x+y>0', 'x-y<0'],
      '4',
    ],
    [
      [
        ['a', -1],
        ['b', 3],
      ],
      ['a+b<0', 'a-b>0', 'ab2>0', 'ab<0'],
      '4',
    ],
    [
      [
        ['x', 1],
        ['y', -3],
      ],
      ['xy2>0', 'x-y<0', 'x+y>0', 'xy>0'],
      '1',
    ],
    [
      [
        ['a', -3],
        ['b', 1],
      ],
      ['ab2>0', 'a-b<0', 'ab>0', 'a+b>0'],
      '2',
    ],
  ].map(([t, u, o], i) => ({
    kod: 'dva-chisla',
    gde: `Б1 №2.${i + 1}`,
    d: { tochki: tchk(t), utv: u.map(utvDva), ishchem: 'verno' },
    o,
  })),
  /* Блок 1, № 3–8: три числа — знак разности. */
  ...[
    [
      [
        ['p', 5],
        ['q', 2],
        ['r', 0],
      ],
      'q-p q-r r-p',
      'polozh',
      '2',
    ],
    [
      [
        ['x', 5],
        ['y', 2],
        ['z', 0],
      ],
      'z-x y-z x-y',
      'otric',
      '1',
    ],
    [
      [
        ['a', 0],
        ['b', 3],
        ['c', 5],
      ],
      'a-b a-c c-b',
      'polozh',
      '3',
    ],
    [
      [
        ['p', 0],
        ['q', 4],
        ['r', 5],
      ],
      'q-p q-r r-p',
      'otric',
      '2',
    ],
    [
      [
        ['x', 0],
        ['y', 2],
        ['z', 5],
      ],
      'z-x y-z x-y',
      'polozh',
      '1',
    ],
    [
      [
        ['a', 5],
        ['b', 2],
        ['c', 0],
      ],
      'a-b a-c c-b',
      'otric',
      '3',
    ],
  ].map(([t, r, ishchem, o], i) => ({
    kod: 'raznosti',
    gde: `Б1 №${i + 3}`,
    d: { tochki: tchk(t), raznosti: r.split(' ').map((x) => x.split('-')), ishchem },
    o,
  })),
  /* Блок 1, № 9: какая точка — дробь. */
  ...[
    [5, 63, 11, '2'],
    [6, 116, 15, '4'],
    [8, 107, 13, '1'],
    [4, 100, 19, '3'],
    [6, 132, 17, '4'],
    [9, 92, 9, '3'],
  ].map(([k, p, q, o], i) => ({
    kod: 'tochka-drob',
    gde: `Б1 №9.${i + 1}`,
    d: { k, x: D(p, q) },
    o,
  })),
  /* Блок 1, № 10: между какими целыми — дробь. */
  ...[
    [130, 11, '10/11 11/12 12/13 13/14', '2'],
    [124, 15, '8/9 9/10 10/11 11/12', '1'],
    [230, 19, '11/12 12/13 13/14 14/15', '2'],
    [140, 17, '5/6 6/7 7/8 8/9', '4'],
    [110, 13, '8/9 9/10 10/11 11/12', '1'],
    [131, 12, '10/11 11/12 12/13 13/14', '1'],
  ].map(([p, q, v_, o], i) => ({
    kod: 'mezhdu-celymi-drob',
    gde: `Б1 №10.${i + 1}`,
    d: { x: D(p, q), varianty: pary(v_) },
    o,
  })),
  /* Блок 1, № 11: промежуток для дроби (концы — десятые от start). */
  ...[
    [2, 9, 1, '2'],
    [7, 11, 4, '3'],
    [5, 13, 2, '2'],
    [3, 7, 1, '4'],
    [5, 11, 2, '3'],
    [9, 13, 5, '2'],
  ].map(([p, q, s, o], i) => ({
    kod: 'promezhutok-drob',
    gde: `Б1 №11.${i + 1}`,
    d: { x: D(p, q), varianty: [0, 1, 2, 3].map((j) => [`0,${s + j}`, `0,${s + j + 1}`]) },
    o,
  })),
  /* Блок 1, № 12: число между двумя дробями. */
  ...[
    [[8, 3], [11, 4], ['2,7', '2,8', '2,9', '3'], '1'],
    [[8, 13], [12, 17], ['0,6', '0,7', '0,8', '0,9'], '2'],
    [[15, 11], [13, 9], ['1,4', '1,5', '1,6', '1,7'], '1'],
    [[17, 15], [16, 13], ['1,2', '1,3', '1,4', '1,5'], '1'],
    [[19, 8], [17, 7], ['2,3', '2,4', '2,5', '2,6'], '2'],
    [[18, 17], [17, 15], ['1,0', '1,1', '1,2', '1,3'], '2'],
  ].map(([a, b, varianty, o], i) => ({
    kod: 'mezhdu-drobyami',
    gde: `Б1 №12.${i + 1}`,
    d: { a: D(...a), b: D(...b), varianty },
    o,
  })),
  /* Блок 1, № 13: какая дробь на отрезке. */
  ...[
    [[3, 4], 14, [47, 57, 61, 65], '1'],
    [[4, 5], 17, [58, 72, 87, 91], '2'],
    [[7, 8], 9, [57, 62, 70, 79], '3'],
    [[6, 7], 12, [67, 71, 83, 91], '3'],
    [[5, 6], 13, [68, 79, 82, 89], '1'],
    [[4, 5], 15, [49, 52, 58, 71], '4'],
  ].map(([otrezok, q, ps, o], i) => ({
    kod: 'otrezok-drob',
    gde: `Б1 №13.${i + 1}`,
    d: { otrezok, varianty: ps.map((p) => D(p, q)) },
    o,
  })),
  /* Блок 1, № 14: какая дробь отмечена (шкала десятых; A — по рисунку). */
  ...[
    [27, 11, [3, 7, 8, 13], '1'],
    [76, 17, [10, 11, 13, 14], '3'],
    [92, 13, [3, 9, 10, 12], '4'],
    [56, 23, [10, 11, 13, 14], '3'],
    [28, 7, [2, 4, 10, 11], '1'],
    [47, 23, [6, 7, 11, 12], '3'],
  ].map(([a, q, ps, o], i) => ({
    kod: 'chislo-tochki-drob',
    gde: `Б1 №14.${i + 1}`,
    d: { shkala: 'desyatye', tochka: D(a, 100), varianty: ps.map((p) => D(p, q)) },
    o,
  })),
  /* Блок 1, № 15: какая дробь отмечена (шкала целых; A — по рисунку). */
  ...[
    [342, 19, [55, 64, 72, 79], '2'],
    [625, 15, [71, 79, 86, 92], '4'],
    [383, 22, [73, 83, 93, 113], '2'],
    [585, 13, [58, 69, 76, 83], '3'],
    [423, 23, [75, 85, 97, 110], '3'],
    [283, 11, [31, 37, 41, 47], '1'],
  ].map(([a, q, ps, o], i) => ({
    kod: 'chislo-tochki-drob',
    gde: `Б1 №15.${i + 1}`,
    d: { shkala: 'celye', tochka: D(a, 100), varianty: ps.map((p) => D(p, q)) },
    o,
  })),
  /* Блок 1, № 16: точки и десятичные дроби. */
  ...[
    [['0,0137', '0,103', '0,03', '0,021'], 2, '3'],
    [['-0,502', '0,25', '0,205', '0,52'], 2, '2'],
    [['0,508', '0,85', '-0,05', '0,058'], 3, '2'],
    [['-0,39', '-0,09', '-0,93', '0,03'], 1, '3'],
    [['0,271', '-0,112', '0,041', '-0,267'], 0, '4'],
    [['-0,201', '-0,012', '-0,304', '0,021'], 2, '1'],
  ].map(([chisla, iskomoe, o], i) => ({
    kod: 'poryadok-desyatichnyh',
    gde: `Б1 №16.${i + 1}`,
    d: { chisla, iskomoe },
    o,
  })),
  /* Блок 1, № 17: какая точка — корень. */
  ...[
    [8, 86, '3'],
    [5, 46, '4'],
    [7, 68, '3'],
    [9, 85, '1'],
    [5, 39, '3'],
    [8, 76, '2'],
  ].map(([k, n, o], i) => ({ kod: 'tochka-koren', gde: `Б1 №17.${i + 1}`, d: { k, n }, o })),
  /* Блок 1, № 18: между какими целыми — корень. */
  ...[
    [89, '4/5 29/31 9/10 88/90', '3'],
    [27, '2/3 5/6 12/14 26/28', '2'],
    [58, '19/21 57/59 3/4 7/8', '4'],
    [73, '8/9 72/74 24/26 4/5', '1'],
    [30, '11/13 5/6 2/3 29/31', '2'],
    [56, '55/57 3/4 19/21 7/8', '4'],
  ].map(([n, v_, o], i) => ({
    kod: 'mezhdu-celymi-koren',
    gde: `Б1 №18.${i + 1}`,
    d: { n, varianty: pary(v_) },
    o,
  })),
  /* Блок 1, № 19: какой корень на отрезке. */
  ...[
    [5, [5, 6, 24, 32], '4'],
    [6, [6, 7, 38, 50], '3'],
    [7, [7, 8, 62, 72], '3'],
    [6, [6, 7, 40, 51], '3'],
    [5, [5, 6, 28, 41], '3'],
    [7, [7, 8, 45, 60], '4'],
  ].map(([k, varianty, o], i) => ({
    kod: 'otrezok-koren',
    gde: `Б1 №19.${i + 1}`,
    d: { otrezok: [k, k + 1], varianty },
    o,
  })),
  /* Блок 2, № 1: модули. */
  {
    kod: 'moduli',
    gde: 'Б2 №1.1',
    d: {
      tochki: tchk([
        ['x', -1],
        ['y', 2],
      ]),
      poryadok: 1,
    },
    o: '1',
  },
  {
    kod: 'moduli',
    gde: 'Б2 №1.2',
    d: {
      tochki: tchk([
        ['a', 1],
        ['b', -2],
      ]),
      poryadok: 1,
    },
    o: '4',
  },
  /* Блок 2, № 2: степени (a — по рисунку). */
  ...[
    [-4, [1, 2, 3], '1'],
    [7, [2, 3, 4], '3'],
    [12, [2, 3, 4], '1'],
    [-12, [1, 2, 3], '3'],
  ].map(([a, pokazateli, o], i) => ({
    kod: 'stepeni',
    gde: `Б2 №2.${i + 1}`,
    d: { a: D(a, 10), pokazateli },
    o,
  })),
  /* Блок 2, № 3: дроби с буквами в знаменателе. */
  { kod: 'sravnenie-drobey', gde: 'Б2 №3.1', d: { k: 2, znak: '<' }, o: '1' },
  { kod: 'sravnenie-drobey', gde: 'Б2 №3.2', d: { k: 1, znak: '>' }, o: '2' },
  /* Блок 2, № 4: свойства неравенств. */
  ...[
    [
      [
        ['minus', 49],
        ['plus', 23],
        ['delMinus', 26],
        ['del', 5],
      ],
      '3',
    ],
    [
      [
        ['minus', 24],
        ['plus', 33],
        ['delMinus', 5],
        ['del', 17],
      ],
      '3',
    ],
  ].map(([u, o], i) => ({
    kod: 'svoystva',
    gde: `Б2 №4.${i + 1}`,
    d: { x: 'a', y: 'c', utv: u.map(([vid, c]) => ({ vid, c })) },
    o,
  })),
  /* Блок 2, № 5: обратные числа (значения — подходящие под рисунок). */
  ...[
    [
      [
        ['a', D(-2, 10)],
        ['b', D(125, 100)],
      ],
      ['u1v', '1vu', 'uv1', 'vu1'],
      '3',
    ],
    [
      [
        ['a', D(2, 10)],
        ['b', D(125, 100)],
      ],
      ['v1u', 'u1v', 'uv1', 'vu1'],
      '1',
    ],
    [
      [
        ['a', D(125, 100)],
        ['c', D(16, 10)],
      ],
      ['1uv', 'vu1', 'uv1', '1vu'],
      '2',
    ],
    [
      [
        ['x', D(-5, 10)],
        ['y', D(8, 10)],
      ],
      ['u1v', 'v1u', 'uv1', '1vu'],
      '1',
    ],
  ].map(([t, varianty, o], i) => ({
    kod: 'obratnye',
    gde: `Б2 №5.${i + 1}`,
    d: { tochki: tchk(t), varianty: varianty.map((s) => [...s]) },
    o,
  })),
  /* Блок 2, № 6: дроби и десятичные вперемешку (варианты — в порядке задачника). */
  ...[
    [[D(4, 7), D(11, 5), '2,6', '0,3'], 2, '2'],
    [[D(11, 7), D(3, 2), '1,55', '1,7'], 3, '4'],
    [[D(8, 3), D(9, 4), '2,55', '2,4'], 2, '3'],
    [[D(4, 13), D(5, 14), '0,29', '0,3'], 3, '2'],
  ].map(([c, tochka, o], i) => ({
    kod: 'tochka-smeshannye',
    gde: `Б2 №6.${i + 1}`,
    d: {
      chisla: c.map((x) => (typeof x === 'string' ? { vid: 'des', s: x } : { vid: 'drob', d: x })),
      tochka,
      sVariantami: true,
    },
    o,
  })),
  /* Блок 2, № 7: шкала с дробными делениями. */
  ...[
    [6, [1, 7], [0, 1, 2, 3], '1'],
    [6, [8, 11], [2, 3, 4, 5], '3'],
    [7, [2, 9], [0, 1, 2, 3], '2'],
    [7, [10, 13], [3, 4, 5, 6], '3'],
  ].map(([m, x, kletki, o], i) => ({
    kod: 'shkala-drobey',
    gde: `Б2 №7.${i + 1}`,
    d: { m, x: D(...x), kletki },
    o,
  })),
  /* Блок 2, № 8: промежуток для корня. */
  ...[
    [58, '4'],
    [27, '2'],
    [19, '1'],
    [63, '4'],
    [42, '3'],
    [31, '2'],
  ].map(([n, o], i) => ({
    kod: 'promezhutok-koren',
    gde: `Б2 №8.${i + 1}`,
    d: { n, varianty: pary('4/5 5/6 6/7 7/8') },
    o,
  })),
  /* Блок 2, № 9: какой корень отмечен (A — по рисунку). */
  ...[
    [6, 732, [41, 48, 53, 63], '3'],
    [5, 575, [28, 33, 38, 47], '2'],
    [4, 420, [17, 22, 28, 32], '1'],
    [5, 665, [29, 33, 39, 44], '4'],
    [4, 520, [18, 24, 26, 32], '3'],
    [6, 670, [40, 46, 53, 58], '2'],
  ].map(([k, a, varianty, o], i) => ({
    kod: 'chislo-tochki-koren',
    gde: `Б2 №9.${i + 1}`,
    d: { k, tochka: D(a, 100), varianty },
    o,
  })),
  /* Блок 2, № 10: сколько целых между корнями. */
  ...[
    [[1, 5], [1, 95], '7'],
    [[1, 19], [1, 133], '7'],
    [[1, 18], [1, 78], '4'],
    [[1, 17], [1, 114], '6'],
    [[6, 7], [7, 6], '2'],
    [[3, 14], [7, 3], '1'],
    [[2, 10], [10, 2], '8'],
    [[4, 11], [11, 2], '2'],
  ].map(([a, b, o], i) => ({
    kod: 'celye-mezhdu-kornyami',
    gde: `Б2 №10.${i + 1}`,
    d: { a: { k: a[0], n: a[1] }, b: { k: b[0], n: b[1] } },
    o,
  })),
  /* Блок 3, № 1: отрицательная дробь на отрезке. */
  ...[
    [[-4, -3], 19, [-45, -52, -68, -77], '3'],
    [[-7, -6], 13, [-68, -82, -92, -101], '2'],
    [[-8, -7], 11, [-69, -80, -90, -92], '2'],
    [[-9, -8], 7, [-46, -53, -55, -61], '4'],
  ].map(([otrezok, q, ps, o], i) => ({
    kod: 'otrezok-drob',
    gde: `Б3 №1.${i + 1}`,
    d: { otrezok, varianty: ps.map((p) => D(p, q)) },
    o,
  })),
  /* Блок 3, № 2–5: дроби с одинаковым числителем. */
  ...[
    [[D(-3, 8), D(3, 10), D(-3, 7), D(3, 14)], 1, '4'],
    [[D(-5, 6), D(5, 12), D(5, 6), D(5, 10)], 1, '2'],
    [[D(-4, 5), D(-4, 9), D(4, 7), D(-4, 7)], 3, '2'],
    [[D(2, 7), D(2, 11), D(-2, 11), D(-2, 9)], 3, '1'],
  ].map(([chisla, iskomoe, o], i) => ({
    kod: 'poryadok-drobey',
    gde: `Б3 №${i + 2}`,
    d: { chisla, iskomoe },
    o,
  })),
  /* Блок 3, № 6: между какими целыми — отрицательная дробь. */
  ...[
    [-134, 11, '-11/-10 -12/-11 -13/-12 -14/-13', '3'],
    [-104, 9, '-12/-11 -13/-12 -14/-13 -15/-14', '1'],
    [-111, 17, '-6/-5 -7/-6 -8/-7 -9/-8', '2'],
    [-152, 15, '-8/-7 -9/-8 -10/-9 -11/-10', '4'],
  ].map(([p, q, v_, o], i) => ({
    kod: 'mezhdu-celymi-drob',
    gde: `Б3 №6.${i + 1}`,
    d: { x: D(p, q), varianty: pary(v_) },
    o,
  })),
];

check(TREN.length === 138, `в тренажёре ${TREN.length} задач, в задачнике 138`);
for (const t of TREN) {
  const gde = `тренажёр ${t.gde}`;
  let z;
  try {
    z = Z.sobrat(t.kod, t.d);
  } catch (e) {
    failures.push(`${gde}: ${e.message}`);
    continue;
  }
  check(z.klyuch.otvet === t.o, `${gde}: модель ${z.klyuch.otvet}, решено вручную ${t.o}`);
  let nez;
  try {
    nez = NEZAVISIMO[t.kod](t.d);
  } catch (e) {
    failures.push(`${gde}: независимый пересчёт — ${e.message}`);
    continue;
  }
  check(
    nez.length === 1 && nez[0] === otvetModeli(z),
    `${gde}: независимо ${nez}, модель ${z.klyuch.otvet}`,
  );
  proveritZadachu(z, gde);
}

/* ── 4. Генератор ──────────────────────────────────────────────── */
const ZYOREN = 1500;
for (const kod of Z.KODY) {
  const otvety = new Set();
  for (let zerno = 1; zerno <= ZYOREN; zerno += 1) {
    const gde = `генератор ${kod}, зерно ${zerno}`;
    let d;
    let z;
    try {
      d = Z.sluchaynye(kod, sluchay(zerno));
      z = Z.sobrat(kod, d);
    } catch (e) {
      failures.push(`${gde}: ${e.message}`);
      continue;
    }
    check(z.tip === kod, `${gde}: тип задачи ${z.tip}`);
    let nez;
    try {
      nez = NEZAVISIMO[kod](d);
    } catch (e) {
      failures.push(`${gde}: независимый пересчёт — ${e.message}`);
      continue;
    }
    check(nez.length === 1, `${gde}: верных вариантов ${nez.length}`);
    check(nez[0] === otvetModeli(z), `${gde}: независимо ${nez}, модель ${z.klyuch.otvet}`);
    otvety.add(z.klyuch.otvet);
    /* Набор формул проверяем на части зёрен — он одинаков по устройству. */
    if (zerno <= 300) proveritZadachu(z, gde);
    else check(proverit(z.klyuch.otvet, z.klyuch).kind === 'right', `${gde}: proverit`);
  }
  check(otvety.size >= 2, `генератор ${kod}: ответ всегда один и тот же`);
}

/* Режим «Все типы»: выпадают все. */
const vypali = new Set();
for (let zerno = 1; zerno <= 3000; zerno += 1) vypali.add(Z.zadachaTrenazhera(zerno).tip);
for (const kod of Z.KODY) check(vypali.has(kod), `«Все типы»: тип ${kod} не выпал за 3000 зёрен`);
/* Одно зерно — одна задача. */
check(
  JSON.stringify(Z.zadachaTrenazhera(1)) === JSON.stringify(Z.zadachaTrenazhera(1)),
  'зерно 1 даёт разные задачи',
);

/* ── Итог ──────────────────────────────────────────────────────── */
if (failures.length > 0) {
  console.error(`✗ задание 7 ОГЭ: ${failures.length} расхождений из ${checks} проверок`);
  for (const f of failures.slice(0, 60)) console.error(`  — ${f}`);
  process.exit(1);
}
console.log(
  `✓ задание 7 ОГЭ: ${checks} проверок — ${PRIMERY.length} примеров задачника, ${TREN.length} задач тренажёра, ${Z.KODY.length} генераторов × ${ZYOREN} зёрен`,
);
