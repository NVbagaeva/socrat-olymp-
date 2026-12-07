/**
 * База, «Числа и неравенства», часть I — числа на координатной прямой.
 *
 * Два вида соответствия:
 *   - точки ↔ числа: на прямой отмечены точки A, B, C, D, числа даны
 *     выражениями (4 − m, 2/m, mn…) или готовыми (√26, log₂10, 7/3);
 *   - числа ↔ отрезки: какому отрезку принадлежит каждое число.
 * Число m (и n) либо отмечено на прямой — его значение читается по
 * рисунку приблизительно, — либо задано точно (√5, log₂5, 0,15).
 *
 * Генератор берёт только такие наборы, где ответ не зависит от неточного
 * чтения рисунка: при сдвиге m и n на 0,15 порядок чисел и отрезки не
 * меняются. proverka читает рисунок «с ошибкой» — сдвигает m и n — и
 * перебирает все 24 соответствия: подходящее должно быть одно.
 */

import { etap, otvetStroka, podobrat, vopros } from '../kirpichi';
import type { Params, Prototip, Resheno } from '../types';
import {
  BUKVY_RU,
  TOCHKI,
  at,
  celye,
  chislo,
  dTex,
  edinstvennoe,
  priblTex,
  sBukvoy,
  sdvigNomera,
  tablicaHtml,
  vseSootvetstviya,
} from './obshchee';
import { pryamayaSTochkami, type Metka } from './pryamaya';

type Rng = Parameters<Prototip['generate']>[0];

/* ── Выражения с m и n ─────────────────────────────────────────── */

interface Vyrazhenie {
  tex: string;
  f: (m: number, n: number) => number;
}

const kor = (x: number): number => (x >= 0 ? Math.sqrt(x) : NaN);
const del = (a: number, b: number): number => (Math.abs(b) < 1e-9 ? NaN : a / b);

const EM: readonly Vyrazhenie[] = [
  { tex: '4 - m', f: (m) => 4 - m },
  { tex: '3 - m', f: (m) => 3 - m },
  { tex: '6 - m', f: (m) => 6 - m },
  { tex: 'm - 1', f: (m) => m - 1 },
  { tex: 'm - 2', f: (m) => m - 2 },
  { tex: 'm + 1', f: (m) => m + 1 },
  { tex: 'm + 2', f: (m) => m + 2 },
  { tex: 'm^2', f: (m) => m * m },
  { tex: 'm^3', f: (m) => m * m * m },
  { tex: '\\dfrac{2}{m}', f: (m) => del(2, m) },
  { tex: '\\dfrac{4}{m}', f: (m) => del(4, m) },
  { tex: '\\dfrac{6}{m}', f: (m) => del(6, m) },
  { tex: '\\dfrac{8}{m}', f: (m) => del(8, m) },
  { tex: '-\\dfrac{1}{m}', f: (m) => -del(1, m) },
  { tex: '-\\dfrac{2}{m}', f: (m) => -del(2, m) },
  { tex: '2m - 5', f: (m) => 2 * m - 5 },
  { tex: '\\sqrt{m}', f: (m) => kor(m) },
  { tex: '2m', f: (m) => 2 * m },
  { tex: '\\dfrac{m}{2}', f: (m) => m / 2 },
  { tex: '-m', f: (m) => -m },
  { tex: 'm^2 - 3{,}5', f: (m) => m * m - 3.5 },
];

const EMN: readonly Vyrazhenie[] = [
  { tex: 'mn', f: (m, n) => m * n },
  { tex: 'n - m', f: (m, n) => n - m },
  { tex: 'm - n', f: (m, n) => m - n },
  { tex: 'm + n', f: (m, n) => m + n },
  { tex: '\\dfrac{n}{m}', f: (m, n) => del(n, m) },
  { tex: '\\dfrac{m}{n}', f: (m, n) => del(m, n) },
  { tex: '\\dfrac{1 + n}{m}', f: (m, n) => del(1 + n, m) },
  { tex: '\\dfrac{1 + m}{n}', f: (m, n) => del(1 + m, n) },
  { tex: 'n^2 - m^2', f: (m, n) => n * n - m * m },
  { tex: 'm^2 - n^2', f: (m, n) => m * m - n * n },
  { tex: 'n^2', f: (_m, n) => n * n },
  { tex: '-mn', f: (m, n) => -m * n },
];

