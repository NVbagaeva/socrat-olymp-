/**
 * Задание 8 ОГЭ «Квадратные корни и степени»: задача по параметрам.
 *
 * Каждый тип (tipy.ts) — набор параметров (Parametry) и решатель
 * reshit(p): он собирает запись выражения (zapis.ts — из неё же TeX
 * условия), считает ответ по правилам — теми же шагами, что разбор, —
 * точно, в дробях на BigInt (drob.ts), и пишет разбор по шагам в духе
 * стороннего задачника 2026 года.
 *
 * Примеры задачника (content/oge/stepeni-i-korni/primery.ts) и тренажёр
 * (generatory.ts) идут через один решатель: одни формулы, одни ответы.
 * Тест (pnpm test:oge-stepeni-i-korni) пересчитывает каждый ответ
 * заново — по дереву выражения, а не шагами решателя.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import * as Q from './drob';
import type { Drob } from './drob';
import type { TipId } from './tipy';
import { tex as texZapisi, texZnacheniya, znachenie, racionalnoe } from './zapis';

/** Значения букв: { a: '5', b: '2 4/13', c: 'sqrt(2)' }. */
export type Pri = Readonly<Record<string, string>>;

export type FormaStepeni =
  /** a^m·a^n / a^k */
  | 'drob'
  /** a^m·a^n : a^k */
  | 'delenie'
  /** (a^m)^n / a^k */
  | 'stepen-drob'
  /** a^m·(a^n)^k */
  | 'umn'
  /** (a^m)^n : a^k */
  | 'stepen-delenie'
  /** (a^m)^n·a^k / a^l */
  | 'tri'
  /** 1/a^m · 1/a^n */
  | 'dve-drobi'
  /** (a^m·a^n)^k / (a·a^l)^s */
  | 'skobki';

export type Parametry =
  /** √(k·a^m / a^n), √(a^m / (k·a^n)), √(k·x^m / y^n). */
  | {
      tip: 'koren-drobi';
      k: number;
      vZnam?: boolean;
      chisl: readonly [string, number];
      znam: readonly [string, number];
      pri: Pri;
    }
  /** √(c·x^m·y^n): c — «1/16», «36» или «0.04». */
  | {
      tip: 'koren-odnochlena';
      c: string;
      bukvy: readonly [string, string];
      e: readonly [number, number];
      pri: Pri;
    }
  /** √(±a^m · ±a^n): [минус ли, показатель]. */
  | {
      tip: 'minus-pod-kornem';
      chleny: readonly [readonly [boolean, number], readonly [boolean, number]];
      tochka: boolean;
      b: string;
      pri: Pri;
    }
  /** √(p²a² ± 2pq·ab + q²b²). */
  | { tip: 'polnyy-kvadrat'; p: number; q: number; znak: 1 | -1; pri: Pri }
  /** k₁√x·k₂√y / (k₃√(xy)). */
  | {
      tip: 'drob-korney';
      forma: 'koef';
      k: readonly [number, number, number];
      bukvy: readonly [string, string];
      pri: Pri;
    }
  /** √(k₁a^e₀)·√(k₂b^e₁) / √(a^e₂·b^e₃). */
  | {
      tip: 'drob-korney';
      forma: 'stepeni';
      k: readonly [number, number];
      e: readonly [number, number, number, number];
      pri: Pri;
    }
  | {
      tip: 'proizvedenie-korney';
      forma: 'chastnoe' | 'proizv-pod' | 'tri-pod' | 'drob' | 'dva';
      /** Числа в записи «0.9», «40». */
      chisla: readonly string[];
    }
  /** k₁√p·k₂√q·√r. */
  | {
      tip: 'mnozhiteli';
      forma: 'tri';
      k: readonly [number, number];
      chisla: readonly [number, number, number];
    }
  /** (a/b)·√p·√q. */
  | {
      tip: 'mnozhiteli';
      forma: 'drob';
      drob: readonly [number, number];
      chisla: readonly [number, number];
    }
  /** √(n^k) или √(n₁^k₁·n₂^k₂…): множитель [основание, показатель]. */
  | {
      tip: 'koren-iz-stepeni';
      forma: 'stepen' | 'proizv';
      mnozh: readonly (readonly [number, number])[];
    }
  /** √(p·n^a)·√(p·m^b). */
  | {
      tip: 'koren-iz-stepeni';
      forma: 'dva-kornya';
      p: number;
      mnozh: readonly [readonly [number, number], readonly [number, number]];
    }
  /** (√p ± √q)·√q. */
  | { tip: 'skobka-na-koren'; p: number; q: number; znak: 1 | -1 }
  /** (k√p)²/n и n/(k√p)². */
  | { tip: 'kvadrat-kornya'; forma: 'drob' | 'obr'; k: number; p: number; n: number }
  /** (√p·√q)² − r. */
  | { tip: 'kvadrat-kornya'; forma: 'minus'; p: number; q: number; r: number }
  /** √n + (√d)². */
  | { tip: 'kvadrat-kornya'; forma: 'plus'; n: number; d: string }
  /** (√p − q)(√p + q) или (√p − √q)(√p + √q). */
  | { tip: 'raznost-kvadratov'; p: number; q: number; koren: boolean }
  /** (√p − q)² + 2q√p и (√p + q)² − 2q√p. */
  | { tip: 'kvadrat-dvuchlena'; forma: 'minus' | 'plus'; p: number; q: number }
  /** (a + √b)² + (a − √b)². */
  | { tip: 'kvadrat-dvuchlena'; forma: 'summa'; a: number; b: number }
  /** √((−n)²). */
  | { tip: 'koren-iz-kvadrata'; forma: 'chislo'; n: number }
  /** √((k√c − m)²) + k√c. */
  | { tip: 'koren-iz-kvadrata'; forma: 'koren'; k: number; c: number; m: number }
  /** 1/(a + √b) + 1/(a − √b) или 1/(√b − a) − 1/(√b + a). */
  | { tip: 'sopryazhennye'; forma: 'plus' | 'minus'; a: number; b: number }
  | {
      tip: 'stepen-bukvy';
      forma: FormaStepeni;
      b: string;
      e: readonly number[];
      tochka?: boolean;
      pri: Pri;
    }
  /**
   * a(b): a^e₀·(b^e₁)^e₂ / (ab)^e₃;  (a)b: (a^e₀)^e₁·b^e₂ / (ab)^e₃.
   */
  | {
      tip: 'stepen-dvuh-bukv';
      forma: 'a(b)' | '(a)b';
      bukvy: readonly [string, string];
      e: readonly [number, number, number, number];
      tochka: boolean;
      pri: Pri;
    }
  | { tip: 'odno-osnovanie'; forma: FormaStepeni; n: number; e: readonly number[] }
  /** p^a / q^b, p и q — степени одного числа. */
  | { tip: 'obshchee-osnovanie'; p: number; a: number; q: number; b: number }
  /**
   * razlozhit: (ab)^n / (a^p·b^q), записано c^n;  sobrat: a^m·b^n / c^k;
   * skobka: (a·b)^n / (a^p·b^q).
   */
  | {
      tip: 'raznye-osnovaniya';
      forma: 'razlozhit' | 'sobrat' | 'skobka';
      a: number;
      b: number;
      e: readonly [number, number, number];
    };

export interface Zadacha {
  tip: TipId;
  p: Parametry;
  /** Выражение в короткой записи (zapis.ts). */
  zapis: string;
  pri: Pri;
  /** Условие: «Найдите значение выражения $…$ при $a = 5$.» */
  tekst: string;
  klyuch: Klyuch;
  reshenie: readonly string[];
  otvet: Drob;
}

/* ── Запись степеней и чисел ──────────────────────────────────── */

