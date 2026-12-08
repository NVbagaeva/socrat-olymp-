/**
 * ОГЭ, задание 6 «Дроби и степени»: задачи и их разборы.
 *
 * Каждый тип задачника (tipy.ts) — функция-конструктор: по данным
 * (дроби, десятичные записи, показатели) она собирает условие в TeX,
 * ключ ответа и разбор по действиям — так, как решает автор задачника в
 * «примерах решений»: общий знаменатель, сокращение крест-накрест,
 * перевод в десятичную дробь через знаменатель 10, 100, 1000.
 *
 * Ответ всегда вычисляется из данных точной арифметикой (drob.ts), а
 * не вписывается руками. Разбор на странице собран этими же
 * функциями по числам задачника, тренажёр — генераторами ниже
 * (generatory.ts): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import * as D from './drob';
import type { Q } from './drob';
import { cep, dc, dcs, dcSk, f, fr, frQ, poyasnenie, sk, st, vSkobkah, zacherk } from './zapis';
import type { KodTipa } from './tipy';

export interface Zadacha {
  tip: KodTipa;
  /** Формулировка задания; формулы — в долларах. */
  tekst: string;
  /** Выражение отдельной строкой (TeX без долларов); null — оно внутри текста. */
  vyrazhenie: string | null;
  klyuch: Klyuch;
  /** Разбор по действиям; формулы — в долларах. */
  reshenie: string[];
  /** Ответ для показа в разборе: «$-0{,}68$». */
  otvet: string;
}

/** Обыкновенная дробь задачника: [числитель, знаменатель]. */
export type Para = readonly [number, number];

/** Смешанное число: cel целых и c/z; cel = 0 — обычная дробь. */
export interface Chast {
  cel: number;
  c: number;
  z: number;
}

export type Znak = '+' | '-';

const NAYDITE = 'Найдите значение выражения';

/* ── Запись ───────────────────────────────────────────────────── */

const frP = (p: Para) => fr(p[0], p[1]);
const qP = (p: Para) => D.q(p[0], p[1]);

/** Смешанное число в TeX: 2\frac{3}{17}, \frac{3}{8}, 5. */
export function chastTex(t: Chast): string {
  if (t.c === 0) return `${t.cel}`;
  return t.cel === 0 ? fr(t.c, t.z) : `${t.cel}${fr(t.c, t.z)}`;
}
export const chastQ = (t: Chast) => D.q(t.cel * t.z + t.c, t.z);
const smeshannoe = (t: Chast) => t.cel > 0 && t.c > 0;

/** Смешанное число — неправильной дробью: 2\frac{3}{17} → \frac{37}{17}. */
const nepravilnaya = (t: Chast) => (smeshannoe(t) ? frQ(chastQ(t)) : chastTex(t));

const ZNAK_TEX: Record<'+' | '-' | '·' | ':', string> = {
  '+': '+',
  '-': '-',
  '·': '\\cdot',
  ':': ':',
};

/** Шаг разбора: слова и цепочка равенств. */
const shag = (slova: string, zvenya: readonly string[]) => `${slova} ${cep(zvenya)}.`;

/** «2 знака», «1 знак», «5 знаков». */
function znakov(n: number): string {
  const d = n % 100;
  const e = n % 10;
  const slovo =
    d >= 11 && d <= 14 ? 'знаков' : e === 1 ? 'знак' : e >= 2 && e <= 4 ? 'знака' : 'знаков';
  return `${n} ${slovo}`;
}

function gotovo(
  tip: KodTipa,
  tekst: string,
  vyrazhenie: string | null,
  itog: Q,
  reshenie: string[],
): Zadacha {
  return {
    tip,
    tekst,
    vyrazhenie,
    klyuch: { tip: 'chislo', otvet: D.zapis(itog) },
    reshenie,
    otvet: `$${dc(itog)}$`,
  };
}

/* ── Выкладки ─────────────────────────────────────────────────── */

interface Vykladka {
  /** Звенья цепочки после исходного выражения. */
  zvenya: string[];
  itog: Q;
}

/**
 * Дробь c/z и её сокращение по-школьному: числитель и знаменатель
 * зачёркнуты, новые значения — над и под ними, словами — на что
 * сокращаем, потом чистая дробь. Несократимая — одно звено.
 */
function sokrashchenie(c: bigint, z: bigint): string[] {
  const g = D.nodB(c, z);
  if (g <= 1n) return [frQ(D.q(c, z))];
  const minus = c < 0n ? '-' : '';
  const a = c < 0n ? -c : c;
  return [
    `${minus}\\frac{${zacherk(a, a / g, true)}}{${zacherk(z, z / g, false)}}`,
    poyasnenie(`сокращаем на ${g}`),
    frQ(D.q(c, z)),
  ];
}

/**
 * a ± b через общий знаменатель (a, b ≥ 0): «\frac{20}{100} +
 * \frac{15}{100} = \frac{35}{100}», затем сокращение.
 */