/* ── Точно заданное m ──────────────────────────────────────────── */

interface Tochnoe {
  tex: string;
  v: number;
  /** Оценка словами и формулами — строка разбора. */
  ocenka: string;
}

function ocenkaKornya(k: number, stepen: 2 | 3 = 2): Tochnoe {
  let a = 0;
  while ((a + 1) ** stepen <= k) a += 1;
  const v = stepen === 2 ? Math.sqrt(k) : Math.cbrt(k);
  const tex = stepen === 2 ? `\\sqrt{${k}}` : `\\sqrt[3]{${k}}`;
  return {
    tex,
    v,
    ocenka: `$${a ** stepen} < ${k} < ${(a + 1) ** stepen}$, поэтому $${a} < ${tex} < ${a + 1}$; $${tex} \\approx ${priblTex(v)}$.`,
  };
}

function ocenkaLog(b: number, k: number): Tochnoe {
  let e = 0;
  while (b ** (e + 1) <= k) e += 1;
  const v = Math.log(k) / Math.log(b);
  const tex = `\\log_{${b}} ${k}`;
  return {
    tex,
    v,
    ocenka: `$${b}^{${e}} = ${b ** e} < ${k} < ${b ** (e + 1)} = ${b}^{${e + 1}}$, поэтому $${e} < ${tex} < ${e + 1}$; $${tex} \\approx ${priblTex(v)}$.`,
  };
}

function ocenkaDesyatichnoy(sotye: number): Tochnoe {
  const tex = dTex(sotye, 100);
  return { tex, v: sotye / 100, ocenka: `$m = ${tex}$ — число дано точно.` };
}

/** Варианты точного m: корни, логарифмы, десятичные дроби. */
const M_TOCHNO: readonly Tochnoe[] = [
  ...[2, 3, 5, 6, 7, 10, 11, 13].map((k) => ocenkaKornya(k)),
  ocenkaLog(2, 3),
  ocenkaLog(2, 5),
  ocenkaLog(2, 7),
  ocenkaLog(3, 5),
  ocenkaLog(3, 10),
  ocenkaLog(4, 6),
  ocenkaLog(5, 10),
  ...[15, 35, 45, 65, 85, 125, 160, 240].map((s) => ocenkaDesyatichnoy(s)),
];

/* ── Готовые числа ─────────────────────────────────────────────── */

function gotovoe(rng: Rng): Tochnoe {
  const vid = rng.int(0, 6);
  if (vid === 0) {
    const k = podobrat(
      () => rng.int(2, 70),
      (x) => !Number.isInteger(Math.sqrt(x)),
    );
    return ocenkaKornya(k);
  }
  if (vid === 1) {
    const k = podobrat(
      () => rng.int(2, 90),
      (x) => Math.abs(Math.cbrt(x) - Math.round(Math.cbrt(x))) > 1e-9,
    );
    return ocenkaKornya(k, 3);
  }
  if (vid === 2) {
    const b = rng.pick([2, 3]);
    const k = podobrat(
      () => rng.int(3, b === 2 ? 60 : 80),
      (x) => {
        const e = Math.log(x) / Math.log(b);
        return Math.abs(e - Math.round(e)) > 1e-9;
      },
    );
    return ocenkaLog(b, k);
  }
  if (vid === 3) {
    const q = rng.pick([3, 6, 7, 9]);
    const p = podobrat(
      () => rng.int(2, 8 * q),
      (x) => x % q !== 0 && nodCel(x, q) === 1,
    );
    const v = p / q;
    const c = Math.floor(v);
    const tex = `\\dfrac{${p}}{${q}}`;
    return {
      tex,
      v,
      ocenka: `$${tex} = ${c === 0 ? '' : c}\\dfrac{${p % q}}{${q}} \\approx ${priblTex(v)}$.`,
    };
  }
  if (vid === 4) {
    const d = rng.pick([2, 3, 4, 6, 7, 8, 9, 15, 35, 45, 65]);
    const n = d < 10 ? 10 : 100;
    const zapis = dTex(d, n);
    const v = n / d;
    return {
      tex: `(${zapis})^{-1}`,
      v,
      ocenka: `$(${zapis})^{-1} = \\dfrac{1}{${zapis}} = \\dfrac{${n}}{${d}} \\approx ${priblTex(v)}$.`,
    };
  }
  /* √k ± c */
  const k = podobrat(
    () => rng.int(2, 50),
    (x) => !Number.isInteger(Math.sqrt(x)),
  );
  const c = rng.int(1, 3);
  const plus = vid === 5;
  const baza = ocenkaKornya(k);
  const v = plus ? baza.v + c : baza.v - c;
  const tex = `\\sqrt{${k}} ${plus ? '+' : '-'} ${c}`;
  return {
    tex,
    v,
    ocenka: `${baza.ocenka.replace(/\.$/, '')}, значит, $${tex} \\approx ${priblTex(v)}$.`,
  };
}

