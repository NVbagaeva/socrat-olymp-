/**
 * Задание 8 ОГЭ: выражение в короткой записи → дерево → TeX и точное
 * значение.
 *
 * Генератор и примеры задачника пишут выражение строкой, близкой к
 * тетрадной, а не готовым TeX: так одна запись даёт и формулу для
 * экрана, и точное значение для проверки (тест сверяет ответ модели
 * с этим значением, считая его заново по дереву).
 *
 * Запись:
 *   числа        64, 0.9 (на экране — 0,9);
 *   буквы        a, x, y… — каждая буква отдельная переменная, ab = a·b;
 *   ^n           целая степень, в том числе ^-6;
 *   sqrt(…)      квадратный корень;
 *   ( … )        видимые скобки;  { … } — невидимая группа;
 *   A/B          дробь \frac{A}{B}: A и B — по одному члену, длинное
 *                числитель или знаменатель берут в { };
 *   *            знак «·»;  :  — знак деления «:»;
 *   рядом        умножение без знака: 64a^10, 4sqrt(13), 3/5 sqrt(50);
 *   + −          сумма и разность, ведущий минус: (-a)^6.
 *
 * Значение считается точно в числах вида q₀ + q₁√d₁ + … (q — дроби на
 * BigInt, d — без квадратов): этого хватает на все выражения задания.
 */

import {
  ODIN,
  NOL,
  del,
  drob,
  isqrt,
  koren,
  sravnit,
  slozh,
  tex as texChisla,
  umn,
  vych,
  type Drob,
} from './drob';

/* ── Дерево ───────────────────────────────────────────────────── */

export type Uzel =
  | { t: 'chislo'; zapis: string }
  | { t: 'bukva'; b: string }
  | { t: 'stepen'; osn: Uzel; n: number }
  | { t: 'koren'; pod: Uzel }
  | { t: 'skobki'; v: Uzel }
  | { t: 'gruppa'; v: Uzel }
  | { t: 'drob'; chisl: Uzel; znam: Uzel }
  /** Произведение: znaki[i] — знак перед множителем i + 1 (true — «·»). */
  | { t: 'proizv'; mnozh: Uzel[]; tochki: boolean[] }
  | { t: 'delenie'; a: Uzel; b: Uzel }
  /** Сумма: znaki[i] — «+» или «−» перед членом i + 1. */
  | { t: 'summa'; chleny: Uzel[]; znaki: ('+' | '-')[] }
  | { t: 'minus'; v: Uzel };

type Leksema =
  { k: 'chislo'; s: string } | { k: 'bukva'; s: string } | { k: 'sqrt' } | { k: 'znak'; s: string };

function leksemy(s: string): Leksema[] {
  const out: Leksema[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i]!;
    if (c === ' ') {
      i += 1;
    } else if (/\d/.test(c)) {
      const m = /^\d+(?:\.\d+)?/.exec(s.slice(i))![0];
      out.push({ k: 'chislo', s: m });
      i += m.length;
    } else if (s.startsWith('sqrt', i)) {
      out.push({ k: 'sqrt' });
      i += 4;
    } else if (/[a-z]/.test(c)) {
      out.push({ k: 'bukva', s: c });
      i += 1;
    } else if ('+-*/:^(){}'.includes(c)) {
      out.push({ k: 'znak', s: c });
      i += 1;
    } else {
      throw new Error(`Непонятный знак «${c}» в «${s}»`);
    }
  }
  return out;
}