function slozhenie(a: Q, znak: Znak, b: Q): Vykladka {
  const itog = znak === '+' ? D.plyus(a, b) : D.minus(a, b);
  const L = (a.z / D.nodB(a.z, b.z)) * b.z;
  if (L === 1n) return { zvenya: [`${itog.c}`], itog };
  const ca = a.c * (L / a.z);
  const cb = b.c * (L / b.z);
  const zvenya: string[] = [];
  if (L !== a.z || L !== b.z) zvenya.push(`${fr(ca, L)} ${znak} ${fr(cb, L)}`);
  const r = znak === '+' ? ca + cb : ca - cb;
  zvenya.push(...sokrashchenie(r, L));
  return { zvenya, itog };
}

/** Общий знаменатель двух дробей — для слов шага. */
const obshchiy = (a: Q, b: Q) => (a.z / D.nodB(a.z, b.z)) * b.z;

/** Произведение множителей через точку: «2 \cdot 42». */
const proizv = (xs: readonly bigint[]) => xs.join(' \\cdot ');

/**
 * a · b: числители и знаменатели перемножаем, сокращаем крест-накрест
 * («\frac{2 \cdot 42}{7 \cdot 5} = \frac{2 \cdot 6}{1 \cdot 5}»), знак —
 * впереди.
 */
function umnozhenie(a: Q, b: Q): Vykladka {
  const itog = D.umn(a, b);
  const minus = D.otric(a) !== D.otric(b) && !D.nol(itog) ? '-' : '';
  const A = D.modulQ(a);
  const B = D.modulQ(b);
  const g1 = D.nodB(A.c, B.z);
  const g2 = D.nodB(B.c, A.z);
  /* Множитель со зачёркиванием, если он сокращается. */
  const m = (x: bigint, g: bigint, verh: boolean) => (g > 1n ? zacherk(x, x / g, verh) : `${x}`);
  /* Знаменатель 1 у целого множителя не пишем. */
  const zapis = (ac: string, bc: string, az: string, bz: string) => {
    const niz = [...(A.z === 1n ? [] : [az]), ...(B.z === 1n ? [] : [bz])];
    const verh = `${ac} \\cdot ${bc}`;
    return niz.length === 0
      ? `${minus}${verh}`
      : `${minus}\\frac{${verh}}{${niz.join(' \\cdot ')}}`;
  };
  const zvenya: string[] = [];
  if (g1 > 1n || g2 > 1n) {
    zvenya.push(zapis(m(A.c, g1, true), m(B.c, g2, true), m(A.z, g2, false), m(B.z, g1, false)));
    const pary = [
      ...(g1 > 1n ? [`${A.c} и ${B.z} на ${g1}`] : []),
      ...(g2 > 1n ? [`${B.c} и ${A.z} на ${g2}`] : []),
    ];
    zvenya.push(poyasnenie(`сокращаем ${pary.join(', ')}`));
  } else {
    zvenya.push(zapis(`${A.c}`, `${B.c}`, `${A.z}`, `${B.z}`));
  }
  zvenya.push(frQ(itog));
  return { zvenya, itog };
}

/** a : b — умножение на перевёрнутую дробь; первое звено — «a · 1/b». */
function delenie(a: Q, b: Q): Vykladka {
  const obr = D.obratnaya(b);
  const u = umnozhenie(a, obr);
  const minus = D.otric(u.itog) ? '-' : '';
  const pervoe = `${minus}${frQ(D.modulQ(a))} \\cdot ${frQ(D.modulQ(obr))}`;
  return { zvenya: [pervoe, ...u.zvenya], itog: u.itog };
}

/** Перевод в десятичную дробь через знаменатель 10ⁿ: \frac{12}{5} = \frac{24}{10} = 2{,}4. */
function vDesyatichnuyu(x: Q): string[] {
  if (D.celoe(x)) return [];
  const n = D.znakov(x);
  if (n === null) throw new Error('Бесконечная десятичная дробь');
  const m = 10n ** BigInt(n);
  return m === x.z ? [dc(x)] : [fr(x.c * (m / x.z), m), dc(x)];
}

/** Шаг «Переводим в десятичную дробь», если результат не целый. */
function shagDesyat(x: Q): string[] {
  return D.celoe(x) ? [] : [shag('Переводим в десятичную дробь:', [frQ(x), ...vDesyatichnuyu(x)])];
}

/** Шаг «Смешанные числа — неправильными дробями», если они есть. */
function shagSmeshannye(chasti: readonly Chast[]): string[] {
  const s = chasti.filter(smeshannoe);
  if (s.length === 0) return [];
  const spisok = s.map((t) => f(`${chastTex(t)} = ${frQ(chastQ(t))}`)).join(', ');
  return [
    `Смешанные числа записываем неправильными дробями: целую часть умножаем на знаменатель и прибавляем числитель — ${spisok}.`,
  ];
}

/* ── 1. Одно действие с дробями (блок 1, задание 1) ──────────── */

export type Deystvie = '+' | '-' | '·' | ':';

export function deystvie(a: Para, op: Deystvie, b: Para): Zadacha {
  const A = qP(a);
  const B = qP(b);
  const vyr = `${frP(a)} ${ZNAK_TEX[op]} ${frP(b)}`;
  const shagi: string[] = [];
  let itog: Q;
  if (op === '·') {
    const u = umnozhenie(A, B);
    itog = u.itog;
    shagi.push(
      shag('Умножаем числитель на числитель, знаменатель на знаменатель и сокращаем:', [
        vyr,
        ...u.zvenya,
      ]),
    );
  } else if (op === ':') {
    const d = delenie(A, B);
    itog = d.itog;
    shagi.push(
      shag('Деление на дробь заменяем умножением на перевёрнутую дробь:', [vyr, d.zvenya[0]!]),
    );
    shagi.push(shag('Перемножаем и сокращаем:', d.zvenya));
  } else {
    const s = slozhenie(A, op, B);
    itog = s.itog;
    shagi.push(shag(`Приводим к общему знаменателю ${obshchiy(A, B)}:`, [vyr, ...s.zvenya]));
  }
  return gotovo('deystvie', NAYDITE, vyr, itog, [...shagi, ...shagDesyat(itog)]);
}