function nodCel(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : nodCel(b, a % b);
}

/* ── Параметры и значения ──────────────────────────────────────── */

type Rezhim = 'risunok-m' | 'risunok-mn' | 'tochno-m' | 'gotovye';

/** Значения чисел столбца при данных m, n. */
function znacheniya(p: Params, rezhim: Rezhim, dm = 0, dn = 0): number[] {
  const e = celye(p, 'e');
  if (rezhim === 'gotovye') return celye(p, 'g').map((x) => x / 1e6);
  const m = rezhim === 'tochno-m' ? at(M_TOCHNO, chislo(p, 'mi')).v + dm : chislo(p, 'm') / 10 + dm;
  const n = rezhim === 'risunok-mn' ? chislo(p, 'n') / 10 + dn : 0;
  const spisok = rezhim === 'risunok-mn' ? EMN : EM;
  return e.map((i) => at(spisok, i).f(m, n));
}

function texChisel(p: Params, rezhim: Rezhim): string[] {
  if (rezhim === 'gotovye') return gotovyeIz(p).map((t) => t.tex);
  const spisok = rezhim === 'risunok-mn' ? EMN : EM;
  return celye(p, 'e').map((i) => at(spisok, i).tex);
}

/**
 * Готовые числа хранятся в параметрах как «рецепт»: вид и числа, — а
 * TeX и оценка восстанавливаются тем же генератором по зерну.
 */
function gotovyeIz(p: Params): Tochnoe[] {
  const z = celye(p, 'gt');
  return z.map((zerno) => gotovoe(rngIzZerna(zerno)));
}

/** Маленький детерминированный генератор по целому зерну. */
function rngIzZerna(zerno: number): Rng {
  let s = zerno >>> 0 || 1;
  const next = (): number => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const int = (a: number, b: number): number => a + Math.floor(next() * (b - a + 1));
  return {
    next,
    int,
    dec: (a, b, z) => Math.round((a + next() * (b - a)) * 10 ** z) / 10 ** z,
    pick: <T>(a: readonly T[]): T => at(a, int(0, a.length - 1)),
    sample: <T>(a: readonly T[], k: number): T[] => {
      const c = [...a];
      for (let i = c.length - 1; i > 0; i -= 1) {
        const j = int(0, i);
        [c[i], c[j]] = [at(c, j), at(c, i)];
      }
      return c.slice(0, k);
    },
  };
}

/** Порядок по возрастанию: номера чисел столбца. */
const poRostu = (v: readonly number[]): number[] =>
  v.map((_, i) => i).sort((a, b) => at(v, a) - at(v, b));

const minZazor = (v: readonly number[]): number => {
  const s = [...v].sort((a, b) => a - b);
  let z = Infinity;
  for (let i = 1; i < s.length; i += 1) z = Math.min(z, at(s, i) - at(s, i - 1));
  return z;
};

