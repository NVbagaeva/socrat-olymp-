#!/usr/bin/env node
/* scripts/check-oge-stepeni-i-korni.mjs — ОГЭ, задание 8 «Квадратные корни и степени».

   Запуск: pnpm test:oge-stepeni-i-korni (сборка не нужна).

   1. Примеры прототипов задачника (content/oge/stepeni-i-korni/primery.ts,
      все 62): модель собирает ровно то выражение, что напечатано
      (сравниваются TeX записи задачника и модели), её ответ совпадает
      с точным значением этой записи, посчитанным заново по дереву
      выражения (числа вида q₀ + q₁√d, дроби на BigInt), и со счётом в
      плавающей точке. Ответов в задачнике нет — это и есть сверка
      «двумя способами»: правилами решателя и деревом.
   2. Тренажёр задачника (блоки 1–3, все 380 задач) — параметры ниже, в
      TREN, переписаны с картинок страниц. Каждая решена моделью и
      пересчитана по дереву точно и приближённо; ответ — конечная
      десятичная дробь (бесконечная означала бы опечатку в переписанном).
   3. Генератор: по каждому типу тысячи зёрен. Ответ пересчитан по
      дереву (не решателем), совпадает с ключом и с плавающим счётом;
      proverit признаёт запись бланка верной, дробь конечная, не длиннее
      двух знаков, не больше 5000; разбор кончается ответом; в тексте
      нет NaN/undefined; каждый кусок $…$ условия и разбора набирается
      KaTeX с throwOnError; все типы выпадают и в случайном варианте.

   Ненулевой код возврата — расхождение, оно печатается. */

import katex from 'katex';
import { requireSrc } from './lib/load-ts.mjs';

const { PRIMERY } = requireSrc('content/oge/stepeni-i-korni/primery.ts');
const { TIPY, GRUPPY } = requireSrc('lib/oge/stepeni-i-korni/tipy.ts');
const { reshit } = requireSrc('lib/oge/stepeni-i-korni/zadachi.ts');
const G = requireSrc('lib/oge/stepeni-i-korni/generatory.ts');
const Z = requireSrc('lib/oge/stepeni-i-korni/zapis.ts');
const Q = requireSrc('lib/oge/stepeni-i-korni/drob.ts');
const { proverit } = requireSrc('lib/otvet/tipy.ts');
const { matem } = requireSrc('lib/oge/matem.ts');
const { typeset } = requireSrc('lib/tex.ts');

let checks = 0;
const failures = [];
function check(ok, what) {
  checks += 1;
  if (!ok) failures.push(what);
}

/* ── Независимый счёт ──────────────────────────────────────────── */

/** Значение дерева в плавающей точке — своё, не из zapis.ts. */
function priblizhenno(u, pri) {
  const v = (x) => priblizhenno(x, pri);
  switch (u.t) {
    case 'chislo':
      return Number(u.zapis);
    case 'bukva': {
      const s = pri[u.b];
      let m = /^sqrt\((\d+)\)$/.exec(s);
      if (m) return Math.sqrt(Number(m[1]));
      m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(s);
      if (m) return (m[1] ? -1 : 1) * (Number(m[2]) + Number(m[3]) / Number(m[4]));
      m = /^(-?\d+)\/(\d+)$/.exec(s);
      if (m) return Number(m[1]) / Number(m[2]);
      return Number(s);
    }
    case 'stepen':
      return v(u.osn) ** u.n;
    case 'koren':
      return Math.sqrt(v(u.pod));
    case 'skobki':
    case 'gruppa':
      return v(u.v);
    case 'drob':
      return v(u.chisl) / v(u.znam);
    case 'proizv':
      return u.mnozh.map(v).reduce((a, b) => a * b);
    case 'delenie':
      return v(u.a) / v(u.b);
    case 'summa':
      return u.chleny.map(v).reduce((a, b, k) => (u.znaki[k - 1] === '+' ? a + b : a - b));
    case 'minus':
      return -v(u.v);
  }
  throw new Error(`узел ${u.t}`);
}

const blizko = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/** Точное значение записи заново — по дереву, без решателя. */
function tochno(zapis, pri) {
  return Z.znachenieZapisi(zapis, pri ?? {});
}

/** Все куски $…$ набираются KaTeX строго. */
function katexOk(s) {
  const kuski = s.split('$').filter((_, i) => i % 2 === 1);
  for (const k of kuski) {
    try {
      katex.renderToString(k.replace(/(\d),(\d)/g, '$1{,}$2'), { throwOnError: true });
    } catch (e) {
      return `${k}: ${e.message}`;
    }
  }
  if (/katex-error/.test(typeset(matem(s)))) return `typeset: ${s}`;
  return null;
}