/** Степень в записи zapis.ts: a^1 → a. */
const zs = (b: string | number, e: number) => (e === 1 ? `${b}` : `${b}^${e}`);
/** Степень в TeX: a^{1} → a, a^{0} → пусто. */
const ts = (b: string | number, e: number) => (e === 0 ? '' : e === 1 ? `${b}` : `${b}^{${e}}`);
/** Степень в TeX всегда с показателем: «a^{1}». */
const tsp = (b: string | number, e: number) => `${b}^{${e}}`;
/** Число в скобках, если отрицательное. */
const vSkobkah = (x: number | string) => (String(x).startsWith('-') ? `(${x})` : `${x}`);
/** m + n для показателей: «12+(-6)». */
const plusE = (m: number, n: number) => `${m}+${vSkobkah(n)}`;
const minusE = (m: number, n: number) => `${m}-${vSkobkah(n)}`;
const umnE = (m: number, n: number) => `${vSkobkah(m)}\\cdot${vSkobkah(n)}`;
const D = (s: string) => `$\\displaystyle ${s}$`;
const M = (s: string) => `$${s}$`;
const fr = (a: string, b: string) => `\\frac{${a}}{${b}}`;
const tq = Q.tex;
const N = (n: number) => Q.drob(n);
const cel = (n: number) => tq(N(n));

/** «при $a = 5$», «при $x = 2,\ y = 6$». */
function priTekst(pri: Pri): string {
  const s = Object.entries(pri)
    .map(([b, z]) => `${b} = ${texZnacheniya(z)}`)
    .join(',\\ ');
  return s === '' ? '' : ` при $${s}$`;
}

/** «Подставим $a = 5$» с теми же значениями. */
function podstavim(pri: Pri, bukvy?: readonly string[]): string {
  const s = Object.entries(pri)
    .filter(([b]) => bukvy === undefined || bukvy.includes(b))
    .map(([b, z]) => `$${b} = ${texZnacheniya(z)}$`)
    .join(', ');
  return `Подставим ${s}`;
}

/* ── Цепочка подстановки: 8·5² = 8·25 = 200 ───────────────────── */

interface Mnozh {
  /** Как записан: «5^{2}», «8». */
  tex: string;
  /** Значение: «25». */
  znach: string;
  q: Drob;
}

const konst = (q: Drob): Mnozh => ({ tex: tq(q), znach: tq(q), q });

/** Значение буквы (или числа в записи значения) в степени e ≥ 1. */
function stepenZnacheniya(z: string, e: number): Mnozh {
  const v = racionalnoe(znachenie(z));
  const t = texZnacheniya(z);
  if (v === null) {
    /* √k в чётной степени: (√2)⁴ = 4. */
    const k = Number(/^sqrt\((\d+)\)$/.exec(z)![1]);
    if (e % 2 !== 0) throw new Error('Нечётная степень корня');
    const q = Q.stepen(N(k), e / 2);
    return { tex: `\\left(${t}\\right)^{${e}}`, znach: tq(q), q };
  }
  const q = Q.stepen(v, e);
  const osn = v.p < 0n || v.q !== 1n ? `\\left(${t}\\right)` : t;
  return e === 1 ? { tex: osn, znach: tq(q), q } : { tex: `${osn}^{${e}}`, znach: tq(q), q };
}

/** «8·5^{2} = 8·25 = 200», «\frac{9·2}{6^{2}} = \frac{18}{36} = 0,5». */
function cepochka(chisl: readonly Mnozh[], znam: readonly Mnozh[] = []): { tex: string; q: Drob } {
  const umnozh = (a: readonly Mnozh[], k: 'tex' | 'znach') =>
    a.length === 0 ? '1' : a.map((m) => m[k]).join(' \\cdot ');
  const zapis = (c: string, z: string) => (znam.length === 0 ? c : fr(c, z));
  const pc = chisl.reduce((s, m) => Q.umn(s, m.q), Q.ODIN);
  const pz = znam.reduce((s, m) => Q.umn(s, m.q), Q.ODIN);
  const q = Q.del(pc, pz);
  const shagi = [
    zapis(umnozh(chisl, 'tex'), umnozh(znam, 'tex')),
    zapis(umnozh(chisl, 'znach'), umnozh(znam, 'znach')),
    zapis(tq(pc), tq(pz)),
    tq(q),
  ];
  const bezPovtorov = shagi.filter((s, i) => i === 0 || s !== shagi[i - 1]);
  return { tex: bezPovtorov.join(' = '), q };
}

/** Одночлен: «8a^{2}», «\frac{9x}{y^{2}}» — множители с нулевым показателем опущены. */
function odnochlen(
  koef: string,
  chisl: readonly [string, number][],
  znam: readonly [string, number][] = [],
): string {
  const c = `${koef}${chisl.map(([b, e]) => ts(b, e)).join('')}` || '1';
  const z = znam.map(([b, e]) => ts(b, e)).join('');
  return z === '' ? c : fr(c, z);
}

/** Разложение на простые множители. */
export function razlozhit(n: number): [number, number][] {
  const r: [number, number][] = [];
  let m = n;
  for (let p = 2; p * p <= m; p += 1) {
    let k = 0;
    while (m % p === 0) {
      m /= p;
      k += 1;
    }
    if (k > 0) r.push([p, k]);
  }
  if (m > 1) r.push([m, 1]);
  return r;
}

const texRazl = (r: readonly [number, number][]) => r.map(([p, k]) => ts(p, k)).join('\\cdot ');

/** Корень из целого квадрата через разложение: шаги «7·12·21 = …» и «√… = 42». */
function korenRazlozheniem(chisla: readonly number[]): string[] {
  const vse = new Map<number, number>();
  for (const n of chisla) for (const [p, k] of razlozhit(n)) vse.set(p, (vse.get(p) ?? 0) + k);
  const obshchee = [...vse].sort((a, b) => a[0] - b[0]);
  const chasti = chisla.map((n) => {
    const r = razlozhit(n);
    return r.length === 1 && r[0]![1] === 1
      ? `${n}`
      : r.length === 1
        ? texRazl(r)
        : `(${texRazl(r)})`;
  });
  const kor = obshchee.map(([p, k]) => [p, k / 2] as [number, number]);
  const R = kor.reduce((s, [p, k]) => s * p ** k, 1);
  const korTex = kor.map(([p, k]) => ts(p, k)).join('\\cdot ');
  const posle = kor.some(([, k]) => k > 1) || kor.length > 1 ? ` = ${cel(R)}` : '';
  return [
    `Разложим на простые множители: ${M(`${chisla.join('\\cdot ')} = ${chasti.join('\\cdot ')} = ${texRazl(obshchee)}`)}.`,
    `Все показатели чётные, корень делит их пополам: ${M(`\\sqrt{${texRazl(obshchee)}} = ${korTex}${posle}`)}.`,
  ];
}

/* ── Степени одного основания ─────────────────────────────────── */

/**
 * Запись, шаги с показателями и итоговый показатель для форм
 * FormaStepeni: osn — буква или число.
 */