/** Сдвиги чтения рисунка: m и n могут быть прочитаны с ошибкой до 0,15. */
const SDVIGI: readonly (readonly [number, number])[] = [
  [-0.15, -0.15],
  [-0.15, 0.15],
  [0.15, -0.15],
  [0.15, 0.15],
  [0, 0],
];

/* ── Отрезки ───────────────────────────────────────────────────── */

type Otrezok = readonly [number, number];

const otrezokTex = (o: Otrezok): string => `[${o[0]};\\ ${o[1]}]`;

/**
 * Отрезки для значений: [⌊v⌋; ⌊v⌋+1], один иногда шире — на 1 влево или
 * вправо, если не задевает чужие значения. По возрастанию левого конца.
 */
function otrezkiDlya(v: readonly number[], rng: Rng): Otrezok[] | null {
  const pol = v.map((x) => Math.floor(x));
  if (new Set(pol).size !== 4) return null;
  const o: [number, number][] = pol.map((f) => [f, f + 1]);
  if (rng.int(0, 1) === 1) {
    const k = rng.int(0, 3);
    const cel = at(o, k);
    const vlevo = rng.int(0, 1) === 1;
    const novyy: [number, number] = vlevo ? [cel[0] - 1, cel[1]] : [cel[0], cel[1] + 1];
    const chuzhie = v.filter((_, i) => i !== k);
    const svoboden =
      chuzhie.every((x) => x < novyy[0] || x > novyy[1]) &&
      o.every((d, i) => i === k || d[1] <= novyy[0] || d[0] >= novyy[1]);
    if (svoboden) o[k] = novyy;
  }
  return o.sort((a, b) => a[0] - b[0]);
}

const vOtrezke = (x: number, o: Otrezok): boolean => x >= o[0] && x <= o[1];

/* ── Генерация ─────────────────────────────────────────────────── */

interface Vid {
  rezhim: Rezhim;
  /** Соответствие с точками на прямой или с отрезками. */
  s: 'tochki' | 'otrezki';
}

function mIzRisunka(rng: Rng): number {
  return podobrat(
    () => rng.int(-25, 38),
    (x) => Math.abs(x) >= 4 && Math.abs(x % 10) >= 2 && Math.abs(x % 10) <= 8,
  );
}

function sgenerirovat(rng: Rng, vid: Vid): Params {
  return podobrat(
    () => {
      const p: Params = {};
      if (vid.rezhim === 'risunok-m') p.m = mIzRisunka(rng);
      if (vid.rezhim === 'risunok-mn') {
        p.m = mIzRisunka(rng);
        p.n = mIzRisunka(rng);
      }
      if (vid.rezhim === 'tochno-m') p.mi = rng.int(0, M_TOCHNO.length - 1);
      if (vid.rezhim === 'gotovye') {
        const z = Array.from({ length: 4 }, () => rng.int(1, 2 ** 30));
        p.gt = z;
        p.g = gotovyeIz(p).map((t) => Math.round(t.v * 1e6));
        p.e = [0, 1, 2, 3];
      } else {
        p.e = rng.sample(
          Array.from({ length: (vid.rezhim === 'risunok-mn' ? EMN : EM).length }, (_, i) => i),
          4,
        );
      }
      if (vid.s === 'otrezki') {
        const o = otrezkiDlya(znacheniya(p, vid.rezhim), rng);
        if (o !== null) p.o = o.flat();
      }
      return p;
    },
    (p) => goditsya(p, vid),
  );
}