/** Задача целиком: ответ по дереву, по плавающей точке, ключ, текст, KaTeX. */
function proverkaZadachi(z, gde, { strogo = false } = {}) {
  const t = tochno(z.zapis, z.pri);
  check(
    Q.ravny(t, z.otvet),
    `${gde}: решатель ${Q.blank(z.otvet)}, по дереву ${Q.konechnaya(t) ? Q.blank(t) : `${t.p}/${t.q}`}`,
  );
  const f = priblizhenno(Z.razobrat(z.zapis), z.pri);
  check(
    blizko(f, Number(t.p) / Number(t.q)),
    `${gde}: в плавающей точке ${f}, точно ${t.p}/${t.q}`,
  );
  check(Q.konechnaya(z.otvet), `${gde}: ответ — бесконечная дробь ${z.otvet.p}/${z.otvet.q}`);
  if (!Q.konechnaya(z.otvet)) return;
  check(
    z.klyuch.tip === 'chislo' && z.klyuch.otvet === Q.blank(z.otvet),
    `${gde}: ключ ${z.klyuch.otvet}`,
  );
  check(
    proverit(z.klyuch.otvet, z.klyuch).kind === 'right',
    `${gde}: proverit не принял ${z.klyuch.otvet}`,
  );
  if (strogo) {
    check(Q.znakov(z.otvet) <= 2, `${gde}: ответ ${z.klyuch.otvet} длиннее двух знаков`);
    check(
      Q.sravnit(z.otvet, Q.drob(5000)) <= 0 && z.otvet.p > 0n,
      `${gde}: ответ ${z.klyuch.otvet}`,
    );
  }
  const vse = [z.tekst, ...z.reshenie];
  for (const s of vse) {
    check(!/NaN|undefined|Infinity|\[object/.test(s), `${gde}: мусор в тексте «${s}»`);
    const e = katexOk(s);
    check(e === null, `${gde}: KaTeX — ${e}`);
  }
  const posledniy = z.reshenie[z.reshenie.length - 1] ?? '';
  check(
    posledniy.includes(`= ${Q.tex(z.otvet)}$`) || posledniy.includes(`= ${Q.tex(z.otvet)}`),
    `${gde}: разбор не кончается ответом ${Q.tex(z.otvet)}: «${posledniy}»`,
  );
  check(z.tekst.startsWith('Найдите значение выражения $'), `${gde}: условие «${z.tekst}»`);
}

/* ── 1. Примеры прототипов ─────────────────────────────────────── */
check(PRIMERY.length === 62, `примеров ${PRIMERY.length}, в задачнике 62`);
const naStranice = new Set();
for (const pr of PRIMERY) {
  const z = reshit(pr.p);
  check(
    Z.tex(z.zapis) === Z.tex(pr.zapis),
    `${pr.istochnik}: модель собирает ${Z.tex(z.zapis)}, в задачнике ${Z.tex(pr.zapis)}`,
  );
  check(
    JSON.stringify(z.pri) === JSON.stringify(pr.pri ?? {}),
    `${pr.istochnik}: значения букв ${JSON.stringify(z.pri)}`,
  );
  const t = tochno(pr.zapis, pr.pri);
  check(
    Q.ravny(t, z.otvet),
    `${pr.istochnik}: модель ${Q.blank(z.otvet)}, запись задачника даёт ${t.p}/${t.q}`,
  );
  proverkaZadachi(z, pr.istochnik);
  if (pr.naStranice) {
    check(!naStranice.has(pr.p.tip), `${pr.istochnik}: второй пример на странице для ${pr.p.tip}`);
    naStranice.add(pr.p.tip);
  }
}
for (const t of TIPY) {
  check(naStranice.has(t.id), `тип ${t.id}: нет примера на странице`);
  check(
    PRIMERY.some((p) => p.p.tip === t.id),
    `тип ${t.id}: нет ни одного примера задачника`,
  );
}
check(new Set(TIPY.map((t) => t.id)).size === TIPY.length, 'повторяются id типов');
for (const t of TIPY)
  check(
    GRUPPY.some((g) => g.id === t.gruppa),
    `тип ${t.id}: нет группы`,
  );

/* Ответы примеров, посчитанные вручную (третья сверка — по тетради). */
const RUCHNYE = [
  200, 0.5, 20, 32, 3, 7, 7, 42, 5, 312, 49, 243, 4.9, 2, 7, 8, 23, 4, 12, 25, 7, 64, 81, 32, 8, 36,
  64, 128, 16, 24, 81, 125, 49, 1000, 27, 216, 3, 90, 80, 315, 3800, 1620, 448, 30, 21, 7, 6, 3, 5,
  20, 3.9, 12, 12, 14, 256, 15, 2.25, 0.25, 125, 64, 81, 900,
];
check(RUCHNYE.length === PRIMERY.length, `ручных ответов ${RUCHNYE.length}`);
PRIMERY.forEach((pr, i) => {
  const z = reshit(pr.p);
  check(
    Q.blank(z.otvet) === String(RUCHNYE[i]).replace('.', ','),
    `${pr.istochnik}: модель ${Q.blank(z.otvet)}, вручную ${RUCHNYE[i]}`,
  );
});

/* ── 2. Тренажёр задачника ─────────────────────────────────────── */
/* Короткие конструкторы параметров — по типам модели. */
const kd = (k, b, m, n, v, vZnam = false) => ({
  tip: 'koren-drobi',
  k,
  vZnam,
  chisl: [b, m],
  znam: [b, n],
  pri: { [b]: `${v}` },
});
const kdxy = (k, m, n, x, y) => ({
  tip: 'koren-drobi',
  k,
  chisl: ['x', m],
  znam: ['y', n],
  pri: { x: `${x}`, y: `${y}` },
});
const ko = (c, [b1, b2], m, n, v1, v2) => ({
  tip: 'koren-odnochlena',
  c,
  bukvy: [b1, b2],
  e: [m, n],
  pri: { [b1]: `${v1}`, [b2]: `${v2}` },
});
const mi = (ch1, ch2, a, tochka = true) => ({
  tip: 'minus-pod-kornem',
  chleny: [ch1, ch2],
  tochka,
  b: 'a',
  pri: { a: `${a}` },
});
const pk = (p, q, znak, a, b) => ({
  tip: 'polnyy-kvadrat',
  p,
  q,
  znak,
  pri: { a: `${a}`, b: `${b}` },
});
const sk = (p, q, znak) => ({ tip: 'skobka-na-koren', p, q, znak });
const pkor = (forma, ...chisla) => ({
  tip: 'proizvedenie-korney',
  forma,
  chisla: chisla.map(String),
});
const mn3 = (k1, a, k2, b, c) => ({
  tip: 'mnozhiteli',
  forma: 'tri',
  k: [k1, k2],
  chisla: [a, b, c],
});
const mnd = (chi, zn, a, b) => ({
  tip: 'mnozhiteli',
  forma: 'drob',
  drob: [chi, zn],
  chisla: [a, b],
});
const ks = (n, k) => ({ tip: 'koren-iz-stepeni', forma: 'stepen', mnozh: [[n, k]] });
const kp = (...mnozh) => ({ tip: 'koren-iz-stepeni', forma: 'proizv', mnozh });
const k2 = (p, a, b) => ({ tip: 'koren-iz-stepeni', forma: 'dva-kornya', p, mnozh: [a, b] });
const kk = (forma, k, p, n) => ({ tip: 'kvadrat-kornya', forma, k, p, n });
const kmin = (p, q, r) => ({ tip: 'kvadrat-kornya', forma: 'minus', p, q, r });
const kplus = (n, d) => ({ tip: 'kvadrat-kornya', forma: 'plus', n, d });
const rk = (p, q, koren = false) => ({ tip: 'raznost-kvadratov', p, q, koren });
const kdv = (forma, p, q) => ({ tip: 'kvadrat-dvuchlena', forma, p, q });
const ksum = (a, b) => ({ tip: 'kvadrat-dvuchlena', forma: 'summa', a, b });
const kkv = (n) => ({ tip: 'koren-iz-kvadrata', forma: 'chislo', n });
const kkr = (k, c, m) => ({ tip: 'koren-iz-kvadrata', forma: 'koren', k, c, m });
const sp = (forma, a, b) => ({ tip: 'sopryazhennye', forma, a, b });
const sb = (forma, b, e, v, tochka = true) => ({
  tip: 'stepen-bukvy',
  forma,
  b,
  e,
  tochka,
  pri: { [b]: `${v}` },
});
const sd = (forma, [x, y], e, vx, vy, tochka = true) => ({
  tip: 'stepen-dvuh-bukv',
  forma,
  bukvy: [x, y],
  e,
  tochka,
  pri: { [x]: `${vx}`, [y]: `${vy}` },
});
const oo = (forma, n, ...e) => ({ tip: 'odno-osnovanie', forma, n, e });
const ob = (p, a, q, b) => ({ tip: 'obshchee-osnovanie', p, a, q, b });
const ro = (forma, a, b, ...e) => ({ tip: 'raznye-osnovaniya', forma, a, b, e });
const dk = (k1, k2, e, a, b) => ({
  tip: 'drob-korney',
  forma: 'stepeni',
  k: [k1, k2],
  e,
  pri: { a: `${a}`, b: `${b}` },
});
const dkf = (k1, k2, k3, [x, y], vx, vy) => ({
  tip: 'drob-korney',
  forma: 'koef',
  k: [k1, k2, k3],
  bukvy: [x, y],
  pri: { [x]: `${vx}`, [y]: `${vy}` },
});
const M = true;
const P = false;

/** [блок, задание, задачи по номерам]. */
const TREN = [
  [
    '1',
    1,
    [
      kd(16, 'a', 14, 8, 3),
      kd(36, 'a', 21, 15, 2),
      kd(25, 'a', 19, 11, 2),
      kd(64, 'a', 17, 15, 7),
      kd(9, 'a', 14, 8, 2),
      kd(16, 'a', 12, 10, 5),
      kd(9, 'a', 19, 9, 2),
      kd(4, 'a', 16, 12, 5),
      kdxy(36, 4, 2, 6, 9),
      kdxy(25, 2, 4, 10, 5),
      kdxy(4, 2, 6, 8, 2),
      kdxy(16, 4, 6, 4, 2),
      kdxy(25, 4, 6, 10, 5),
      kdxy(36, 2, 4, 6, 2),
      kdxy(16, 8, 6, 2, 4),
      kdxy(9, 4, 6, 9, 3),
    ],
  ],
  [
    '1',
    2,
    [
      ko('1/16', 'xy', 6, 4, 2, 5),
      ko('1/25', 'xy', 8, 2, 3, 5),
      ko('1/4', 'xy', 2, 8, 5, 2),
      ko('1/9', 'xy', 4, 10, 3, 2),
      ko('1/4', 'xy', 8, 4, 2, 3),
      ko('1/25', 'xy', 4, 8, 5, 2),
      ko('1/9', 'xy', 2, 6, 7, 3),
      ko('1/16', 'xy', 10, 2, 2, 3),
    ],
  ],
  [
    '1',
    3,
    [
      mi([P, 2], [M, 2], 4),
      mi([P, 6], [M, 4], 2),
      mi([P, 6], [M, 2], 3),
      mi([P, 2], [M, 4], 4),
      mi([M, 4], [P, 2], 5),
      mi([M, 8], [P, 2], 2),
      mi([M, 2], [P, 4], 3),
      mi([M, 2], [P, 2], 5),
    ],
  ],
  [
    '1',
    4,
    [
      pk(1, 4, 1, '3 3/7', '1/7'),
      pk(1, 6, 1, '7 2/5', '3/5'),
      pk(1, 5, 1, '1 6/13', '4/13'),
      pk(1, 4, 1, '3 2/3', '1/3'),
      pk(3, 1, 1, '5/13', '6 11/13'),
      pk(4, 1, 1, '3/11', '5 10/11'),
      pk(5, 1, 1, '4/9', '3 7/9'),
      pk(6, 1, 1, '4/5', '8 1/5'),
      pk(1, 3, -1, 3, 6),
      pk(1, 6, -1, 8, 3),
      pk(1, 4, -1, 4, 3),
      pk(1, 5, -1, 7, 2),
      pk(1, 5, 1, 8, -2),
      pk(1, 3, 1, 5, -4),
      pk(1, 6, 1, 7, -3),
      pk(1, 2, 1, 2, -4),
    ],
  ],
  [
    '1',
    5,
    [
      sk(20, 5, -1),
      sk(18, 2, -1),
      sk(48, 3, -1),
      sk(50, 2, 1),
      sk(45, 5, 1),
      sk(27, 3, 1),
      pkor('proizv-pod', 5, 18, 10),
      pkor('proizv-pod', 7, 12, 21),
      pkor('proizv-pod', 2, 45, 10),
      pkor('proizv-pod', 7, 45, 35),
      pkor('proizv-pod', 11, 32, 22),
      pkor('proizv-pod', 13, 18, 26),
    ],
  ],
  [
    '1',
    6,
    [
      pkor('drob', 21, 14, 6),
      pkor('drob', 35, 21, 15),
      pkor('drob', 22, 33, 6),
      pkor('drob', 65, 13, 5),
      pkor('drob', 8, 192, 24),
      pkor('drob', 75, 10, 30),
    ],
  ],
  [
    '1',
    7,
    [
      mn3(5, 11, 2, 2, 22),
      mn3(7, 15, 2, 2, 30),
      mn3(4, 17, 5, 2, 34),
      mn3(4, 5, 3, 3, 15),
      mn3(10, 7, 2, 6, 42),
      mn3(5, 13, 2, 3, 39),
    ],
  ],
  [
    '1',
    8,
    [
      ks(6, 4),
      ks(5, 6),
      ks(4, 5),
      ks(9, 3),
      ks(8, 4),
      ks(3, 6),
      kk('drob', 2, 10, 160),
      kk('drob', 3, 5, 30),
      kk('drob', 4, 2, 64),
      kk('obr', 2, 3, 72),
      kk('obr', 2, 5, 160),
      kk('obr', 5, 2, 200),
    ],
  ],
  [
    '1',
    9,
    [
      rk(17, 3),
      rk(23, 2),
      rk(47, 5),
      rk(29, 4),
      rk(41, 3),
      rk(13, 2),
      rk(7, 3, true),
      rk(13, 2, true),
      rk(17, 5, true),
      rk(19, 2, true),
      rk(5, 3, true),
      rk(7, 5, true),
      kdv('minus', 19, 7),
      kdv('minus', 13, 3),
      kdv('minus', 11, 7),
      kdv('plus', 5, 9),
      kdv('plus', 17, 2),
      kdv('plus', 3, 8),
    ],
  ],
  [
    '1',
    10,
    [
      sp('plus', 2, 3),
      sp('plus', 5, 23),
      sp('plus', 6, 35),
      sp('plus', 4, 15),
      sp('plus', 7, 47),
      sp('plus', 3, 7),
    ],
  ],
  [
    '1',
    11,
    [
      sp('minus', 2, 5),
      sp('minus', 3, 10),
      sp('minus', 6, 37),
      sp('minus', 4, 17),
      sp('minus', 3, 13),
      sp('minus', 5, 27),
    ],
  ],
  [
    '1',
    12,
    [
      sb('drob', 'a', [9, 12, 18], 4),
      sb('drob', 'a', [12, 6, 14], 3),
      sb('drob', 'a', [11, 9, 18], 7),
      sb('drob', 'a', [9, 8, 12], 2),
      sb('drob', 'a', [16, -7, 8], 3),
      sb('drob', 'a', [18, -6, 10], 5),
      sb('drob', 'a', [17, -6, 9], 4),
      sb('drob', 'a', [19, -11, 5], 5),
      sb('stepen-drob', 'a', [4, 5, 18], 6),
      sb('stepen-drob', 'a', [8, 2, 11], 2),
      sb('stepen-drob', 'a', [8, 2, 13], 5),
      sb('stepen-drob', 'a', [3, 5, 11], 3),
    ],
  ],
  [
    '1',
    13,
    [
      sb('delenie', 'a', [6, 18, 20], 2),
      sb('delenie', 'a', [13, 11, 21], 4),
      sb('delenie', 'a', [7, 10, 14], 5),
      sb('delenie', 'a', [9, 12, 17], 3),
      sb('delenie', 'a', [21, -8, 11], 5),
      sb('delenie', 'a', [27, -15, 9], 3),
      sb('delenie', 'a', [25, -4, 16], 2),
      sb('delenie', 'a', [19, -8, 9], 6),
    ],
  ],
  [
    '1',
    14,
    [
      sb('umn', 'a', [-14, 9, 2], 3),
      sb('umn', 'a', [-12, 7, 2], 6),
      sb('umn', 'a', [-12, 5, 3], 4),
      sb('umn', 'a', [-15, 5, 4], 2),
      sb('umn', 'a', [-9, 2, 6], 5),
      sb('umn', 'a', [-8, 5, 2], 3),
      sb('umn', 'a', [-13, 8, 2], 2),
      sb('umn', 'a', [-10, 4, 3], 4),
    ],
  ],
  [
    '1',
    15,
    [
      sb('stepen-delenie', 'a', [3, -4, -14], 5),
      sb('stepen-delenie', 'a', [2, -6, -15], 4),
      sb('stepen-delenie', 'a', [4, -3, -17], 2),
      sb('stepen-delenie', 'a', [5, -3, -19], 3),
      sb('stepen-delenie', 'a', [2, -8, -18], 7),
      sb('stepen-delenie', 'a', [4, -4, -19], 5),
      sb('stepen-delenie', 'a', [7, -2, -16], 3),
      sb('stepen-delenie', 'a', [3, -5, -18], 2),
    ],
  ],
  [
    '1',
    16,
    [
      sb('tri', 'a', [9, 3, 7, 29], 2),
      sb('tri', 'a', [3, 8, 7, 29], 7),
      sb('tri', 'a', [5, 5, 6, 27], 2),
      sb('tri', 'a', [4, 4, 5, 18], 3),
      sb('tri', 'a', [3, 5, 6, 19], 5),
      sb('tri', 'a', [7, 3, 10, 28], 4),
      sb('tri', 'a', [3, 6, 3, 17], 3),
      sb('tri', 'a', [3, 4, 12, 21], 5),
      sd('a(b)', 'ab', [23, 5, 4, 20], 2, 'sqrt(2)'),
      sd('a(b)', 'ab', [14, 6, 2, 12], 6, 'sqrt(6)'),
      sd('a(b)', 'ab', [17, 5, 3, 15], 7, 'sqrt(7)'),
      sd('a(b)', 'ab', [21, 9, 2, 18], 5, 'sqrt(5)'),
      sd('a(b)', 'ab', [21, 6, 3, 18], 3, 'sqrt(3)'),
      sd('a(b)', 'ab', [22, 3, 6, 18], 2, 'sqrt(2)'),
      sd('a(b)', 'ab', [18, 8, 2, 16], 5, 'sqrt(5)'),
      sd('a(b)', 'ab', [14, 4, 3, 12], 3, 'sqrt(3)'),
    ],
  ],
  [
    '1',
    17,
    [
      ob(5, 5, 25, 1),
      ob(3, 5, 27, 1),
      ob(4, 4, 64, 1),
      ob(2, 7, 8, 1),
      ob(3, 7, 81, 1),
      ob(4, 5, 16, 1),
      ro('razlozhit', 4, 5, 7, 6, 5),
      ro('razlozhit', 3, 8, 4, 2, 3),
      ro('razlozhit', 4, 7, 6, 4, 5),
      ro('razlozhit', 3, 10, 6, 4, 5),
      ro('razlozhit', 3, 5, 8, 6, 7),
      ro('razlozhit', 2, 3, 7, 6, 5),
    ],
  ],
  [
    '1',
    18,
    [
      ro('sobrat', 4, 11, 8, 10, 8),
      ro('sobrat', 7, 10, 8, 6, 6),
      ro('sobrat', 3, 10, 8, 5, 5),
      ro('sobrat', 2, 12, 9, 11, 9),
      ro('sobrat', 3, 7, 13, 10, 10),
      ro('sobrat', 5, 8, 9, 11, 9),
      ro('skobka', 4, 5, 8, 6, 8),
      ro('skobka', 2, 6, 7, 5, 6),
      ro('skobka', 3, 10, 8, 6, 7),
      ro('skobka', 5, 7, 6, 4, 6),
      ro('skobka', 3, 8, 7, 7, 5),
      ro('skobka', 2, 10, 5, 2, 4),
    ],
  ],
  [
    '1',
    19,
    [
      oo('umn', 5, -7, 5, 2),
      oo('umn', 2, -7, 4, 3),
      oo('umn', 9, -6, 2, 4),
      oo('umn', 3, -8, 6, 2),
      oo('umn', 2, -9, 7, 2),
      oo('umn', 11, -5, 3, 2),
      oo('stepen-drob', 8, 3, -7, -23),
      oo('stepen-drob', 3, 7, -2, -16),
      oo('stepen-drob', 2, 9, -3, -29),
      oo('stepen-drob', 5, 2, -8, -18),
      oo('stepen-drob', 7, 7, -3, -23),
      oo('stepen-drob', 6, 2, -9, -20),
      oo('dve-drobi', 5, -8, 6),
      oo('dve-drobi', 7, -14, 13),
      oo('dve-drobi', 2, -19, 16),
      oo('dve-drobi', 8, -7, 6),
      oo('dve-drobi', 3, -10, 8),
      oo('dve-drobi', 4, -10, 9),
    ],
  ],
  [
    '1',
    20,
    [
      oo('drob', 7, -3, 13, 8),
      oo('drob', 9, -6, 15, 7),
      oo('drob', 3, -5, 15, 7),
      oo('drob', 2, -3, 19, 13),
      oo('drob', 11, -3, 12, 8),
      oo('drob', 13, -4, 16, 11),
    ],
  ],
  [
    '2',
    1,
    [
      pkor('chastnoe', 54, 6),
      pkor('chastnoe', 28, 7),
      pkor('chastnoe', 48, 3),
      pkor('chastnoe', 75, 3),
      pkor('chastnoe', 72, 2),
      pkor('chastnoe', 60, 15),
      pkor('tri-pod', 45, 60, 12),
      pkor('tri-pod', 24, 75, 8),
      pkor('tri-pod', 66, 110, 15),
      pkor('tri-pod', 42, 75, 14),
      pkor('tri-pod', 63, 80, 35),
      pkor('tri-pod', 54, 90, 15),
    ],
  ],
  [
    '2',
    2,
    [
      kp([9, 1], [5, 4]),
      kp([25, 1], [7, 2]),
      kp([9, 1], [8, 2]),
      kp([4, 1], [3, 6]),
      kp([16, 1], [3, 4]),
      kp([25, 1], [2, 6]),
      k2(3, [7, 2], [2, 4]),
      k2(7, [3, 4], [2, 2]),
      k2(11, [3, 6], [2, 2]),
      k2(2, [49, 2], [5, 4]),
      k2(17, [5, 4], [2, 2]),
      k2(13, [5, 4], [6, 2]),
      kp([2, 6], [7, 2], [10, 2]),
      kp([5, 4], [6, 2], [13, 2]),
      kp([2, 2], [5, 4], [49, 2]),
      kp([2, 6], [3, 2], [5, 2]),
      kp([3, 4], [4, 2], [2, 2]),
      kp([5, 4], [8, 2], [21, 2]),
    ],
  ],
  [
    '2',
    3,
    [
      ko('36', 'xy', 4, 10, 3, 2),
      ko('4', 'xy', 6, 4, 3, 5),
      ko('25', 'xy', 6, 4, 2, 6),
      ko('16', 'xy', 4, 6, 6, 2),
      ko('9', 'xy', 8, 6, 2, 3),
      ko('25', 'xy', 4, 4, 3, 7),
      ko('9', 'xy', 4, 6, 5, 3),
      ko('49', 'xy', 8, 4, 2, 3),
    ],
  ],
  [
    '2',
    4,
    [
      dk(25, 16, [9, 8, 5, 8], 4, 7),
      dk(16, 4, [9, 3, 5, 3], 9, 11),
      dk(4, 9, [11, 4, 7, 4], 7, 9),
      dk(25, 36, [5, 6, 5, 4], 4, 9),
      dk(16, 36, [5, 1, 1, 1], 7, 5),
      dk(4, 25, [6, 7, 2, 7], 9, 7),
      dk(36, 9, [1, 5, 1, 1], 9, 4),
      dk(25, 9, [8, 5, 4, 5], 7, 10),
    ],
  ],
  [
    '2',
    5,
    [
      ksum(5, 2),
      ksum(4, 7),
      ksum(3, 2),
      ksum(4, 5),
      ksum(5, 7),
      ksum(3, 5),
      kkv(17),
      kkv(11),
      kkv(19),
      kkv(23),
      kkv(5),
      kkv(29),
      kkr(3, 2, 5),
      kkr(5, 2, 8),
      kkr(4, 2, 7),
      kkr(6, 3, 11),
      kkr(2, 3, 5),
      kkr(5, 3, 9),
    ],
  ],
  [
    '2',
    6,
    [
      oo('skobki', 2, 2, 4, 7, 6, 6),
      oo('skobki', 3, 3, 5, 6, 8, 5),
      oo('skobki', 5, 2, 3, 4, 5, 3),
      oo('skobki', 7, 2, 4, 5, 6, 4),
      oo('skobki', 2, 2, 6, 5, 8, 4),
      oo('skobki', 3, 2, 7, 9, 9, 8),
      ob(16, 4, 8, 6),
      ob(81, 5, 27, 6),
      ob(125, 3, 25, 5),
      ob(64, 2, 16, 3),
      ob(27, 3, 9, 4),
      ob(8, 3, 4, 5),
      oo('drob', 2, -7, -8, -16),
      oo('drob', 9, -5, -8, -15),
      oo('drob', 3, -4, -8, -14),
      oo('drob', 7, -3, -8, -13),
      oo('drob', 11, -5, -13, -19),
      oo('drob', 5, -3, -9, -14),
    ],
  ],
  [
    '3',
    1,
    [
      kmin(2, 3, 1),
      kmin(3, 5, 9),
      kmin(7, 2, 10),
      kmin(3, 6, 8),
      kmin(5, 2, 7),
      kmin(6, 5, 18),
      kplus(64, '6.4'),
      kplus(25, '2.5'),
      kplus(16, '1.6'),
      kplus(49, '4.9'),
      kplus(36, '3.6'),
      kplus(81, '8.1'),
      pkor('dva', '0.9', 40),
      pkor('dva', '0.7', 70),
      pkor('dva', '4.5', 50),
      pkor('dva', '3.2', 20),
      pkor('dva', '1.8', 80),
      pkor('dva', '2.7', 30),
      mnd(5, 6, 48, 3),
      mnd(4, 7, 28, 7),
      mnd(5, 8, 32, 2),
      mnd(7, 9, 27, 3),
      mnd(3, 4, 32, 8),
      mnd(2, 5, 45, 5),
    ],
  ],
  [
    '3',
    2,
    [
      ko('0.04', 'ab', 4, 6, 10, 3),
      ko('0.25', 'pq', 4, 4, 8, 3),
      ko('0.01', 'cd', 8, 4, 3, 2),
      ko('0.09', 'ab', 6, 2, 2, 12),
      ko('0.16', 'xy', 2, 6, 4, 5),
      ko('0.36', 'pq', 8, 2, 2, 15),
      mi([P, 6], [M, 2], 10, false),
      mi([M, 3], [M, 1], 7, false),
      mi([M, 2], [P, 4], 5, false),
      mi([M, 7], [M, 5], 2, false),
      mi([P, 2], [M, 2], 12, false),
      mi([M, 5], [M, 3], 3, false),
    ],
  ],
  [
    '3',
    3,
    [
      dkf(9, 8, 12, 'ab', 11, 8),
      dkf(15, 16, 10, 'xy', 13, 3),
      dkf(25, 12, 15, 'ab', 6, 7),
      dkf(6, 21, 14, 'xy', 3, 10),
      dkf(49, 9, 21, 'ab', 4, 15),
      dkf(12, 25, 20, 'xy', 6, 12),
    ],
  ],
  [
    '3',
    4,
    [
      kd(16, 'a', 18, 14, 3),
      kd(100, 'b', 21, 15, 4, true),
      kd(81, 'x', 18, 20, 18),
      kd(25, 'y', 22, 14, 2, true),
      kd(144, 'p', 20, 16, 2),
      kd(64, 'q', 19, 15, 6, true),
    ],
  ],
  [
    '3',
    5,
    [
      oo('drob', 8, -6, -7, -15),
      oo('drob', 5, -3, -9, -11),
      oo('drob', 9, -5, -4, -10),
      oo('drob', 4, -2, -7, -9),
      oo('drob', 2, -7, -6, -12),
      oo('drob', 3, -7, -6, -16),
    ],
  ],
  [
    '3',
    6,
    [
      sb('umn', 'a', [-11, 5, 2], 5),
      sb('umn', 'b', [16, 3, -5], 7),
      sb('umn', 'c', [-4, 3, 2], 9),
      sb('umn', 'd', [4, 2, -3], 2),
      sb('umn', 'm', [-10, 4, 2], 10),
      sb('umn', 'n', [10, -4, 2], 6),
      sb('stepen-drob', 'x', [4, -6, -28], 3),
      sb('stepen-drob', 'y', [4, -5, -19], 10),
      sb('stepen-drob', 'a', [-2, -3, -1], 2),
      sb('stepen-drob', 'b', [3, -4, -11], 5),
      sb('stepen-drob', 'p', [-2, -1, -3], 2),
      sb('stepen-drob', 'q', [-4, 5, -22], 8),
    ],
  ],
  [
    '3',
    7,
    [
      sb('drob', 'a', [12, 13, 20], 2),
      sb('drob', 'x', [9, 18, 28], 20),
      sb('drob', 'y', [17, 4, 19], 13),
      sb('drob', 'b', [14, 8, 21], 17),
      sb('drob', 'd', [16, 10, 28], 10),
      sb('drob', 'c', [8, 12, 16], 3),
    ],
  ],
  [
    '3',
    8,
    [
      sb('tri', 'x', [2, 4, 5, 7], 2, false),
      sb('tri', 'y', [5, 7, 2, 36], 7, false),
      sb('tri', 'a', [4, 5, 7, 29], 5, false),
      sb('tri', 'b', [2, 7, 3, 18], 4, false),
      sb('tri', 'c', [6, 3, 4, 20], 9, false),
      sb('tri', 'z', [2, 6, 4, 19], 10, false),
      sd('a(b)', 'mn', [15, 6, 3, 17], 5, 15, false),
      sd('a(b)', 'xy', [14, 3, 5, 13], 10, 7, false),
      sd('a(b)', 'ab', [16, 7, 3, 18], 2, 6, false),
      sd('(a)b', 'pq', [3, 9, 24, 23], 2, 4, false),
      sd('(a)b', 'cd', [5, 4, 16, 19], 20, 10, false),
      sd('(a)b', 'zt', [4, 7, 29, 26], 10, 3, false),
    ],
  ],
];

/* Число задач по каждому заданию — как на страницах тренажёра. */
const SKOLKO = {
  '1:1': 16,
  '1:2': 8,
  '1:3': 8,
  '1:4': 16,
  '1:5': 12,
  '1:6': 6,
  '1:7': 6,
  '1:8': 12,
  '1:9': 18,
  '1:10': 6,
  '1:11': 6,
  '1:12': 12,
  '1:13': 8,
  '1:14': 8,
  '1:15': 8,
  '1:16': 16,
  '1:17': 12,
  '1:18': 12,
  '1:19': 18,
  '1:20': 6,
  '2:1': 12,
  '2:2': 18,
  '2:3': 8,
  '2:4': 8,
  '2:5': 18,
  '2:6': 18,
  '3:1': 24,
  '3:2': 12,
  '3:3': 6,
  '3:4': 6,
  '3:5': 6,
  '3:6': 12,
  '3:7': 6,
  '3:8': 12,
};
let sverenoTren = 0;
const tipyTren = new Set();
for (const [blok, zad, spisok] of TREN) {
  check(
    spisok.length === SKOLKO[`${blok}:${zad}`],
    `тренажёр, блок ${blok}, задание ${zad}: задач ${spisok.length}, в задачнике ${SKOLKO[`${blok}:${zad}`]}`,
  );
  spisok.forEach((p, i) => {
    const gde = `тренажёр, блок ${blok}, задание ${zad}, № ${i + 1}`;
    let z;
    try {
      z = reshit(p);
    } catch (e) {
      check(false, `${gde}: решатель упал — ${e.message}`);
      return;
    }
    proverkaZadachi(z, gde);
    tipyTren.add(p.tip);
    sverenoTren += 1;
  });
}
check(sverenoTren === 380, `тренажёр: сверено ${sverenoTren} задач, в задачнике 380`);
for (const t of TIPY) check(tipyTren.has(t.id), `тип ${t.id} не встретился в тренажёре задачника`);

/* ── 3. Генератор ──────────────────────────────────────────────── */
const ZYOREN = 1500;
let sgenerirovano = 0;
const unikalnye = new Map();
for (const t of TIPY) {
  const zapisi = new Set();
  for (let zerno = 1; zerno <= ZYOREN; zerno += 1) {
    let z;
    try {
      z = G.variant((zerno * 2654435761) % 4294967291, t.id);
    } catch (e) {
      check(false, `${t.id}, зерно ${zerno}: ${e.message}`);
      continue;
    }
    check(z.tip === t.id, `${t.id}, зерно ${zerno}: выпал тип ${z.tip}`);
    proverkaZadachi(z, `${t.id}, зерно ${zerno}`, { strogo: true });
    zapisi.add(`${z.zapis} ${JSON.stringify(z.pri)}`);
    sgenerirovano += 1;
  }
  unikalnye.set(t.id, zapisi.size);
  /* У узких типов (скобка на корень, сопряжённые) наборов немного —
     как и в задачнике; главное, чтобы задачи не повторялись подряд. */
  check(zapisi.size >= 25, `${t.id}: различных задач всего ${zapisi.size}`);
}

/* Одно зерно — одна задача; «все типы» выдаёт каждый тип. */
for (const t of TIPY) {
  check(
    JSON.stringify(G.variant(1, t.id).zapis) === JSON.stringify(G.variant(1, t.id).zapis),
    `${t.id}: зерно 1 не повторяется`,
  );
}
const vypali = new Set();
for (let zerno = 1; zerno <= 3000; zerno += 1) vypali.add(G.variant(zerno).tip);
for (const t of TIPY) check(vypali.has(t.id), `в «Все типы» не выпал ${t.id}`);

/* Формы внутри типов: каждая выпадает. */
const formy = new Map();
for (const t of TIPY) {
  for (let zerno = 1; zerno <= 600; zerno += 1) {
    const p = G.variant(zerno + 777, t.id).p;
    const f = `${t.id}:${p.forma ?? ''}${p.vZnam ? ':vZnam' : ''}`;
    formy.set(f, (formy.get(f) ?? 0) + 1);
  }
}
const NUZHNYE_FORMY = [
  'drob-korney:koef',
  'drob-korney:stepeni',
  'proizvedenie-korney:chastnoe',
  'proizvedenie-korney:proizv-pod',
  'proizvedenie-korney:tri-pod',
  'proizvedenie-korney:drob',
  'proizvedenie-korney:dva',
  'mnozhiteli:tri',
  'mnozhiteli:drob',
  'koren-iz-stepeni:stepen',
  'koren-iz-stepeni:proizv',
  'koren-iz-stepeni:dva-kornya',
  'kvadrat-kornya:drob',
  'kvadrat-kornya:obr',
  'kvadrat-kornya:minus',
  'kvadrat-kornya:plus',
  'kvadrat-dvuchlena:minus',
  'kvadrat-dvuchlena:plus',
  'kvadrat-dvuchlena:summa',
  'koren-iz-kvadrata:chislo',
  'koren-iz-kvadrata:koren',
  'sopryazhennye:plus',
  'sopryazhennye:minus',
  'stepen-bukvy:drob',
  'stepen-bukvy:delenie',
  'stepen-bukvy:stepen-drob',
  'stepen-bukvy:umn',
  'stepen-bukvy:stepen-delenie',
  'stepen-bukvy:tri',
  'stepen-dvuh-bukv:a(b)',
  'stepen-dvuh-bukv:(a)b',
  'odno-osnovanie:umn',
  'odno-osnovanie:stepen-drob',
  'odno-osnovanie:dve-drobi',
  'odno-osnovanie:drob',
  'odno-osnovanie:skobki',
  'raznye-osnovaniya:razlozhit',
  'raznye-osnovaniya:sobrat',
  'raznye-osnovaniya:skobka',
  'koren-drobi::vZnam',
];
for (const f of NUZHNYE_FORMY) check((formy.get(f) ?? 0) > 0, `форма ${f} ни разу не выпала`);

if (failures.length > 0) {
  console.error(`Задание 8 ОГЭ: расхождений ${failures.length} из ${checks}:`);
  for (const f of failures.slice(0, 40)) console.error(`  ✗ ${f}`);
  process.exit(1);
}
console.log(
  `Задание 8 ОГЭ: типов ${TIPY.length}, примеров задачника ${PRIMERY.length}/62, задач тренажёра ${sverenoTren}/380, сгенерировано ${sgenerirovano} (по ${ZYOREN} на тип), проверок ${checks} — расхождений нет.`,
);