/* ── 2. Скобка, умноженная на число (блок 2, задание 1) ──────── */

export function skobkaMnozhitel(a: Para, op: Znak, b: Para, m: Para | number): Zadacha {
  const A = qP(a);
  const B = qP(b);
  const M = typeof m === 'number' ? D.q(m) : qP(m);
  const mTex = typeof m === 'number' ? `${m}` : frP(m);
  const vnutri = `${frP(a)} ${op} ${frP(b)}`;
  const vyr = `${sk(vnutri)} \\cdot ${mTex}`;
  const s = slozhenie(A, op, B);
  const u = umnozhenie(s.itog, M);
  return gotovo('skobka-mnozhitel', NAYDITE, vyr, u.itog, [
    shag(`Действие в скобках, общий знаменатель ${obshchiy(A, B)}:`, [vnutri, ...s.zvenya]),
    shag('Умножаем и сокращаем:', [`${frQ(s.itog)} \\cdot ${mTex}`, ...u.zvenya]),
    ...shagDesyat(u.itog),
  ]);
}

/* ── 3, 4. Скобки со смешанными числами (блок 2, задание 2;
   блок 3, задание 1) ──────────────────────────────────────────── */

function skobkaShag(t1: Chast, op: Znak, t2: Chast): { tekst: string; s: Vykladka } {
  const a = chastQ(t1);
  const b = chastQ(t2);
  const s = slozhenie(a, op, b);
  const vnutri = `${nepravilnaya(t1)} ${op} ${nepravilnaya(t2)}`;
  return {
    tekst: shag(`Действие в скобках, общий знаменатель ${obshchiy(a, b)}:`, [vnutri, ...s.zvenya]),
    s,
  };
}

/** (t1 ± t2) · n. */
export function skobkaNaChislo(t1: Chast, op: Znak, t2: Chast, n: number): Zadacha {
  const vyr = `${sk(`${chastTex(t1)} ${op} ${chastTex(t2)}`)} \\cdot ${n}`;
  const { tekst, s } = skobkaShag(t1, op, t2);
  const u = umnozhenie(s.itog, D.q(n));
  return gotovo('smeshannye', NAYDITE, vyr, u.itog, [
    ...shagSmeshannye([t1, t2]),
    tekst,
    shag('Умножаем и сокращаем:', [`${frQ(s.itog)} \\cdot ${n}`, ...u.zvenya]),
    ...shagDesyat(u.itog),
  ]);
}

/** t0 : (t1 ± t2). */
export function chisloNaSkobku(t0: Chast, t1: Chast, op: Znak, t2: Chast): Zadacha {
  const vyr = `${chastTex(t0)} : ${sk(`${chastTex(t1)} ${op} ${chastTex(t2)}`)}`;
  const { tekst, s } = skobkaShag(t1, op, t2);
  const d = delenie(chastQ(t0), s.itog);
  return gotovo('smeshannye', NAYDITE, vyr, d.itog, [
    ...shagSmeshannye([t0, t1, t2]),
    tekst,
    shag('Делим — умножаем на перевёрнутую дробь и сокращаем:', [
      `${nepravilnaya(t0)} : ${vSkobkah(frQ(s.itog))}`,
      ...d.zvenya,
    ]),
    ...shagDesyat(d.itog),
  ]);
}

/** (t1 ± t2) : 1/n. */
export function skobkaNaDrob(t1: Chast, op: Znak, t2: Chast, n: number): Zadacha {
  const delitel = fr(1, n);
  const vyr = `${sk(`${chastTex(t1)} ${op} ${chastTex(t2)}`)} : ${delitel}`;
  const { tekst, s } = skobkaShag(t1, op, t2);
  const d = delenie(s.itog, D.q(1, n));
  return gotovo('delenie-na-drob', NAYDITE, vyr, d.itog, [
    ...shagSmeshannye([t1, t2]),
    tekst,
    shag(`Разделить на ${f(delitel)} — значит умножить на ${n}:`, [
      `${frQ(s.itog)} : ${delitel}`,
      ...d.zvenya,
    ]),
    ...shagDesyat(d.itog),
  ]);
}

/* ── 5. Квадрат дроби (блок 2, задание 4.3) ──────────────────── */

export function kvadratDrobi(k: number, n: number, m: number): Zadacha {
  const drob = fr(1, n);
  const vyr = `${k} \\cdot ${st(sk(drob), 2)} - ${m} \\cdot ${drob}`;
  const A = D.q(k, n * n);
  const B = D.q(m, n);
  const s = slozhenie(A, '-', B);
  return gotovo('kvadrat-drobi', NAYDITE, vyr, s.itog, [
    shag('В квадрат возводим и числитель, и знаменатель:', [st(sk(drob), 2), fr(1, n * n)]),
    shag('Умножаем на числа и сокращаем:', [
      `${k} \\cdot ${fr(1, n * n)} - ${m} \\cdot ${drob}`,
      ...kvadratSokr(k, n * n, m, n),
    ]),
    shag('Вычитаем:', [`${frQ(A)} - ${frQ(B)}`, ...s.zvenya]),
    ...shagDesyat(s.itog),
  ]);
}