function goditsya(p: Params, vid: Vid): boolean {
  const v = znacheniya(p, vid.rezhim);
  if (!v.every(Number.isFinite)) return false;
  if (vid.rezhim === 'risunok-mn' && Math.abs(chislo(p, 'm') - chislo(p, 'n')) < 6) return false;
  if (vid.rezhim === 'gotovye' && new Set(texChisel(p, vid.rezhim)).size !== 4) return false;
  const risunok = vid.rezhim === 'risunok-m' || vid.rezhim === 'risunok-mn';
  /* Два числа на рисунке читаются по отдельности: ошибка каждого до 0,1. */
  const k = vid.rezhim === 'risunok-mn' ? 2 / 3 : 1;
  const sdvigi = risunok ? SDVIGI.map(([a, b]) => [a * k, b * k] as const) : [[0, 0] as const];
  if (vid.s === 'tochki') {
    if (minZazor(v) < 0.45) return false;
    const vse = [...v, ...metkiPeremennyh(p, vid.rezhim).map((m) => m.x)];
    const ot = Math.floor(Math.min(...vse)) - 1;
    const doX = Math.ceil(Math.max(...vse)) + 1;
    if (doX - ot > 10) return false;
    /* Точка не должна совпасть с отмеченным m. */
    if (metkiPeremennyh(p, vid.rezhim).some((m) => v.some((x) => Math.abs(x - m.x) < 0.5)))
      return false;
    const poryadok = poRostu(v).join();
    return sdvigi.every(([a, b]) => {
      const w = znacheniya(p, vid.rezhim, a, b);
      return w.every(Number.isFinite) && poRostu(w).join() === poryadok;
    });
  }
  const o = p.o;
  if (!Array.isArray(o)) return false;
  if (v.some((x) => x < -4 || x > 9)) return false;
  /* Значение не у самого конца отрезка: читается однозначно. */
  const zapas = risunok ? 0.15 : 0.08;
  if (v.some((x) => Math.abs(x - Math.round(x)) < zapas)) return false;
  return sdvigi.every(([a, b]) => {
    const w = znacheniya(p, vid.rezhim, a, b);
    if (!w.every(Number.isFinite)) return false;
    return vseSootvetstviya((k, j) => vOtrezke(at(w, k), otrezki(p)[j] ?? [0, 0])).length === 1;
  });
}

function otrezki(p: Params): Otrezok[] {
  const o = celye(p, 'o');
  return [0, 1, 2, 3].map((i) => [at(o, 2 * i), at(o, 2 * i + 1)] as const);
}

function metkiPeremennyh(p: Params, rezhim: Rezhim): Metka[] {
  if (rezhim === 'risunok-m') return [{ x: chislo(p, 'm') / 10, podpis: 'm', peremennaya: true }];
  if (rezhim === 'risunok-mn')
    return [
      { x: chislo(p, 'm') / 10, podpis: 'm', peremennaya: true },
      { x: chislo(p, 'n') / 10, podpis: 'n', peremennaya: true },
    ];
  return [];
}

/* ── Условие ───────────────────────────────────────────────────── */

function vstuplenie(p: Params, vid: Vid): string {
  const tochnoe =
    vid.rezhim === 'tochno-m' ? `Число $m$ равно $${at(M_TOCHNO, chislo(p, 'mi')).tex}$. ` : '';
  if (vid.s === 'tochki') {
    const otmecheno =
      vid.rezhim === 'risunok-m'
        ? 'отмечены число $m$ и точки $A$, $B$, $C$ и $D$'
        : vid.rezhim === 'risunok-mn'
          ? 'отмечены числа $m$, $n$ и точки $A$, $B$, $C$ и $D$'
          : 'отмечены точки $A$, $B$, $C$ и $D$';
    return `${tochnoe}На координатной прямой ${otmecheno}. Каждой точке соответствует одно из чисел в правом столбце. Установите соответствие между указанными точками и числами.`;
  }
  const otmecheno =
    vid.rezhim === 'risunok-m'
      ? 'На координатной прямой отмечено число $m$. '
      : vid.rezhim === 'risunok-mn'
        ? 'На координатной прямой отмечены числа $m$ и $n$. '
        : '';
  return `${otmecheno}${tochnoe}Каждому из четырёх чисел в левом столбце соответствует отрезок, которому оно принадлежит. Установите соответствие между числами и отрезками из правого столбца.`;
}

function tekst(p: Params, vid: Vid): string {
  if (vid.s === 'tochki')
    return `${vstuplenie(p, vid)} В ответе запишите номера чисел для точек $A$, $B$, $C$, $D$ подряд, без пробелов.`;
  return `${vstuplenie(p, vid)} В ответе запишите номера отрезков для чисел А, Б, В, Г подряд, без пробелов.`;
}