function stepeniOdnogo(
  osn: string,
  forma: FormaStepeni,
  e: readonly number[],
  tochka = true,
): { zapis: string; shagi: string[]; E: number } {
  const x = osn;
  const t = tochka ? '*' : '';
  const [a = 0, b = 0, c = 0, d = 0, f = 0] = e;
  const umnozhit = (m: number, n: number) =>
    `Умножаем степени — показатели складываем: ${M(`${tsp(x, m)} \\cdot ${tsp(x, n)} = ${x}^{${plusE(m, n)}} = ${tsp(x, m + n)}`)}.`;
  const vStepen = (m: number, n: number) =>
    `Степень в степень — показатели умножаем: ${M(`\\left(${tsp(x, m)}\\right)^{${n}} = ${x}^{${umnE(m, n)}} = ${tsp(x, m * n)}`)}.`;
  const delit = (m: number, n: number, drob: boolean) =>
    `Делим — показатели вычитаем: ${drob ? D(`${fr(tsp(x, m), tsp(x, n))} = ${x}^{${minusE(m, n)}} = ${tsp(x, m - n)}`) : M(`${tsp(x, m)} : ${tsp(x, n)} = ${x}^{${minusE(m, n)}} = ${tsp(x, m - n)}`)}.`;
  switch (forma) {
    case 'drob':
      return {
        zapis: `{${zs(x, a)}*${zs(x, b)}}/${zs(x, c)}`,
        shagi: [umnozhit(a, b), delit(a + b, c, true)],
        E: a + b - c,
      };
    case 'delenie':
      return {
        zapis: `${zs(x, a)}*${zs(x, b)}:${zs(x, c)}`,
        shagi: [umnozhit(a, b), delit(a + b, c, false)],
        E: a + b - c,
      };
    case 'stepen-drob':
      return {
        zapis: `(${zs(x, a)})^${b}/${zs(x, c)}`,
        shagi: [vStepen(a, b), delit(a * b, c, true)],
        E: a * b - c,
      };
    case 'umn':
      return {
        zapis: `${zs(x, a)}${t}(${zs(x, b)})^${c}`,
        shagi: [vStepen(b, c), umnozhit(a, b * c)],
        E: a + b * c,
      };
    case 'stepen-delenie':
      return {
        zapis: `(${zs(x, a)})^${b}:${zs(x, c)}`,
        shagi: [vStepen(a, b), delit(a * b, c, false)],
        E: a * b - c,
      };
    case 'tri':
      return {
        zapis: `{(${zs(x, a)})^${b}${t}${zs(x, c)}}/${zs(x, d)}`,
        shagi: [vStepen(a, b), umnozhit(a * b, c), delit(a * b + c, d, true)],
        E: a * b + c - d,
      };
    case 'dve-drobi':
      return {
        zapis: `1/${zs(x, a)}*1/${zs(x, b)}`,
        shagi: [
          `Перевернём первую дробь — у показателя сменится знак: ${D(`${fr('1', tsp(x, a))} = ${tsp(x, -a)}`)}.`,
          `Получаем ${D(`${fr(tsp(x, -a), tsp(x, b))} = ${x}^{${minusE(-a, b)}} = ${tsp(x, -a - b)}`)}.`,
        ],
        E: -a - b,
      };
    case 'skobki':
      return {
        zapis: `{(${zs(x, a)}*${zs(x, b)})^${c}}/(${x}*${zs(x, d)})^${f}`,
        shagi: [
          `В скобках складываем показатели: ${M(`${tsp(x, a)} \\cdot ${tsp(x, b)} = ${tsp(x, a + b)}`)}, ${M(`${x} \\cdot ${tsp(x, d)} = ${x}^{1+${d}} = ${tsp(x, 1 + d)}`)}.`,
          `Степень в степень: ${M(`\\left(${tsp(x, a + b)}\\right)^{${c}} = ${tsp(x, (a + b) * c)}`)}, ${M(`\\left(${tsp(x, 1 + d)}\\right)^{${f}} = ${tsp(x, (1 + d) * f)}`)}.`,
          `Делим: ${D(`${fr(tsp(x, (a + b) * c), tsp(x, (1 + d) * f))} = ${x}^{${minusE((a + b) * c, (1 + d) * f)}} = ${tsp(x, (a + b) * c - (1 + d) * f)}`)}.`,
        ],
        E: (a + b) * c - (1 + d) * f,
      };
  }
}

/** Значение степени числа: «5^{2} = 25», «4^{-1} = \frac{1}{4} = 0,25». */
function znachenieStepeni(osn: number, E: number): { tex: string; q: Drob } {
  const q = Q.stepen(N(osn), E);
  if (E === 1) return { tex: `${tsp(osn, 1)} = ${osn}`, q };
  if (E >= 0) return { tex: `${tsp(osn, E)} = ${tq(q)}`, q };
  const obr = Q.stepen(N(osn), -E);
  const shag = -E === 1 ? '' : ` = ${fr('1', tq(obr))}`;
  return { tex: `${tsp(osn, E)} = ${fr('1', tsp(osn, -E))}${shag} = ${tq(q)}`, q };
}

/* ── Решатель ─────────────────────────────────────────────────── */

const pervaya = <T>(a: readonly T[]) => a[0]!;

function isqrtN(n: number): number {
  const r = Math.round(Math.sqrt(n));
  if (r * r !== n) throw new Error(`${n} — не квадрат`);
  return r;
}

/** Корень из дроби: точный, иначе ошибка. */
function korenTochno(q: Drob): Drob {
  const r = Q.koren(q);
  if (r === null) throw new Error(`Корень из ${q.p}/${q.q} не извлекается`);
  return r;
}

export function reshit(p: Parametry): Zadacha {
  const g = sobrat(p);
  const pri = 'pri' in p ? p.pri : {};
  return {
    tip: p.tip,
    p,
    zapis: g.zapis,
    pri,
    tekst: `Найдите значение выражения ${D(texZapisi(g.zapis))}${priTekst(pri)}.`,
    /* Бесконечная дробь — только у отбракованного набора генератора. */
    klyuch: {
      tip: 'chislo',
      otvet: Q.konechnaya(g.otvet) ? Q.blank(g.otvet) : `${g.otvet.p}/${g.otvet.q}`,
    },
    reshenie: g.shagi,
    otvet: g.otvet,
  };
}

interface Sborka {
  zapis: string;
  shagi: string[];
  otvet: Drob;
}

function sobrat(p: Parametry): Sborka {
  switch (p.tip) {
    case 'koren-drobi':
      return korenDrobi(p);
    case 'koren-odnochlena':
      return korenOdnochlena(p);
    case 'minus-pod-kornem':
      return minusPodKornem(p);
    case 'polnyy-kvadrat':
      return polnyyKvadrat(p);
    case 'drob-korney':
      return drobKorney(p);
    case 'proizvedenie-korney':
      return proizvedenieKorney(p);
    case 'mnozhiteli':
      return mnozhiteli(p);
    case 'koren-iz-stepeni':
      return korenIzStepeni(p);
    case 'skobka-na-koren':
      return skobkaNaKoren(p);
    case 'kvadrat-kornya':
      return kvadratKornya(p);
    case 'raznost-kvadratov':
      return raznostKvadratov(p);
    case 'kvadrat-dvuchlena':
      return kvadratDvuchlena(p);
    case 'koren-iz-kvadrata':
      return korenIzKvadrata(p);
    case 'sopryazhennye':
      return sopryazhennye(p);
    case 'stepen-bukvy':
      return stepenBukvy(p);
    case 'stepen-dvuh-bukv':
      return stepenDvuhBukv(p);
    case 'odno-osnovanie':
      return odnoOsnovanie(p);
    case 'obshchee-osnovanie':
      return obshcheeOsnovanie(p);
    case 'raznye-osnovaniya':
      return raznyeOsnovaniya(p);
  }
}

type P<T extends Parametry['tip']> = Extract<Parametry, { tip: T }>;