/** k/z1 − m/z2 с сокращением обеих дробей, если они сокращаются. */
function kvadratSokr(k: number, z1: number, m: number, z2: number): string[] {
  const g1 = D.nod(k, z1);
  const g2 = D.nod(m, z2);
  const prosto = `${fr(k, z1)} - ${fr(m, z2)}`;
  if (g1 === 1 && g2 === 1) return [prosto];
  const drob = (c: number, z: number, g: number) =>
    g > 1 ? `\\frac{${zacherk(c, c / g, true)}}{${zacherk(z, z / g, false)}}` : fr(c, z);
  const na = [...(g1 > 1 ? [`первую дробь на ${g1}`] : []), ...(g2 > 1 ? [`вторую на ${g2}`] : [])];
  return [
    `${drob(k, z1, g1)} - ${drob(m, z2, g2)}`,
    poyasnenie(`сокращаем ${na.join(', ')}`),
    `${frQ(D.q(k, z1))} - ${frQ(D.q(m, z2))}`,
  ];
}

/* ── 6. Единица, делённая на сумму дробей (блок 1, задание 4) ── */

export function edinicaNaSummu(a: number, op: Znak, b: number): Zadacha {
  const niz = `${fr(1, a)} ${op} ${fr(1, b)}`;
  const vyr = `\\frac{1}{${niz}}`;
  const A = D.q(1, a);
  const B = D.q(1, b);
  const s = slozhenie(A, op, B);
  const itog = D.obratnaya(s.itog);
  return gotovo('edinica-na-summu', NAYDITE, vyr, itog, [
    shag(`Сначала знаменатель, общий знаменатель дробей — ${obshchiy(A, B)}:`, [niz, ...s.zvenya]),
    shag('Единица, делённая на дробь, — это перевёрнутая дробь:', [
      `1 : ${frQ(s.itog)}`,
      frQ(itog),
      ...vDesyatichnuyu(itog),
    ]),
  ]);
}

/* ── 7. Дробь из дробей (блок 3, задание 1.3) ────────────────── */

export function drobDrobey(a: number, op: Znak, b: number, k: number, c: number): Zadacha {
  const verh = `${fr(1, a)} ${op} ${fr(1, b)}`;
  const niz = fr(k, c);
  const vyr = `\\frac{${verh}}{${niz}}`;
  const A = D.q(1, a);
  const B = D.q(1, b);
  const s = slozhenie(A, op, B);
  const d = delenie(s.itog, D.q(k, c));
  return gotovo('drob-drobey', NAYDITE, vyr, d.itog, [
    shag('Главная дробная черта — это деление:', [vyr, `${sk(verh)} : ${niz}`]),
    shag(`Действие в скобках, общий знаменатель ${obshchiy(A, B)}:`, [verh, ...s.zvenya]),
    shag('Делим — умножаем на перевёрнутую дробь:', [`${frQ(s.itog)} : ${niz}`, ...d.zvenya]),
    ...shagDesyat(d.itog),
  ]);
}

/* ── 8. Десятичная дробь над 1 ± 1/n (блок 2, задание 4.1–2) ── */

export function drobSEdinicey(x: string, op: Znak, n: number): Zadacha {
  const niz = `1 ${op} ${fr(1, n)}`;
  const vyr = `\\frac{${dcs(x)}}{${niz}}`;
  const X = D.desyat(x);
  const s = slozhenie(D.q(1), op, D.q(1, n));
  const d = delenie(X, s.itog);
  const znakovX = D.znakov(X) ?? 0;
  const m = 10n ** BigInt(znakovX);
  const zapisX = [dcs(x), ...(m > 1n ? sokrashchenie(X.c * (m / X.z), m) : [frQ(X)])];
  return gotovo('drob-s-edinicey', NAYDITE, vyr, d.itog, [
    shag('Сначала знаменатель: единицу записываем дробью с тем же знаменателем:', [
      niz,
      ...s.zvenya,
    ]),
    shag('Десятичную дробь записываем обыкновенной:', zapisX),
    shag('Делим — умножаем на перевёрнутую дробь:', [`${frQ(X)} : ${frQ(s.itog)}`, ...d.zvenya]),
    ...shagDesyat(d.itog),
  ]);
}

/* ── 9. Дробная черта с десятичными (блок 2, задание 3) ──────── */

/** Числитель или знаменатель: число или «a ± b», «a · b». */
export type Etazh = string | readonly [string, '+' | '-' | '·', string];

const etazhTex = (e: Etazh) =>
  typeof e === 'string' ? dcs(e) : `${dcs(e[0])} ${ZNAK_TEX[e[1]]} ${dcs(e[2])}`;

function etazhQ(e: Etazh): Q {
  if (typeof e === 'string') return D.desyat(e);
  const a = D.desyat(e[0]);
  const b = D.desyat(e[2]);
  return e[1] === '+' ? D.plyus(a, b) : e[1] === '-' ? D.minus(a, b) : D.umn(a, b);
}