function tablica(p: Params, vid: Vid): string {
  const chisla = texChisel(p, vid.rezhim);
  if (vid.s === 'tochki')
    return tablicaHtml(
      ['Точки', 'Числа'],
      TOCHKI.map((t) => ({ metka: '', tex: t })),
      chisla,
    );
  return tablicaHtml(
    ['Числа', 'Отрезки'],
    chisla.map((c, k) => sBukvoy(k, c)),
    otrezki(p).map(otrezokTex),
  );
}

function risunok(p: Params, vid: Vid): string {
  const metki = metkiPeremennyh(p, vid.rezhim);
  if (vid.s === 'otrezki' && metki.length === 0) return tablica(p, vid);
  const v = znacheniya(p, vid.rezhim);
  const tochki: Metka[] =
    vid.s === 'tochki' ? poRostu(v).map((i, r) => ({ x: at(v, i), podpis: at(TOCHKI, r) })) : [];
  const vse = [...metki.map((m) => m.x), ...tochki.map((t) => t.x)];
  const ot = Math.min(0, Math.floor(Math.min(...vse)) - 1);
  const doX = Math.max(1, Math.ceil(Math.max(...vse)) + 1);
  const opisanie =
    vid.s === 'tochki'
      ? `Координатная прямая с четырьмя точками${metki.length > 0 ? ' и отмеченными числами' : ''}`
      : 'Координатная прямая с отмеченным числом';
  return tablica(p, vid) + pryamayaSTochkami(ot, doX, [...metki, ...tochki], opisanie);
}

/* ── Решение ───────────────────────────────────────────────────── */

function otvetIz(p: Params, vid: Vid): string {
  const v = znacheniya(p, vid.rezhim);
  if (vid.s === 'tochki') {
    /* Точки слева направо — числа по возрастанию. */
    return poRostu(v)
      .map((i) => String(i + 1))
      .join('');
  }
  const o = otrezki(p);
  return v.map((x) => String(o.findIndex((d) => vOtrezke(x, d)) + 1)).join('');
}

function chtenieM(p: Params, vid: Vid): string[] {
  if (vid.rezhim === 'risunok-m') return [`По рисунку $m \\approx ${dTex(chislo(p, 'm'), 10)}$.`];
  if (vid.rezhim === 'risunok-mn')
    return [
      `По рисунку $m \\approx ${dTex(chislo(p, 'm'), 10)}$, $n \\approx ${dTex(chislo(p, 'n'), 10)}$.`,
    ];
  if (vid.rezhim === 'tochno-m') return [at(M_TOCHNO, chislo(p, 'mi')).ocenka];
  return [];
}