/** Разобрать запись в дерево. */
export function razobrat(s: string): Uzel {
  const L = leksemy(s);
  let i = 0;
  const vid = () => L[i];
  const znak = (z: string) => {
    const l = L[i];
    return l !== undefined && l.k === 'znak' && l.s === z;
  };
  const zhdat = (z: string) => {
    if (!znak(z)) throw new Error(`Ждали «${z}» в «${s}»`);
    i += 1;
  };

  function summa(): Uzel {
    let pervyy: Uzel;
    if (znak('-')) {
      i += 1;
      pervyy = { t: 'minus', v: proizv() };
    } else {
      pervyy = proizv();
    }
    const chleny = [pervyy];
    const znaki: ('+' | '-')[] = [];
    while (znak('+') || znak('-')) {
      znaki.push((L[i] as { s: '+' | '-' }).s);
      i += 1;
      chleny.push(proizv());
    }
    return chleny.length === 1 ? pervyy : { t: 'summa', chleny, znaki };
  }

  const nachaloAtoma = () => {
    const l = vid();
    if (l === undefined) return false;
    if (l.k !== 'znak') return true;
    return l.s === '(' || l.s === '{';
  };

  function proizv(): Uzel {
    let lev: Uzel = drobUzel();
    let mnozh: Uzel[] = [lev];
    let tochki: boolean[] = [];
    const sobrat = (): Uzel => (mnozh.length === 1 ? mnozh[0]! : { t: 'proizv', mnozh, tochki });
    for (;;) {
      if (znak('*')) {
        i += 1;
        mnozh.push(drobUzel());
        tochki.push(true);
      } else if (znak(':')) {
        i += 1;
        lev = { t: 'delenie', a: sobrat(), b: drobUzel() };
        mnozh = [lev];
        tochki = [];
      } else if (nachaloAtoma()) {
        mnozh.push(drobUzel());
        tochki.push(false);
      } else {
        return sobrat();
      }
    }
  }

  function drobUzel(): Uzel {
    const chisl = stepenUzel();
    if (!znak('/')) return chisl;
    i += 1;
    return { t: 'drob', chisl, znam: stepenUzel() };
  }

  function stepenUzel(): Uzel {
    const osn = atom();
    if (!znak('^')) return osn;
    i += 1;
    let z = 1;
    if (znak('-')) {
      z = -1;
      i += 1;
    }
    const l = vid();
    if (l?.k !== 'chislo' || l.s.includes('.')) throw new Error(`Показатель — целое: «${s}»`);
    i += 1;
    return { t: 'stepen', osn, n: z * Number(l.s) };
  }

  function atom(): Uzel {
    const l = vid();
    if (l === undefined) throw new Error(`Обрыв записи «${s}»`);
    i += 1;
    if (l.k === 'chislo') return { t: 'chislo', zapis: l.s };
    if (l.k === 'bukva') return { t: 'bukva', b: l.s };
    if (l.k === 'sqrt') {
      zhdat('(');
      const pod = summa();
      zhdat(')');
      return { t: 'koren', pod };
    }
    if (l.s === '(') {
      const v = summa();
      zhdat(')');
      return { t: 'skobki', v };
    }
    if (l.s === '{') {
      const v = summa();
      zhdat('}');
      return { t: 'gruppa', v };
    }
    throw new Error(`Лишний знак «${l.s}» в «${s}»`);
  }

  const u = summa();
  if (i !== L.length) throw new Error(`Хвост записи в «${s}»`);
  return u;
}

/* ── TeX ──────────────────────────────────────────────────────── */

/** TeX дерева: скобки и знаки — ровно как в записи. */
export function texUzla(u: Uzel): string {
  switch (u.t) {
    case 'chislo':
      return u.zapis.replace('.', '{,}');
    case 'bukva':
      return u.b;
    case 'stepen': {
      const n = String(u.n);
      return `${texUzla(u.osn)}^{${n}}`;
    }
    case 'koren':
      return `\\sqrt{${texUzla(u.pod)}}`;
    case 'skobki':
      return `\\left(${texUzla(u.v)}\\right)`;
    case 'gruppa':
      return texUzla(u.v);
    case 'drob':
      return `\\frac{${texUzla(u.chisl)}}{${texUzla(u.znam)}}`;
    case 'proizv':
      return u.mnozh
        .map((m, k) => (k === 0 ? '' : u.tochki[k - 1] ? ' \\cdot ' : ' ') + texUzla(m))
        .join('');
    case 'delenie':
      return `${texUzla(u.a)} : ${texUzla(u.b)}`;
    case 'summa':
      return u.chleny
        .map((c, k) => (k === 0 ? '' : u.znaki[k - 1] === '+' ? ' + ' : ' - ') + texUzla(c))
        .join('');
    case 'minus':
      return `-${texUzla(u.v)}`;
  }
}

/** TeX записи: tex('sqrt({64a^10}/{a^6})') → \sqrt{\frac{64a^{10}}{a^{6}}}. */
export const tex = (zapis: string) => texUzla(razobrat(zapis));

/* ── Числа вида q₀ + q₁√d₁ + … ────────────────────────────────── */

/** Ключ — число под корнем без квадратов (1 — рациональная часть). */
export type Irr = ReadonlyMap<bigint, Drob>;

const MALYE_PROSTYE: bigint[] = (() => {
  const r: bigint[] = [];
  for (let n = 2; n < 2000; n += 1) {
    if (r.every((p) => n % Number(p) !== 0)) r.push(BigInt(n));
  }
  return r;
})();