function korenDrobi(p: P<'koren-drobi'>): Sborka {
  const [b1, m] = p.chisl;
  const [b2, n] = p.znam;
  const k = p.k;
  const r = isqrtN(k);
  const vZ = p.vZnam === true;
  const zapis = `sqrt({${vZ ? '' : k}${zs(b1, m)}}/{${vZ ? k : ''}${zs(b2, n)}})`;
  const shagi: string[] = [];
  const kC = vZ ? '' : `${k}`;
  const kZ = vZ ? `${k}` : '';
  const rC = vZ ? '' : `${r}`;
  const rZ = vZ ? `${r}` : '';
  let chisl: Mnozh[];
  let znam: Mnozh[];
  if (b1 === b2) {
    const E = (m - n) / 2;
    const b = b1;
    if (E > 0) {
      shagi.push(
        `Сократим степени под корнем: ${D(`${fr(tsp(b, m), tsp(b, n))} = ${b}^{${m}-${n}} = ${tsp(b, m - n)}`)}.`,
      );
    } else {
      shagi.push(
        `Сократим степени под корнем: ${D(`${fr(tsp(b, m), tsp(b, n))} = ${fr('1', `${b}^{${n}-${m}}`)} = ${fr('1', tsp(b, n - m))}`)}.`,
      );
    }
    const pod = odnochlen(kC, E > 0 ? [[b, 2 * E]] : [], [
      ...(kZ === '' ? [] : ([[kZ, 1]] as [string, number][])),
      ...(E < 0 ? ([[b, -2 * E]] as [string, number][]) : []),
    ]);
    const res = odnochlen(rC, E > 0 ? [[b, E]] : [], [
      ...(rZ === '' ? [] : ([[rZ, 1]] as [string, number][])),
      ...(E < 0 ? ([[b, -E]] as [string, number][]) : []),
    ]);
    shagi.push(
      `Извлечём корень — показатель степени делится пополам (${M(`${b} > 0`)}): ${D(`\\sqrt{${pod}} = ${res}`)}.`,
    );
    const z = p.pri[b]!;
    chisl = [...(vZ ? [] : [konst(N(r))]), ...(E > 0 ? [stepenZnacheniya(z, E)] : [])];
    znam = [...(vZ ? [konst(N(r))] : []), ...(E < 0 ? [stepenZnacheniya(z, -E)] : [])];
  } else {
    const E1 = m / 2;
    const E2 = n / 2;
    const pod = `${fr(`${kC}${tsp(b1, m)}`, `${kZ}${tsp(b2, n)}`)}`;
    const res = odnochlen(
      rC,
      [[b1, E1]],
      [...(rZ === '' ? [] : ([[rZ, 1]] as [string, number][])), [b2, E2]],
    );
    shagi.push(
      `Корень из дроби — корень из числителя, делённый на корень из знаменателя (${M(`${b1}, ${b2} > 0`)}): ${D(`\\sqrt{${pod}} = ${fr(`\\sqrt{${kC}${tsp(b1, m)}}`, `\\sqrt{${kZ}${tsp(b2, n)}}`)} = ${res}`)}.`,
    );
    chisl = [...(vZ ? [] : [konst(N(r))]), stepenZnacheniya(p.pri[b1]!, E1)];
    znam = [...(vZ ? [konst(N(r))] : []), stepenZnacheniya(p.pri[b2]!, E2)];
  }
  const c = cepochka(chisl, znam);
  shagi.push(`${podstavim(p.pri)}: ${D(c.tex)}.`);
  return { zapis, shagi, otvet: c.q };
}

function korenOdnochlena(p: P<'koren-odnochlena'>): Sborka {
  const [x, y] = p.bukvy;
  const [m, n] = p.e;
  const drobnoe = p.c.includes('/');
  const cq = drobnoe
    ? Q.drob(BigInt(p.c.split('/')[0]!), BigInt(p.c.split('/')[1]!))
    : racionalnoe(znachenie(p.c))!;
  const rc = korenTochno(cq);
  const zapis = drobnoe
    ? `sqrt(${p.c}*${zs(x, m)}${zs(y, n)})`
    : `sqrt(${p.c}${zs(x, m)}${zs(y, n)})`;
  const cTex = drobnoe ? Q.texDrob(cq) : tq(cq);
  const rTex = drobnoe ? Q.texDrob(rc) : tq(rc);
  const itog = drobnoe
    ? `${rTex}${ts(x, m / 2)}${ts(y, n / 2)}`
    : `${rTex}${ts(x, m / 2)}${ts(y, n / 2)}`;
  const shagi = [
    `Корень из произведения — произведение корней (${M(`${x}, ${y} > 0`)}): ${D(`\\sqrt{${cTex}} = ${rTex}`)}, ${M(`\\sqrt{${tsp(x, m)}} = ${ts(x, m / 2)}`)}, ${M(`\\sqrt{${tsp(y, n)}} = ${ts(y, n / 2)}`)}.`,
    `Выражение равно ${D(itog)}.`,
  ];
  const bukvy = [stepenZnacheniya(p.pri[x]!, m / 2), stepenZnacheniya(p.pri[y]!, n / 2)];
  const c =
    drobnoe && rc.p === 1n
      ? cepochka(bukvy, [konst(Q.drob(rc.q))])
      : cepochka([konst(rc), ...bukvy]);
  shagi.push(`${podstavim(p.pri)}: ${D(c.tex)}.`);
  return { zapis, shagi, otvet: c.q };
}

function minusPodKornem(p: P<'minus-pod-kornem'>): Sborka {
  const b = p.b;
  const chlen = ([minus, k]: readonly [boolean, number]) =>
    minus ? (k === 1 ? `(-${b})` : `(-${b})^${k}`) : zs(b, k);
  const zapis = `sqrt(${chlen(p.chleny[0])}${p.tochka ? '*' : ''}${chlen(p.chleny[1])})`;
  const texCh = ([minus, k]: readonly [boolean, number]) =>
    minus ? `\\left(-${b}\\right)^{${k}}` : tsp(b, k);
  const [[m1, k1], [m2, k2]] = p.chleny;
  const S = k1 + k2;
  const shagi: string[] = [];
  if (m1 && m2) {
    shagi.push(
      `Основания одинаковые — складываем показатели: ${M(`\\left(-${b}\\right)^{${k1}} \\cdot \\left(-${b}\\right)^{${k2}} = \\left(-${b}\\right)^{${S}} = ${tsp(b, S)}`)} — показатель чётный, минус пропадает.`,
    );
  } else {
    const minusChlen = m1 ? p.chleny[0] : p.chleny[1];
    shagi.push(
      `Степень чётная — минус пропадает: ${M(`${texCh(minusChlen)} = ${tsp(b, minusChlen[1])}`)}. Под корнем ${M(`${tsp(b, k1)} \\cdot ${tsp(b, k2)} = ${tsp(b, S)}`)}.`,
    );
  }
  shagi.push(
    `Извлечём корень (${M(`${b} > 0`)}): ${M(`\\sqrt{${tsp(b, S)}} = ${tsp(b, S / 2)}`)}.`,
  );
  const c = cepochka([stepenZnacheniya(p.pri[b]!, S / 2)]);
  shagi.push(`${podstavim(p.pri)}: ${M(c.tex)}.`);
  return { zapis, shagi, otvet: c.q };
}

/** Число-значение в TeX: смешанное, дробь, целое; отрицательное — в скобках. */
function texZnach(z: string, skobki = false): string {
  const t = texZnacheniya(z);
  return skobki && t.startsWith('-') ? `\\left(${t}\\right)` : t;
}