function reshit(p: Params, vid: Vid): Resheno {
  const v = znacheniya(p, vid.rezhim);
  const chisla = texChisel(p, vid.rezhim);
  const otvet = otvetIz(p, vid);
  const sdvig = sdvigNomera(p);
  const metka = (i: number) => (vid.s === 'tochki' ? `${i + 1})` : `${at(BUKVY_RU, i)})`);
  const ocenki =
    vid.rezhim === 'gotovye'
      ? gotovyeIz(p).map((t, i) => `${metka(i)} ${t.ocenka}`)
      : chisla.map((c, i) => `${metka(i)} $${c} \\approx ${priblTex(at(v, i), 1)}$.`);
  const etapy = [
    ...(vid.rezhim === 'gotovye' ? [] : [etap('Оцениваем букву', ...chtenieM(p, vid))]),
    etap('Оцениваем каждое число', ...ocenki),
  ];
  const rost = poRostu(v);
  if (vid.s === 'tochki') {
    const cepochka = rost.map((i) => chisla[i] ?? '').join(' < ');
    etapy.push(
      etap(
        'Расставляем по порядку',
        `По возрастанию: $${cepochka}$.`,
        'Точки на прямой слева направо: $A$, $B$, $C$, $D$ — меньшему числу соответствует точка левее.',
      ),
      etap(
        'Сопоставляем',
        `${rost.map((i, r) => `$${at(TOCHKI, r)}$ — ${i + 1}`).join(', ')}.`,
        otvetStroka(otvet),
      ),
    );
    const naib = at(rost, 3);
    const naim = at(rost, 0);
    return {
      otvet,
      etapy,
      hints: [
        vopros(
          'Какое из чисел правого столбца наибольшее?',
          `$${at(chisla, naib)}$`,
          rost.slice(0, 3).map((i) => `$${at(chisla, i)}$`),
          sdvig,
          'Оцени каждое число, подставив приближённое значение.',
        ),
        vopros(
          'Какое число соответствует точке $A$ — самой левой?',
          `$${at(chisla, naim)}$`,
          rost.slice(1).map((i) => `$${at(chisla, i)}$`),
          sdvig + 1,
          'Самая левая точка — наименьшее число.',
        ),
      ],
    };
  }
  const o = otrezki(p);
  const nomOtr = v.map((x) => o.findIndex((d) => vOtrezke(x, d)));
  etapy.push(
    etap(
      'Находим отрезки',
      ...v.map(
        (x, k) =>
          `${at(BUKVY_RU, k)}) $${priblTex(x, 1)} \\in ${otrezokTex(at(o, at(nomOtr, k)))}$ — отрезок ${at(nomOtr, k) + 1}.`,
      ),
      otvetStroka(otvet),
    ),
  );
  const k0 = sdvig % 4;
  return {
    otvet,
    etapy,
    hints: [
      vopros(
        `Чему примерно равно число ${at(BUKVY_RU, k0)}) $${at(chisla, k0)}$?`,
        `$${priblTex(at(v, k0), 1)}$`,
        v.filter((_, i) => i !== k0).map((x) => `$${priblTex(x, 1)}$`),
        sdvig,
      ),
      vopros(
        `Какому отрезку принадлежит число ${at(BUKVY_RU, k0)})?`,
        `$${otrezokTex(at(o, at(nomOtr, k0)))}$`,
        o.filter((_, j) => j !== at(nomOtr, k0)).map((d) => `$${otrezokTex(d)}$`),
        sdvig + 2,
        'Отрезок — тот, между концами которого лежит значение.',
      ),
    ],
  };
}

/* ── Проверка ──────────────────────────────────────────────────── */

/**
 * Независимый пересчёт: m и n «прочитаны» со сдвигом 0,1, числа
 * посчитаны заново, перебраны все 24 соответствия.
 */
function proverit(p: Params, vid: Vid): string {
  const risunokM = vid.rezhim === 'risunok-m' || vid.rezhim === 'risunok-mn';
  const w = znacheniya(p, vid.rezhim, risunokM ? 0.1 : 0, risunokM ? -0.1 : 0);
  if (vid.s === 'tochki') {
    const x = [...w].sort((a, b) => a - b);
    /* Точка k (слева направо) — k-е по величине число. */
    return edinstvennoe(
      vseSootvetstviya((tochka, nomer) => Math.abs(at(w, nomer) - at(x, tochka)) < 1e-9),
    );
  }
  const o = otrezki(p);
  return edinstvennoe(vseSootvetstviya((k, j) => vOtrezke(at(w, k), at(o, j))));
}

/* ── Прототипы ─────────────────────────────────────────────────── */

export function prototipChisel(o: {
  id: string;
  gruppa: string;
  title: string;
  zadach: number;
  vid: Vid;
}): Prototip {
  const { vid } = o;
  return {
    id: o.id,
    gruppa: o.gruppa,
    title: o.title,
    tip: 'cifry',
    zadach: o.zadach,
    generate: (rng) => sgenerirovat(rng, vid),
    text: (p) => tekst(p, vid),
    risunok: (p) => risunok(p, vid),
    solve: (p) => reshit(p, vid),
    proverka: (p) => proverit(p, vid),
  };
}

export { M_TOCHNO, gotovoe, rngIzZerna };