/** n = vne² · pod, pod без квадратов (n > 0). */
export function vynesti(n: bigint): { vne: bigint; pod: bigint } {
  let vne = 1n;
  let pod = 1n;
  let m = n;
  for (const p of MALYE_PROSTYE) {
    if (p * p > m) break;
    let k = 0;
    while (m % p === 0n) {
      m /= p;
      k += 1;
    }
    for (let j = 0; j < Math.floor(k / 2); j += 1) vne *= p;
    if (k % 2 === 1) pod *= p;
  }
  if (m > 1n) {
    const r = isqrt(m);
    if (r * r === m) vne *= r;
    else pod *= m;
  }
  return { vne, pod };
}

function chistoe(m: Map<bigint, Drob>): Irr {
  for (const [k, v] of m) if (v.p === 0n) m.delete(k);
  return m;
}

export const irr = (q: Drob): Irr => chistoe(new Map([[1n, q]]));

/** √q для неотрицательной дроби q: √(p/q) = √(pq)/q. */
export function irrKoren(q: Drob): Irr {
  if (q.p < 0n) throw new Error('Корень из отрицательного числа');
  if (q.p === 0n) return new Map();
  const { vne, pod } = vynesti(q.p * q.q);
  return chistoe(new Map([[pod, drob(vne, q.q)]]));
}

export function irrSlozh(a: Irr, b: Irr): Irr {
  const m = new Map(a);
  for (const [k, v] of b) m.set(k, slozh(m.get(k) ?? NOL, v));
  return chistoe(m);
}

export const irrMinus = (a: Irr): Irr =>
  new Map([...a].map(([k, v]) => [k, drob(-v.p, v.q)] as const));

export function irrUmn(a: Irr, b: Irr): Irr {
  let m: Irr = new Map();
  for (const [k1, v1] of a) {
    for (const [k2, v2] of b) {
      const g = (() => {
        let x = k1;
        let y = k2;
        while (y !== 0n) [x, y] = [y, x % y];
        return x;
      })();
      /* √k1·√k2 = g·√(k1k2/g²): k1 и k2 без квадратов. */
      const pod = (k1 / g) * (k2 / g);
      m = irrSlozh(m, new Map([[pod, umn(umn(v1, v2), drob(g))]]));
    }
  }
  return m;
}

/** Рациональное ли число и какое. */
export function racionalnoe(a: Irr): Drob | null {
  if (a.size === 0) return NOL;
  if (a.size === 1 && a.has(1n)) return a.get(1n)!;
  return null;
}

/** Знак числа: −1, 0, 1 (точно — для одного-двух слагаемых). */
export function irrZnak(a: Irr): number {
  const ch = [...a];
  if (ch.length === 0) return 0;
  const zn = (q: Drob) => (q.p < 0n ? -1 : 1);
  if (ch.length === 1) return zn(ch[0]![1]);
  if (ch.length === 2) {
    const [[k1, v1], [k2, v2]] = ch as [[bigint, Drob], [bigint, Drob]];
    if (zn(v1) === zn(v2)) return zn(v1);
    /* Сравним квадраты модулей: v1²k1 и v2²k2. */
    const kv1 = umn(umn(v1, v1), drob(k1));
    const kv2 = umn(umn(v2, v2), drob(k2));
    const s = sravnit(kv1, kv2);
    return s === 0 ? 0 : s > 0 ? zn(v1) : zn(v2);
  }
  const x = ch.reduce((s, [k, v]) => s + (Number(v.p) / Number(v.q)) * Math.sqrt(Number(k)), 0);
  return Math.sign(x);
}

/** 1/a: рациональное, одно слагаемое или a + b√d (сопряжённое). */
export function irrObr(a: Irr): Irr {
  const ch = [...a];
  if (ch.length === 0) throw new Error('Деление на ноль');
  if (ch.length === 1) {
    const [k, v] = ch[0]!;
    /* 1/(v√k) = √k/(v·k). */
    return new Map([[k, del(ODIN, umn(v, drob(k)))]]);
  }
  if (ch.length === 2 && a.has(1n)) {
    const r = a.get(1n)!;
    const [k, v] = ch.find(([kk]) => kk !== 1n)!;
    /* 1/(r + v√k) = (r − v√k)/(r² − v²k). */
    const n = vych(umn(r, r), umn(umn(v, v), drob(k)));
    return new Map([
      [1n, del(r, n)],
      [k, del(drob(-v.p, v.q), n)],
    ]);
  }
  throw new Error('Обратное к сумме нескольких корней не нужно в задании 8');
}

export function irrStepen(a: Irr, n: number): Irr {
  if (n < 0) return irrStepen(irrObr(a), -n);
  let r: Irr = irr(ODIN);
  for (let i = 0; i < n; i += 1) r = irrUmn(r, a);
  return r;
}