function polnyyKvadrat(p: P<'polnyy-kvadrat'>): Sborka {
  const { q: k2, znak } = p;
  const k1 = p.p;
  const A = k1 * k1;
  const B = 2 * k1 * k2;
  const C = k2 * k2;
  const z = znak > 0 ? '+' : '-';
  const vnutri = `${A === 1 ? '' : A}a^2${z}${B}ab+${C === 1 ? '' : C}b^2`;
  const zapis = `sqrt(${vnutri})`;
  const kvTex = `${k1 === 1 ? '' : k1}a ${z} ${k2 === 1 ? '' : k2}b`;
  const aV = racionalnoe(znachenie(p.pri.a!))!;
  const bV = racionalnoe(znachenie(p.pri.b!))!;
  const t1 = Q.umn(N(k1), aV);
  const t2 = Q.umn(N(znak * k2), bV);
  const S = Q.slozh(t1, t2);
  const chlen = (k: number, v: string) =>
    k === 1 ? texZnach(v, false) : `${k} \\cdot ${texZnach(v, true)}`;
  const stroki = [
    `\\left|${chlen(k1, p.pri.a!)} ${z} ${chlen(k2, p.pri.b!)}\\right|`,
    `\\left|${Q.texDrob(t1)} ${t2.p < 0n ? '-' : '+'} ${Q.texDrob(Q.modul(t2))}\\right|`,
    `\\left|${Q.texDrob(S)}\\right|`,
    tq(Q.modul(S)),
  ];
  const cep = stroki.filter((s, i) => i === 0 || s !== stroki[i - 1]).join(' = ');
  const shagi = [
    `Под корнем — квадрат ${znak > 0 ? 'суммы' : 'разности'}: ${M(`${texZapisi(vnutri)} = \\left(${kvTex}\\right)^{2}`)}.`,
    `Корень из квадрата — модуль: ${M(`\\sqrt{\\left(${kvTex}\\right)^{2}} = \\left|${kvTex}\\right|`)}.`,
    `${podstavim(p.pri)}: ${D(cep)}.`,
  ];
  return { zapis, shagi, otvet: Q.modul(S) };
}

function drobKorney(p: P<'drob-korney'>): Sborka {
  if (p.forma === 'koef') {
    const [k1, k2, k3] = p.k;
    const [x, y] = p.bukvy;
    const zapis = `{${k1}sqrt(${x})*${k2}sqrt(${y})}/{${k3}sqrt(${x}${y})}`;
    const otvet = Q.drob(k1 * k2, k3);
    const shagi = [
      `${M(`\\sqrt{${x}} \\cdot \\sqrt{${y}} = \\sqrt{${x}${y}}`)}, поэтому ${D(`${texZapisi(zapis)} = ${fr(`${k1} \\cdot ${k2}\\sqrt{${x}${y}}`, `${k3}\\sqrt{${x}${y}}`)}`)}.`,
      `Сократим ${M(`\\sqrt{${x}${y}}`)}: ${D(`${fr(`${k1} \\cdot ${k2}`, `${k3}`)} = ${fr(`${k1 * k2}`, `${k3}`)} = ${tq(otvet)}`)}. Значения ${M(x)} и ${M(y)} не понадобились.`,
    ];
    return { zapis, shagi, otvet };
  }
  const [k1, k2] = p.k;
  const [e0, e1, e2, e3] = p.e;
  const zapis = `{sqrt(${k1}${zs('a', e0)})*sqrt(${k2}${zs('b', e1)})}/sqrt(${zs('a', e2)}${zs('b', e3)})`;
  const K = k1 * k2;
  const R = isqrtN(K);
  const Ea = (e0 - e2) / 2;
  const Eb = (e1 - e3) / 2;
  const pod = `${K}${ts('a', 2 * Ea)}${ts('b', 2 * Eb)}`;
  const res = `${R}${ts('a', Ea)}${ts('b', Eb)}`;
  const shagi = [
    `Соберём всё под один корень: ${D(`${texZapisi(zapis)} = \\sqrt{${fr(`${k1} \\cdot ${k2}\\,${ts('a', e0)}${ts('b', e1)}`, `${ts('a', e2)}${ts('b', e3)}`)}} = \\sqrt{${pod}}`)}.`,
    `Извлечём корень (${M('a, b > 0')}): ${M(`\\sqrt{${pod}} = ${res}`)}.`,
  ];
  const mnozh = [
    konst(N(R)),
    ...(Ea > 0 ? [stepenZnacheniya(p.pri.a!, Ea)] : []),
    ...(Eb > 0 ? [stepenZnacheniya(p.pri.b!, Eb)] : []),
  ];
  const c = cepochka(mnozh);
  const lishnie = [Ea === 0 ? 'a' : '', Eb === 0 ? 'b' : ''].filter((s) => s !== '');
  const nuzhnye = ['a', 'b'].filter((s) => !lishnie.includes(s));
  shagi.push(
    `${podstavim(p.pri, nuzhnye)}: ${M(c.tex)}.${lishnie.length === 1 ? ` Значение ${M(lishnie[0]!)} не понадобилось.` : ''}`,
  );
  return { zapis, shagi, otvet: c.q };
}

function proizvedenieKorney(p: P<'proizvedenie-korney'>): Sborka {
  const ch = p.chisla;
  const v = ch.map((s) => racionalnoe(znachenie(s))!);
  const t = ch.map((s) => s.replace('.', '{,}'));
  const [a = '', b = '', c = ''] = ch;
  const [ta = '', tb = '', tc = ''] = t;
  let zapis: string;
  let pod: Drob;
  const shagi: string[] = [];
  switch (p.forma) {
    case 'chastnoe':
      zapis = `sqrt(${a})/sqrt(${b})`;
      pod = Q.del(v[0]!, v[1]!);
      shagi.push(
        `Частное корней — корень из частного: ${D(`${fr(`\\sqrt{${ta}}`, `\\sqrt{${tb}}`)} = \\sqrt{${fr(ta, tb)}} = \\sqrt{${tq(pod)}}`)}.`,
      );
      break;
    case 'proizv-pod':
      zapis = `sqrt(${a}*${b})*sqrt(${c})`;
      pod = Q.umn(Q.umn(v[0]!, v[1]!), v[2]!);
      shagi.push(
        `Произведение корней — корень из произведения: ${M(`\\sqrt{${ta} \\cdot ${tb}} \\cdot \\sqrt{${tc}} = \\sqrt{${ta} \\cdot ${tb} \\cdot ${tc}}`)}.`,
      );
      break;
    case 'tri-pod':
      zapis = `sqrt(${a}*${b}*${c})`;
      pod = Q.umn(Q.umn(v[0]!, v[1]!), v[2]!);
      break;
    case 'drob':
      zapis = `{sqrt(${a})*sqrt(${b})}/sqrt(${c})`;
      pod = Q.del(Q.umn(v[0]!, v[1]!), v[2]!);
      shagi.push(
        `Соберём под один корень: ${D(`${fr(`\\sqrt{${ta}} \\cdot \\sqrt{${tb}}`, `\\sqrt{${tc}}`)} = \\sqrt{${fr(`${ta} \\cdot ${tb}`, tc)}} = \\sqrt{${tq(pod)}}`)}.`,
      );
      break;
    case 'dva':
      zapis = `sqrt(${a})*sqrt(${b})`;
      pod = Q.umn(v[0]!, v[1]!);
      shagi.push(
        `Произведение корней — корень из произведения: ${M(`\\sqrt{${ta}} \\cdot \\sqrt{${tb}} = \\sqrt{${ta} \\cdot ${tb}} = \\sqrt{${tq(pod)}}`)}.`,
      );
      break;
  }
  const otvet = korenTochno(pod);
  const celye = v.every((x) => x.q === 1n);
  const umnozhenie = p.forma === 'proizv-pod' || p.forma === 'tri-pod';
  if (celye && umnozhenie && pod.p > 400n) {
    shagi.push(...korenRazlozheniem(v.map((x) => Number(x.p))));
  } else if (umnozhenie) {
    shagi.push(`${M(`\\sqrt{${t.join(' \\cdot ')}} = \\sqrt{${tq(pod)}} = ${tq(otvet)}`)}.`);
  } else {
    shagi.push(`${M(`\\sqrt{${tq(pod)}} = ${tq(otvet)}`)}.`);
  }
  return { zapis, shagi, otvet };
}