/** Множитель 10ⁿ, после которого обе десятичные дроби — целые. */
function bezZapyatoy(a: Q, b: Q): bigint {
  const n = Math.max(D.znakov(a) ?? 0, D.znakov(b) ?? 0);
  return 10n ** BigInt(n);
}

export function desyatichnayaDrob(verh: Etazh, niz: Etazh): Zadacha {
  const vyr = `\\frac{${etazhTex(verh)}}{${etazhTex(niz)}}`;
  const V = etazhQ(verh);
  const N = etazhQ(niz);
  const itog = D.del(V, N);
  const shagi: string[] = [];
  if (typeof verh !== 'string') shagi.push(shag('Числитель:', [etazhTex(verh), dc(V)]));
  if (typeof niz !== 'string') shagi.push(shag('Знаменатель:', [etazhTex(niz), dc(N)]));
  const m = bezZapyatoy(V, N);
  const minus = D.otric(itog) ? '-' : '';
  const vc = D.modulQ(V);
  const nc = D.modulQ(N);
  const celye = [vc.c * (m / vc.z), nc.c * (m / nc.z)] as const;
  const zvenya = [
    `\\frac{${dc(V)}}{${dc(N)}}`,
    ...(m > 1n && D.nodB(celye[0], celye[1]) === 1n
      ? [`${minus}\\frac{${celye[0]}}{${celye[1]}}`]
      : []),
    ...sokrashchenie(minus === '' ? celye[0] : -celye[0], celye[1]),
    ...vDesyatichnuyu(itog),
  ];
  shagi.push(
    shag(
      m > 1n
        ? `Умножаем числитель и знаменатель на ${m}, чтобы делить целые числа, и сокращаем:`
        : 'Делим и сокращаем:',
      zvenya,
    ),
  );
  return gotovo('desyatichnaya-drob', NAYDITE, vyr, itog, shagi);
}

/* ── 10. Одно действие с десятичными (блок 1, задание 2) ─────── */

export type DeystvieDes = '+' | '-' | '·' | '/';

export function desyatichnye(a: string, op: DeystvieDes, b: string): Zadacha {
  const A = D.desyat(a);
  const B = D.desyat(b);
  const vyr = op === '/' ? `\\frac{${dcs(a)}}{${dcs(b)}}` : `${dcs(a)} ${ZNAK_TEX[op]} ${dcs(b)}`;
  let itog: Q;
  const shagi: string[] = [];
  if (op === '+') {
    itog = D.plyus(A, B);
    shagi.push(shag('Складываем столбиком, запятая под запятой:', [vyr, dc(itog)]));
  } else if (op === '-') {
    itog = D.minus(A, B);
    shagi.push(
      D.otric(itog)
        ? shag(
            'Вычитаемое больше уменьшаемого: из большего числа вычитаем меньшее и ставим минус:',
            [vyr, `-${sk(`${dcs(b)} - ${dcs(a)}`)}`, dc(itog)],
          )
        : shag('Вычитаем столбиком, запятая под запятой:', [vyr, dc(itog)]),
    );
  } else if (op === '·') {
    itog = D.umn(A, B);
    const za = D.znakov(A) ?? 0;
    const zb = D.znakov(B) ?? 0;
    const ca = A.c * (10n ** BigInt(za) / A.z);
    const cb = B.c * (10n ** BigInt(zb) / B.z);
    shagi.push(shag('Умножаем, не обращая внимания на запятые:', [proizv([ca, cb]), `${ca * cb}`]));
    shagi.push(
      shag(
        `В множителях вместе ${znakov(za + zb)} после запятой — столько же отделяем запятой справа в произведении:`,
        [vyr, dc(itog)],
      ),
    );
  } else {
    itog = D.del(A, B);
    const m = bezZapyatoy(A, B);
    shagi.push(
      shag(`Умножаем числитель и знаменатель на ${m}:`, [
        vyr,
        ...sokrashchenie(A.c * (m / A.z), B.c * (m / B.z)),
        ...vDesyatichnuyu(itog),
      ]),
    );
  }
  return gotovo('desyatichnye', NAYDITE, vyr, itog, shagi);
}

/* ── 11. Сначала умножение (блок 3, задание 2.1) ─────────────── */

export function poryadok(a: string, op: Znak, b: string, c: string): Zadacha {
  const vyr = `${dcs(a)} ${op} ${dcs(b)} \\cdot ${dcs(c)}`;
  const P = D.umn(D.desyat(b), D.desyat(c));
  const itog = op === '+' ? D.plyus(D.desyat(a), P) : D.minus(D.desyat(a), P);
  return gotovo('poryadok', NAYDITE, vyr, itog, [
    shag('Сначала умножение:', [`${dcs(b)} \\cdot ${dcs(c)}`, dc(P)]),
    shag(op === '+' ? 'Потом сложение:' : 'Потом вычитание:', [
      `${dcs(a)} ${op} ${dc(P)}`,
      dc(itog),
    ]),
  ]);
}

/* ── 12. Отрицательные множители (блок 2, задание 5.1) ───────── */

/**
 * forma 1: −a · (−b) − c (задачник: −3 · (−7,1) − 2,8);
 * forma 2: c − a · (−b) (тренажёр: 7,6 − 8 · (−5,2)).
 */