/** Арифметический корень: из рационального или из r + v√k (полный квадрат). */
export function irrKorenIz(a: Irr): Irr {
  const q = racionalnoe(a);
  if (q !== null) return irrKoren(q);
  const ch = [...a];
  if (ch.length === 2 && a.has(1n)) {
    const r = a.get(1n)!;
    const [k, v] = ch.find(([kk]) => kk !== 1n)!;
    /* (c + e√k)² = c² + e²k + 2ce√k: c² — корень уравнения
       t² − r·t + v²k/4 = 0. */
    const D = vych(umn(r, r), umn(umn(v, v), drob(k)));
    const kd = koren(D);
    if (kd !== null) {
      for (const c2 of [del(slozh(r, kd), drob(2)), del(vych(r, kd), drob(2))]) {
        const c = koren(c2);
        if (c === null || c.p === 0n) continue;
        const e = del(v, umn(drob(2), c));
        let x: Irr = chistoe(
          new Map([
            [1n, c],
            [k, e],
          ]),
        );
        if (irrZnak(x) < 0) x = irrMinus(x);
        return x;
      }
    }
  }
  throw new Error('Корень не извлекается точно');
}

/* ── Значение дерева ──────────────────────────────────────────── */

/** Значение буквы: «5», «-2», «2 4/13», «1/13», «0.9», «sqrt(2)». */
export function znachenie(s: string): Irr {
  const t = s.trim();
  const sq = /^sqrt\((\d+)\)$/.exec(t);
  if (sq) return irrKoren(drob(BigInt(sq[1]!)));
  const sm = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(t);
  if (sm) {
    const z = sm[1] === '-' ? -1n : 1n;
    const q = BigInt(sm[4]!);
    return irr(drob(z * (BigInt(sm[2]!) * q + BigInt(sm[3]!)), q));
  }
  const dr = /^(-?\d+)\/(\d+)$/.exec(t);
  if (dr) return irr(drob(BigInt(dr[1]!), BigInt(dr[2]!)));
  return irr(desyatichnaya(t));
}

/** «0.9» → 9/10, «-12» → −12. */
export function desyatichnaya(s: string): Drob {
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) throw new Error(`Не число: «${s}»`);
  const d = m[3] ?? '';
  const z = m[1] === '-' ? -1n : 1n;
  return drob(z * BigInt(m[2]! + d), 10n ** BigInt(d.length));
}

export function vychislit(u: Uzel, pri: Readonly<Record<string, string>> = {}): Irr {
  const v = (x: Uzel) => vychislit(x, pri);
  switch (u.t) {
    case 'chislo':
      return irr(desyatichnaya(u.zapis));
    case 'bukva': {
      const z = pri[u.b];
      if (z === undefined) throw new Error(`Нет значения буквы ${u.b}`);
      return znachenie(z);
    }
    case 'stepen':
      return irrStepen(v(u.osn), u.n);
    case 'koren': {
      const x = v(u.pod);
      if (irrZnak(x) < 0) throw new Error('Корень из отрицательного числа');
      return irrKorenIz(x);
    }
    case 'skobki':
    case 'gruppa':
      return v(u.v);
    case 'drob':
      return irrUmn(v(u.chisl), irrObr(v(u.znam)));
    case 'proizv':
      return u.mnozh.map(v).reduce((a, b) => irrUmn(a, b));
    case 'delenie':
      return irrUmn(v(u.a), irrObr(v(u.b)));
    case 'summa':
      return u.chleny
        .map(v)
        .reduce((a, b, k) => irrSlozh(a, u.znaki[k - 1] === '+' ? b : irrMinus(b)));
    case 'minus':
      return irrMinus(v(u.v));
  }
}

/** Точное значение записи — рациональное, иначе ошибка. */
export function znachenieZapisi(zapis: string, pri: Readonly<Record<string, string>> = {}): Drob {
  const x = vychislit(razobrat(zapis), pri);
  const q = racionalnoe(x);
  if (q === null) throw new Error(`Значение «${zapis}» иррационально`);
  return q;
}

/** TeX значения буквы: «2\frac{4}{13}», «-2», «\sqrt{2}», «0{,}9». */
export function texZnacheniya(s: string): string {
  const t = s.trim();
  const sq = /^sqrt\((\d+)\)$/.exec(t);
  if (sq) return `\\sqrt{${sq[1]}}`;
  const sm = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(t);
  if (sm) return `${sm[1]}${sm[2]}\\frac{${sm[3]}}{${sm[4]}}`;
  const dr = /^(-?)(\d+)\/(\d+)$/.exec(t);
  if (dr) return `${dr[1]}\\frac{${dr[2]}}{${dr[3]}}`;
  return texChisla(desyatichnaya(t));
}