function mnozhiteli(p: P<'mnozhiteli'>): Sborka {
  if (p.forma === 'tri') {
    const [k1, k2] = p.k;
    const [a, b, c] = p.chisla;
    const zapis = `${k1}sqrt(${a})*${k2}sqrt(${b})*sqrt(${c})`;
    const R = isqrtN(a * b * c);
    const K = k1 * k2;
    const shagi = [
      `Перемножим отдельно числа перед корнями и корни: ${M(`${k1} \\cdot ${k2} = ${K}`)}, ${M(`\\sqrt{${a}} \\cdot \\sqrt{${b}} \\cdot \\sqrt{${c}} = \\sqrt{${a} \\cdot ${b} \\cdot ${c}}`)}.`,
    ];
    if (a * b === c) {
      shagi.push(
        `${M(`${a} \\cdot ${b} = ${c}`)}, поэтому ${M(`\\sqrt{${a} \\cdot ${b} \\cdot ${c}} = \\sqrt{${c} \\cdot ${c}} = ${c}`)}.`,
      );
    } else {
      shagi.push(...korenRazlozheniem([a, b, c]));
    }
    const otvet = N(K * R);
    shagi.push(`${M(`${K} \\cdot ${R} = ${tq(otvet)}`)}.`);
    return { zapis, shagi, otvet };
  }
  const [chi, zn] = p.drob;
  const [a, b] = p.chisla;
  const zapis = `${chi}/${zn} sqrt(${a})*sqrt(${b})`;
  const R = isqrtN(a * b);
  const otvet = Q.drob(chi * R, zn);
  const shagi = [
    `Сначала корни: ${M(`\\sqrt{${a}} \\cdot \\sqrt{${b}} = \\sqrt{${a} \\cdot ${b}} = \\sqrt{${a * b}} = ${R}`)}.`,
    `Умножим на дробь: ${D(`${fr(`${chi}`, `${zn}`)} \\cdot ${R} = ${fr(`${chi} \\cdot ${R}`, `${zn}`)} = ${tq(otvet)}`)}.`,
  ];
  return { zapis, shagi, otvet };
}

function korenIzStepeni(p: P<'koren-iz-stepeni'>): Sborka {
  if (p.forma === 'stepen') {
    const [n, k] = pervaya(p.mnozh);
    const zapis = `sqrt(${zs(n, k)})`;
    if (k % 2 === 0) {
      const c = cepochka([stepenZnacheniya(`${n}`, k / 2)]);
      return {
        zapis,
        shagi: [
          `Показатель чётный — корень делит его пополам: ${M(`\\sqrt{${tsp(n, k)}} = ${c.tex}`)}.`,
        ],
        otvet: c.q,
      };
    }
    const s = isqrtN(n);
    const c = cepochka([stepenZnacheniya(`${s}`, k)]);
    return {
      zapis,
      shagi: [
        `Показатель нечётный, зато ${M(`${n} = ${tsp(s, 2)}`)}: ${M(`${tsp(n, k)} = \\left(${tsp(s, 2)}\\right)^{${k}} = ${tsp(s, 2 * k)}`)}.`,
        `Корень делит показатель пополам: ${M(`\\sqrt{${tsp(s, 2 * k)}} = ${c.tex}`)}.`,
      ],
      otvet: c.q,
    };
  }
  if (p.forma === 'proizv') {
    const zapis = `sqrt(${p.mnozh.map(([n, k]) => zs(n, k)).join('*')})`;
    const korni = p.mnozh.map(([n, k]) =>
      k === 1 ? konst(N(isqrtN(n))) : stepenZnacheniya(`${n}`, k / 2),
    );
    const pod = p.mnozh.map(([n, k]) => `\\sqrt{${ts(n, k)}}`).join(' \\cdot ');
    const c = cepochka(korni);
    return {
      zapis,
      shagi: [
        `Корень из произведения — произведение корней: ${M(`${texZapisi(zapis)} = ${pod}`)}.`,
        `Из каждой степени корень делит показатель пополам: ${M(c.tex)}.`,
      ],
      otvet: c.q,
    };
  }
  /* Осталась форма «два корня». */
  const d2 = p as Extract<P<'koren-iz-stepeni'>, { forma: 'dva-kornya' }>;
  const [[n1, a1], [n2, a2]] = d2.mnozh;
  const P0 = d2.p;
  const zapis = `sqrt(${P0}*${zs(n1, a1)})*sqrt(${P0}*${zs(n2, a2)})`;
  const c = cepochka([
    konst(N(P0)),
    stepenZnacheniya(`${n1}`, a1 / 2),
    stepenZnacheniya(`${n2}`, a2 / 2),
  ]);
  return {
    zapis,
    shagi: [
      `Перемножим под одним корнем: ${M(`\\sqrt{${P0} \\cdot ${tsp(n1, a1)} \\cdot ${P0} \\cdot ${tsp(n2, a2)}} = \\sqrt{${tsp(P0, 2)} \\cdot ${tsp(n1, a1)} \\cdot ${tsp(n2, a2)}}`)}.`,
      `Корень делит каждый показатель пополам: ${M(c.tex)}.`,
    ],
    otvet: c.q,
  };
}

function skobkaNaKoren(p: P<'skobka-na-koren'>): Sborka {
  const { q } = p;
  const a = p.p;
  const z = p.znak > 0 ? '+' : '-';
  const zapis = `(sqrt(${a})${z}sqrt(${q}))*sqrt(${q})`;
  const R = isqrtN(a * q);
  const otvet = N(R + p.znak * q);
  return {
    zapis,
    shagi: [
      `Раскроем скобки: ${M(`${texZapisi(zapis)} = \\sqrt{${a} \\cdot ${q}} ${z} \\left(\\sqrt{${q}}\\right)^{2}`)}.`,
      `${M(`\\sqrt{${a} \\cdot ${q}} = \\sqrt{${a * q}} = ${R}`)}, ${M(`\\left(\\sqrt{${q}}\\right)^{2} = ${q}`)}.`,
      `${M(`${R} ${z} ${q} = ${tq(otvet)}`)}.`,
    ],
    otvet,
  };
}

function kvadratKornya(p: P<'kvadrat-kornya'>): Sborka {
  if (p.forma === 'drob' || p.forma === 'obr') {
    const { k, n } = p;
    const a = p.p;
    const kv = k * k * a;
    const zapis = p.forma === 'drob' ? `(${k}sqrt(${a}))^2/${n}` : `${n}/(${k}sqrt(${a}))^2`;
    const otvet = p.forma === 'drob' ? Q.drob(kv, n) : Q.drob(n, kv);
    return {
      zapis,
      shagi: [
        `Возведём в квадрат оба множителя: ${M(`\\left(${k}\\sqrt{${a}}\\right)^{2} = ${tsp(k, 2)} \\cdot \\left(\\sqrt{${a}}\\right)^{2} = ${k * k} \\cdot ${a} = ${kv}`)}.`,
        `${D(`${p.forma === 'drob' ? fr(`${kv}`, `${n}`) : fr(`${n}`, `${kv}`)} = ${tq(otvet)}`)}.`,
      ],
      otvet,
    };
  }
  if (p.forma === 'minus') {
    const { q, r } = p;
    const a = p.p;
    const zapis = `(sqrt(${a})*sqrt(${q}))^2-${r}`;
    const otvet = N(a * q - r);
    return {
      zapis,
      shagi: [
        `${M(`\\left(\\sqrt{${a}} \\cdot \\sqrt{${q}}\\right)^{2} = \\left(\\sqrt{${a}}\\right)^{2} \\cdot \\left(\\sqrt{${q}}\\right)^{2} = ${a} \\cdot ${q} = ${a * q}`)}.`,
        `${M(`${a * q} - ${r} = ${tq(otvet)}`)}.`,
      ],
      otvet,
    };
  }
  /* Осталась форма «корень плюс квадрат корня». */
  const { n, d } = p as Extract<P<'kvadrat-kornya'>, { forma: 'plus' }>;
  const zapis = `sqrt(${n})+(sqrt(${d}))^2`;
  const dq = racionalnoe(znachenie(d))!;
  const R = isqrtN(n);
  const otvet = Q.slozh(N(R), dq);
  return {
    zapis,
    shagi: [
      `${M(`\\sqrt{${n}} = ${R}`)}, а квадрат корня равен подкоренному числу: ${M(`\\left(\\sqrt{${tq(dq)}}\\right)^{2} = ${tq(dq)}`)}.`,
      `${M(`${R} + ${tq(dq)} = ${tq(otvet)}`)}.`,
    ],
    otvet,
  };
}