export function otricatelnye(forma: 1 | 2, a: number, b: string, c: string): Zadacha {
  const P = D.umn(D.q(a), D.desyat(b));
  const C = D.desyat(c);
  if (forma === 1) {
    const vyr = `-${a} \\cdot (-${dcs(b)}) - ${dcs(c)}`;
    const itog = D.minus(P, C);
    return gotovo('otricatelnye', NAYDITE, vyr, itog, [
      shag('Минус на минус даёт плюс:', [`-${a} \\cdot (-${dcs(b)})`, dc(P)]),
      shag('Вычитаем:', [`${dc(P)} - ${dcs(c)}`, dc(itog)]),
    ]);
  }
  const vyr = `${dcs(c)} - ${a} \\cdot (-${dcs(b)})`;
  const itog = D.plyus(C, P);
  return gotovo('otricatelnye', NAYDITE, vyr, itog, [
    shag('Плюс на минус даёт минус:', [`${a} \\cdot (-${dcs(b)})`, `-${dc(P)}`]),
    shag('Вычесть отрицательное число — значит прибавить его модуль:', [
      `${dcs(c)} - (-${dc(P)})`,
      `${dcs(c)} + ${dc(P)}`,
      dc(itog),
    ]),
  ]);
}

/* ── 13. Обыкновенная и десятичная вместе (блок 3, задание 2.2–3) */

/**
 * forma 1: a : (−b) ± e (задачник: 11/13 : (−22/39) + 4,1);
 * forma 2: −a : b ± e (задачник: −14/55 : 7/33 − 3,52).
 */
export function drobIDesyatichnaya(forma: 1 | 2, a: Para, b: Para, op: Znak, e: string): Zadacha {
  const chastnoe = forma === 1 ? `${frP(a)} : ${sk(`-${frP(b)}`)}` : `-${frP(a)} : ${frP(b)}`;
  const vyr = `${chastnoe} ${op} ${dcs(e)}`;
  const d = delenie(D.protiv(qP(a)), qP(b));
  const E = D.desyat(e);
  const itog = op === '+' ? D.plyus(d.itog, E) : D.minus(d.itog, E);
  return gotovo('drob-i-desyatichnaya', NAYDITE, vyr, itog, [
    shag('Сначала деление: умножаем на перевёрнутую дробь, минус у частного ставим впереди:', [
      chastnoe,
      ...d.zvenya,
    ]),
    ...shagDesyat(d.itog),
    shag(op === '+' ? 'Складываем:' : 'Вычитаем:', [`${dc(d.itog)} ${op} ${dcs(e)}`, dc(itog)]),
  ]);
}

/* ── 14. Дробь с заданным знаменателем (блок 1, задание 3) ───── */

export function znamenatel(a: Para, op: Znak, b: Para, N: number): Zadacha {
  const vyr = `${frP(a)} ${op} ${frP(b)}`;
  const k1 = N / a[1];
  const k2 = N / b[1];
  if (!Number.isInteger(k1) || !Number.isInteger(k2)) throw new Error('N не делится');
  const c1 = a[0] * k1;
  const c2 = b[0] * k2;
  const r = op === '+' ? c1 + c2 : c1 - c2;
  return {
    tip: 'znamenatel',
    tekst: `Представьте выражение ${f(vyr)} в виде дроби со знаменателем ${N}. В ответ запишите числитель полученной дроби.`,
    vyrazhenie: null,
    klyuch: { tip: 'chislo', otvet: String(r) },
    reshenie: [
      `${N} делится на оба знаменателя: ${f(`${N} = ${a[1]} \\cdot ${k1} = ${b[1]} \\cdot ${k2}`)}.`,
      shag(`Домножаем числитель и знаменатель первой дроби на ${k1}, второй — на ${k2}:`, [
        vyr,
        `\\frac{${a[0]} \\cdot ${k1}}{${a[1]} \\cdot ${k1}} ${op} \\frac{${b[0]} \\cdot ${k2}}{${b[1]} \\cdot ${k2}}`,
        `${fr(c1, N)} ${op} ${fr(c2, N)}`,
        fr(r, N),
      ]),
      `Дробь не сокращаем: знаменатель должен остаться ${N}. Числитель — ${r}.`,
    ],
    otvet: `$${r}$`,
  };
}

/* ── 15. Несократимая дробь (блок 3, задание 3) ──────────────── */

/**
 * Формы задачника: 1) x + y; 2) x − y; 3) x · y; 4) x : y;
 * 5) x + y · z; 6) x · y − z. Слагаемые и множители — дроби или
 * смешанные числа.
 */
export type FormaChislitelya = 1 | 2 | 3 | 4 | 5 | 6;

const TEKST_CHISLITELYA =
  'Найдите значение выражения. Представьте результат в виде несократимой обыкновенной дроби. В ответ запишите числитель этой дроби.';