function raznostKvadratov(p: P<'raznost-kvadratov'>): Sborka {
  const a = p.p;
  const { q } = p;
  const y = p.koren ? `sqrt(${q})` : `${q}`;
  const zapis = `(sqrt(${a})-${y})(sqrt(${a})+${y})`;
  const yKv = p.koren ? q : q * q;
  const otvet = N(a - yKv);
  const yTex = p.koren ? `\\left(\\sqrt{${q}}\\right)^{2}` : tsp(q, 2);
  return {
    zapis,
    shagi: [
      `Это разность квадратов: ${M('(x - y)(x + y) = x^{2} - y^{2}')}.`,
      `${M(`\\left(\\sqrt{${a}}\\right)^{2} - ${yTex} = ${a} - ${yKv} = ${tq(otvet)}`)}.`,
    ],
    otvet,
  };
}

function kvadratDvuchlena(p: P<'kvadrat-dvuchlena'>): Sborka {
  if (p.forma === 'summa') {
    const { a, b } = p;
    const zapis = `(${a}+sqrt(${b}))^2+(${a}-sqrt(${b}))^2`;
    const s = a * a + b;
    const u = 2 * a;
    const otvet = N(2 * s);
    return {
      zapis,
      shagi: [
        `Квадрат суммы: ${M(`\\left(${a} + \\sqrt{${b}}\\right)^{2} = ${a * a} + ${u}\\sqrt{${b}} + ${b} = ${s} + ${u}\\sqrt{${b}}`)}.`,
        `Квадрат разности: ${M(`\\left(${a} - \\sqrt{${b}}\\right)^{2} = ${a * a} - ${u}\\sqrt{${b}} + ${b} = ${s} - ${u}\\sqrt{${b}}`)}.`,
        `Сложим — корни сократятся: ${M(`${s} + ${u}\\sqrt{${b}} + ${s} - ${u}\\sqrt{${b}} = ${tq(otvet)}`)}.`,
      ],
      otvet,
    };
  }
  const a = p.p;
  const { q } = p;
  const u = 2 * q;
  const s = a + q * q;
  const minus = p.forma === 'minus';
  const zapis = minus ? `(sqrt(${a})-${q})^2+${u}sqrt(${a})` : `(sqrt(${a})+${q})^2-${u}sqrt(${a})`;
  const z1 = minus ? '-' : '+';
  const z2 = minus ? '+' : '-';
  const otvet = N(s);
  return {
    zapis,
    shagi: [
      `Квадрат ${minus ? 'разности' : 'суммы'}: ${M(`\\left(\\sqrt{${a}} ${z1} ${q}\\right)^{2} = ${a} ${z1} 2 \\cdot ${q}\\sqrt{${a}} + ${q * q} = ${s} ${z1} ${u}\\sqrt{${a}}`)}.`,
      `Корни сокращаются: ${M(`${s} ${z1} ${u}\\sqrt{${a}} ${z2} ${u}\\sqrt{${a}} = ${s}`)}.`,
    ],
    otvet,
  };
}

function korenIzKvadrata(p: P<'koren-iz-kvadrata'>): Sborka {
  if (p.forma === 'chislo') {
    const { n } = p;
    return {
      zapis: `sqrt((-${n})^2)`,
      shagi: [
        `Корень из квадрата равен модулю: ${M('\\sqrt{x^{2}} = |x|')}.`,
        `${M(`\\sqrt{\\left(-${n}\\right)^{2}} = |-${n}| = ${n}`)}.`,
      ],
      otvet: N(n),
    };
  }
  const { k, c, m } = p;
  const kr = `${k}\\sqrt{${c}}`;
  return {
    zapis: `sqrt((${k}sqrt(${c})-${m})^2)+${k}sqrt(${c})`,
    shagi: [
      `Корень из квадрата равен модулю: ${M(`\\sqrt{\\left(${kr} - ${m}\\right)^{2}} = \\left|${kr} - ${m}\\right|`)}.`,
      `Сравним ${M(kr)} и ${M(`${m}`)} по квадратам: ${M(`\\left(${kr}\\right)^{2} = ${k * k * c}`)}, ${M(`${tsp(m, 2)} = ${m * m}`)}. Значит, ${M(`${kr} < ${m}`)}, разность отрицательна и ${M(`\\left|${kr} - ${m}\\right| = ${m} - ${kr}`)}.`,
      `${M(`${m} - ${kr} + ${kr} = ${m}`)}.`,
    ],
    otvet: N(m),
  };
}

function sopryazhennye(p: P<'sopryazhennye'>): Sborka {
  const { a, b } = p;
  if (p.forma === 'plus') {
    const zn = a * a - b;
    const otvet = Q.drob(2 * a, zn);
    return {
      zapis: `1/{${a}+sqrt(${b})}+1/{${a}-sqrt(${b})}`,
      shagi: [
        `Общий знаменатель — разность квадратов: ${M(`\\left(${a} + \\sqrt{${b}}\\right)\\left(${a} - \\sqrt{${b}}\\right) = ${tsp(a, 2)} - ${b} = ${zn}`)}.`,
        `Числитель: ${M(`\\left(${a} - \\sqrt{${b}}\\right) + \\left(${a} + \\sqrt{${b}}\\right) = ${2 * a}`)}.`,
        `${D(`${fr(`${2 * a}`, `${zn}`)} = ${tq(otvet)}`)}.`,
      ],
      otvet,
    };
  }
  const zn = b - a * a;
  const otvet = Q.drob(2 * a, zn);
  return {
    zapis: `1/{sqrt(${b})-${a}}-1/{sqrt(${b})+${a}}`,
    shagi: [
      `Общий знаменатель — разность квадратов: ${M(`\\left(\\sqrt{${b}} - ${a}\\right)\\left(\\sqrt{${b}} + ${a}\\right) = ${b} - ${tsp(a, 2)} = ${zn}`)}.`,
      `Числитель: ${M(`\\left(\\sqrt{${b}} + ${a}\\right) - \\left(\\sqrt{${b}} - ${a}\\right) = ${2 * a}`)} — корни сокращаются.`,
      `${D(`${fr(`${2 * a}`, `${zn}`)} = ${tq(otvet)}`)}.`,
    ],
    otvet,
  };
}

function stepenBukvy(p: P<'stepen-bukvy'>): Sborka {
  const s = stepeniOdnogo(p.b, p.forma, p.e, p.tochka ?? true);
  const z = p.pri[p.b]!;
  const v = znachenieStepeni(Number(z), s.E);
  return {
    zapis: s.zapis,
    shagi: [...s.shagi, `${podstavim(p.pri)}: ${D(v.tex)}.`],
    otvet: v.q,
  };
}

function odnoOsnovanie(p: P<'odno-osnovanie'>): Sborka {
  const s = stepeniOdnogo(`${p.n}`, p.forma, p.e, true);
  const v = znachenieStepeni(p.n, s.E);
  return { zapis: s.zapis, shagi: [...s.shagi, `${D(v.tex)}.`], otvet: v.q };
}

/** Итог «a^{3}b^{2}» по показателям → цепочка подстановки. */
function itogDvuh(pary: readonly (readonly [string, number, string])[]): {
  odnochlen: string;
  cep: { tex: string; q: Drob };
  nuzhnye: string[];
} {
  const plus = pary.filter(([, e]) => e > 0);
  const minus = pary.filter(([, e]) => e < 0);
  const odn = odnochlen(
    '',
    plus.map(([b, e]) => [b, e]),
    minus.map(([b, e]) => [b, -e]),
  );
  const cep = cepochka(
    plus.map(([, e, z]) => stepenZnacheniya(z, e)),
    minus.map(([, e, z]) => stepenZnacheniya(z, -e)),
  );
  return { odnochlen: odn, cep, nuzhnye: pary.filter(([, e]) => e !== 0).map(([b]) => b) };
}

function stepenDvuhBukv(p: P<'stepen-dvuh-bukv'>): Sborka {
  const [x, y] = p.bukvy;
  const [e0, e1, e2, e3] = p.e;
  const t = p.tochka ? '*' : '';
  const tt = p.tochka ? ' \\cdot ' : '';
  let zapis: string;
  let ex: number;
  let ey: number;
  let perv: string;
  if (p.forma === 'a(b)') {
    zapis = `{${zs(x, e0)}${t}(${zs(y, e1)})^${e2}}/(${x}${t}${y})^${e3}`;
    ex = e0;
    ey = e1 * e2;
    perv = M(`\\left(${tsp(y, e1)}\\right)^{${e2}} = ${tsp(y, e1 * e2)}`);
  } else {
    zapis = `{(${zs(x, e0)})^${e1}${t}${zs(y, e2)}}/(${x}${t}${y})^${e3}`;
    ex = e0 * e1;
    ey = e2;
    perv = M(`\\left(${tsp(x, e0)}\\right)^{${e1}} = ${tsp(x, e0 * e1)}`);
  }
  const Ex = ex - e3;
  const Ey = ey - e3;
  const it = itogDvuh([
    [x, Ex, p.pri[x]!],
    [y, Ey, p.pri[y]!],
  ]);
  const shagi = [
    `Степень в степень и степень произведения: ${perv}, ${M(`\\left(${x}${tt}${y}\\right)^{${e3}} = ${tsp(x, e3)}${tsp(y, e3)}`)}.`,
    `Сократим по каждой букве: ${D(`${fr(`${tsp(x, ex)}${tsp(y, ey)}`, `${tsp(x, e3)}${tsp(y, e3)}`)} = ${x}^{${minusE(ex, e3)}}${y}^{${minusE(ey, e3)}} = ${it.odnochlen}`)}.`,
  ];
  const lishnyaya = [x, y].find((b) => !it.nuzhnye.includes(b));
  shagi.push(
    `${podstavim(p.pri, it.nuzhnye)}: ${D(it.cep.tex)}.${lishnyaya === undefined ? '' : ` Буква ${M(lishnyaya)} сократилась — её значение не понадобилось.`}`,
  );
  return { zapis, shagi, otvet: it.cep.q };
}

/** Наибольшее g, для которого и p, и q — степени g. */
function obshcheeG(p: number, q: number): { g: number; i: number; j: number } {
  const log = (n: number, g: number) => {
    let k = 0;
    let m = n;
    while (m % g === 0) {
      m /= g;
      k += 1;
    }
    return m === 1 ? k : 0;
  };
  for (let g = Math.min(p, q); g >= 2; g -= 1) {
    const i = log(p, g);
    const j = log(q, g);
    if (i > 0 && j > 0) return { g, i, j };
  }
  throw new Error(`${p} и ${q} — не степени одного числа`);
}

function obshcheeOsnovanie(p: P<'obshchee-osnovanie'>): Sborka {
  const { a, q, b } = p;
  const P0 = p.p;
  const { g, i, j } = obshcheeG(P0, q);
  const zapis = `{${zs(P0, a)}}/{${zs(q, b)}}`;
  const zapisi = [
    P0 === g ? '' : M(`${P0} = ${tsp(g, i)}`),
    q === g ? '' : M(`${q} = ${tsp(g, j)}`),
  ]
    .filter((s) => s !== '')
    .join(', ');
  const chi = i === 1 ? tsp(g, a) : `\\left(${tsp(g, i)}\\right)^{${a}}`;
  const zn = j === 1 ? tsp(g, b) : b === 1 ? tsp(g, j) : `\\left(${tsp(g, j)}\\right)^{${b}}`;
  const E = i * a - j * b;
  const v = znachenieStepeni(g, E);
  return {
    zapis,
    shagi: [
      `Запишем числа как степени ${M(`${g}`)}: ${zapisi}.`,
      `${D(`${texZapisi(zapis)} = ${fr(chi, zn)} = ${fr(tsp(g, i * a), tsp(g, j * b))} = ${g}^{${minusE(i * a, j * b)}} = ${tsp(g, E)}`)}.`,
      `${D(v.tex)}.`,
    ],
    otvet: v.q,
  };
}

function raznyeOsnovaniya(p: P<'raznye-osnovaniya'>): Sborka {
  const { a, b } = p;
  const c = a * b;
  const [e0, e1, e2] = p.e;
  let zapis: string;
  let pervyy: string;
  /** Показатели a и b в числителе и знаменателе. */
  let chA: number;
  let chB: number;
  let znA: number;
  let znB: number;
  if (p.forma === 'razlozhit') {
    zapis = `${zs(c, e0)}/{${zs(a, e1)}*${zs(b, e2)}}`;
    pervyy = `${M(`${c} = ${a} \\cdot ${b}`)}, поэтому ${M(`${tsp(c, e0)} = ${tsp(a, e0)} \\cdot ${tsp(b, e0)}`)}.`;
    [chA, chB, znA, znB] = [e0, e0, e1, e2];
  } else if (p.forma === 'sobrat') {
    zapis = `{${zs(a, e0)}*${zs(b, e1)}}/${zs(c, e2)}`;
    pervyy = `${M(`${c} = ${a} \\cdot ${b}`)}, поэтому ${M(`${tsp(c, e2)} = ${tsp(a, e2)} \\cdot ${tsp(b, e2)}`)}.`;
    [chA, chB, znA, znB] = [e0, e1, e2, e2];
  } else {
    zapis = `(${a}*${b})^${e0}/{${zs(a, e1)}*${zs(b, e2)}}`;
    pervyy = `Степень произведения: ${M(`\\left(${a} \\cdot ${b}\\right)^{${e0}} = ${tsp(a, e0)} \\cdot ${tsp(b, e0)}`)}.`;
    [chA, chB, znA, znB] = [e0, e0, e1, e2];
  }
  const Ea = chA - znA;
  const Eb = chB - znB;
  const plus = [
    [a, Ea],
    [b, Eb],
  ].filter(([, e]) => e! > 0) as [number, number][];
  const minus = [
    [a, Ea],
    [b, Eb],
  ].filter(([, e]) => e! < 0) as [number, number][];
  const umn = (l: [number, number][]) => l.map(([o, e]) => ts(o, e)).join(' \\cdot ') || '1';
  const itog = minus.length === 0 ? umn(plus) : fr(umn(plus), umn(minus.map(([o, e]) => [o, -e])));
  const cep = cepochka(
    plus.map(([o, e]) => stepenZnacheniya(`${o}`, e)),
    minus.map(([o, e]) => stepenZnacheniya(`${o}`, -e)),
  );
  return {
    zapis,
    shagi: [
      pervyy,
      `Сократим по каждому основанию: ${D(`${fr(`${tsp(a, chA)} \\cdot ${tsp(b, chB)}`, `${tsp(a, znA)} \\cdot ${tsp(b, znB)}`)} = ${a}^{${minusE(chA, znA)}} \\cdot ${b}^{${minusE(chB, znB)}} = ${itog}`)}.`,
      /* Итог — уже число (6^{1} = 6): третий шаг не нужен. */
      ...(cep.tex.includes('=') ? [`${D(cep.tex)}.`] : []),
    ],
    otvet: cep.q,
  };
}