export function chislitel(forma: FormaChislitelya, chasti: readonly Chast[]): Zadacha {
  const [x, y, z] = chasti as [Chast, Chast, Chast | undefined];
  const T = chasti.map(chastTex);
  const N = chasti.map(nepravilnaya);
  const X = chastQ(x);
  const Y = chastQ(y);
  const shagi = [...shagSmeshannye(chasti)];
  let itog: Q;
  let vyr: string;
  if (forma === 1 || forma === 2) {
    const znak = forma === 1 ? '+' : '-';
    vyr = `${T[0]} ${znak} ${T[1]}`;
    const s = slozhenie(X, znak, Y);
    itog = s.itog;
    shagi.push(
      shag(`Общий знаменатель ${obshchiy(X, Y)}:`, [`${N[0]} ${znak} ${N[1]}`, ...s.zvenya]),
    );
  } else if (forma === 3) {
    vyr = `${T[0]} \\cdot ${T[1]}`;
    const u = umnozhenie(X, Y);
    itog = u.itog;
    shagi.push(shag('Перемножаем и сокращаем:', [`${N[0]} \\cdot ${N[1]}`, ...u.zvenya]));
  } else if (forma === 4) {
    vyr = `${T[0]} : ${T[1]}`;
    const d = delenie(X, Y);
    itog = d.itog;
    shagi.push(
      shag('Делим — умножаем на перевёрнутую дробь и сокращаем:', [
        `${N[0]} : ${N[1]}`,
        ...d.zvenya,
      ]),
    );
  } else {
    const Z = chastQ(z!);
    if (forma === 5) {
      vyr = `${T[0]} + ${T[1]} \\cdot ${T[2]}`;
      const u = umnozhenie(Y, Z);
      const s = slozhenie(X, '+', u.itog);
      itog = s.itog;
      shagi.push(shag('Сначала умножение:', [`${N[1]} \\cdot ${N[2]}`, ...u.zvenya]));
      shagi.push(
        shag(`Потом сложение, общий знаменатель ${obshchiy(X, u.itog)}:`, [
          `${N[0]} + ${frQ(u.itog)}`,
          ...s.zvenya,
        ]),
      );
    } else {
      vyr = `${T[0]} \\cdot ${T[1]} - ${T[2]}`;
      const u = umnozhenie(X, Y);
      const s = slozhenie(u.itog, '-', Z);
      itog = s.itog;
      shagi.push(shag('Сначала умножение:', [`${N[0]} \\cdot ${N[1]}`, ...u.zvenya]));
      shagi.push(
        shag(`Потом вычитание, общий знаменатель ${obshchiy(u.itog, Z)}:`, [
          `${frQ(u.itog)} - ${N[2]}`,
          ...s.zvenya,
        ]),
      );
    }
  }
  shagi.push(`Дробь ${f(frQ(itog))} несократима, её числитель — ${itog.c}.`);
  return {
    tip: 'chislitel',
    tekst: TEKST_CHISLITELYA,
    vyrazhenie: vyr,
    klyuch: { tip: 'chislo', otvet: String(itog.c) },
    reshenie: shagi,
    otvet: `$${itog.c}$`,
  };
}

/* ── 16, 17. Степени отрицательного числа (блок 2, задание 5) ── */

/** Слагаемое: коэффициент со знаком («-0,7», «54») и, если есть, показатель. */
export interface Chlen {
  k: string;
  p?: number;
}

export function stepeni(osnovanie: number, chleny: readonly Chlen[]): Zadacha {
  const osn = `(${osnovanie})`;
  const O = D.q(osnovanie);
  const sStepenyu = chleny.filter((c) => c.p !== undefined);
  const tip: KodTipa = sStepenyu.length > 1 ? 'dve-stepeni' : 'stepen-10';
  /* Слагаемые со знаком между ними: первое — как есть, дальше «+ |x|» или «− |x|». */
  const ryad = (kuski: readonly { minus: boolean; tex: string }[]) =>
    kuski
      .map((x, i) =>
        i === 0 ? `${x.minus ? '-' : ''}${x.tex}` : ` ${x.minus ? '-' : '+'} ${x.tex}`,
      )
      .join('');
  const kMinus = (c: Chlen) => c.k.startsWith('-');
  const kMod = (c: Chlen) => dcs(c.k.replace(/^-/, ''));
  const vyr = ryad(
    chleny.map((c) => ({
      minus: kMinus(c),
      tex: c.p === undefined ? kMod(c) : `${kMod(c)} \\cdot ${st(osn, c.p)}`,
    })),
  );
  const podstanovka = ryad(
    chleny.map((c) => ({
      minus: kMinus(c),
      tex: c.p === undefined ? kMod(c) : `${kMod(c)} \\cdot ${dcSk(D.stepen(O, c.p))}`,
    })),
  );
  const znacheniya = chleny.map((c) =>
    c.p === undefined ? D.desyat(c.k) : D.umn(D.desyat(c.k), D.stepen(O, c.p)),
  );
  const proizvedeniya = ryad(znacheniya.map((v) => ({ minus: D.otric(v), tex: dc(D.modulQ(v)) })));
  const itog = znacheniya.reduce(D.plyus, D.q(0));
  const pokazateli = [...new Set(sStepenyu.map((c) => c.p!))].sort((x, y) => y - x);
  const spisok = pokazateli.map((p) => f(`${st(osn, p)} = ${dc(D.stepen(O, p))}`)).join(', ');
  return gotovo(tip, NAYDITE, vyr, itog, [
    `Сначала степени. Чётная степень отрицательного числа положительна, нечётная — отрицательна: ${spisok}.`,
    shag('Подставляем, умножаем и складываем:', [podstanovka, proizvedeniya, dc(itog)]),
  ]);
}

/* ── 18. Числа вида a · 10ⁿ (блок 2, задание 5.4–6) ──────────── */

/** (a · 10^k)^p · (b · 10^m); p = 1 — без степени у скобки. */
export function standartnyyVid(a: string, k: number, p: number, b: string, m: number): Zadacha {
  const s1 = sk(`${dcs(a)} \\cdot ${st('10', k)}`);
  const s2 = sk(`${dcs(b)} \\cdot ${st('10', m)}`);
  const vyr = `${p === 1 ? s1 : st(s1, p)} \\cdot ${s2}`;
  const A = D.stepen(D.desyat(a), p);
  const K = k * p;
  const B = D.desyat(b);
  const AB = D.umn(A, B);
  const E = K + m;
  const itog = D.umn(AB, D.stepen(D.q(10), E));
  const shagi: string[] = [];
  if (p > 1)
    shagi.push(
      shag('Возводим скобку в степень: число — в степень, показатель степени десятки умножаем:', [
        st(s1, p),
        `${dc(A)} \\cdot ${st('10', K)}`,
      ]),
    );
  shagi.push(
    shag('Числа перемножаем отдельно, степени десятки — отдельно, показатели складываем:', [
      `${dc(A)} \\cdot ${dcs(b)} \\cdot ${st('10', K)} \\cdot ${st('10', m)}`,
      `${dc(AB)} \\cdot ${st('10', E)}`,
    ]),
  );
  shagi.push(
    shag(
      E === 0
        ? `${f(st('10', 0))} = 1:`
        : `Умножить на ${f(st('10', E))} — значит перенести запятую на ${znakov(Math.abs(E))} ${E < 0 ? 'влево' : 'вправо'}:`,
      [`${dc(AB)} \\cdot ${st('10', E)}`, dc(itog)],
    ),
  );
  return gotovo('standartnyy-vid', NAYDITE, vyr, itog, shagi);
}

/* ── 19. Нули в произведении (блок 2, задание 5.8–9) ─────────── */

/** Число с одной значащей частью: 0,009 → [9, −3], 900000 → [9, 5]. */
function cifraIStepen(x: Q): [bigint, number] {
  const n = D.znakov(x) ?? 0;
  let c = x.c * (10n ** BigInt(n) / x.z);
  let e = -n;
  while (c !== 0n && c % 10n === 0n) {
    c /= 10n;
    e += 1;
  }
  return [c, e];
}

export function nuli(chisla: readonly string[]): Zadacha {
  const vyr = chisla.map(dcs).join(' \\cdot ');
  const Q3 = chisla.map(D.desyat);
  const razbor = Q3.map(cifraIStepen);
  const itog = Q3.reduce(D.umn, D.q(1));
  const cifry = razbor.map(([c]) => c);
  const E = razbor.reduce((s, [, e]) => s + e, 0);
  const proizvCifr = cifry.reduce((s, c) => s * c, 1n);
  const zapis = chisla
    .map((s, i) => {
      const [c, e] = razbor[i]!;
      return e === 0 ? null : f(`${dcs(s)} = ${c} \\cdot ${st('10', e)}`);
    })
    .filter((x) => x !== null)
    .join(', ');
  const stepeniTex = razbor
    .filter(([, e]) => e !== 0)
    .map(([, e]) => st('10', e))
    .join(' \\cdot ');
  return gotovo('nuli', NAYDITE, vyr, itog, [
    `Записываем числа с нулями как цифру, умноженную на степень десятки: ${zapis}.`,
    shag('Цифры перемножаем отдельно, степени десятки — отдельно, показатели складываем:', [
      `${proizv(cifry)} \\cdot ${stepeniTex}`,
      `${proizvCifr} \\cdot ${st('10', E)}`,
      dc(itog),
    ]),
  ]);
}

/* ── 20. Сумма разрядов (блок 2, задание 5.11) ───────────────── */

/**
 * chleny — пары [цифра, показатель]. formulirovka: «summa» — как в
 * тренажёре («Запишите десятичную дробь, равную сумме»), «znachenie» —
 * как в примерах («Найдите значение выражения»).
 */
export function razryady(
  chleny: readonly (readonly [number, number])[],
  formulirovka: 'summa' | 'znachenie' = 'summa',
): Zadacha {
  const vyr = chleny.map(([c, p]) => `${c} \\cdot ${st('10', p)}`).join(' + ');
  const znach = chleny.map(([c, p]) => D.umn(D.q(c), D.stepen(D.q(10), p)));
  const itog = znach.reduce(D.plyus, D.q(0));
  const spisok = chleny
    .map(([c, p], i) => f(`${c} \\cdot ${st('10', p)} = ${dc(znach[i]!)}`))
    .join(', ');
  const nolevaya = chleny.some(([, p]) => p === 0)
    ? ` Помним, что ${f(`${st('10', 0)} = 1`)}.`
    : '';
  return gotovo(
    'razryady',
    formulirovka === 'summa' ? 'Запишите десятичную дробь, равную сумме' : NAYDITE,
    vyr,
    itog,
    [
      `Каждое слагаемое — цифра в своём разряде: ${spisok}.${nolevaya}`,
      shag('Складываем:', [znach.map(dc).join(' + '), dc(itog)]),
    ],
  );
}
