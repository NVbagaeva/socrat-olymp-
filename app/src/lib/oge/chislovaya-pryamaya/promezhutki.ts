/**
 * Задание 7, группа «Число и промежуток» (без рисунка): между какими
 * целыми заключено число, какому промежутку принадлежит, какое число
 * лежит между двумя дробями, какое принадлежит отрезку, сколько целых
 * между двумя корнями.
 *
 * Дроби сравниваются крест-накрест, корни — по квадратам (drob.ts):
 * √n лежит между k и k+1 ⇔ k² < n < (k+1)².
 */

import type { Sluchay } from '@/lib/oge/chisla';
import {
  desyatichnaya,
  drob,
  izDesyatichnoy,
  korenVniz,
  kvadrat,
  nod,
  nok,
  pol,
  smeshannoe,
  sravnit,
  texDes,
  texDrobi,
  texZnacheniya,
  type Drob,
} from './drob';
import { edinstvennyy, f, klyuchNomera, poka } from './obshchee';
import type { Zadacha } from './tipy';

const para = ([a, b]: readonly [number, number]) => `${f(String(a))} и ${f(String(b))}`;
const otrezok = (a: string, b: string) => f(`[${a};\\,${b}]`);

/* ══ Между какими целыми заключено число: дробь ═════════════════ */

export interface DannyeMezhduCelymiDrob {
  x: Drob;
  varianty: readonly (readonly [number, number])[];
}

export function sobratMezhduCelymiDrob(d: DannyeMezhduCelymiDrob): Zadacha {
  if (d.x.p % d.x.q === 0) throw new Error('mezhdu-celymi-drob: целое число');
  const j = edinstvennyy(
    d.varianty.map(([a, b]) => sravnit(drob(a), d.x) < 0 && sravnit(d.x, drob(b)) < 0),
    'mezhdu-celymi-drob',
  );
  const k = pol(d.x);
  const X = texDrobi(d.x);
  return {
    tip: 'mezhdu-celymi-drob',
    tekst: `Между какими целыми числами заключено число ${f(X)}?`,
    varianty: d.varianty.map(para),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Выделим целую часть: ${f(`${X}=${smeshannoe(d.x)}`)}.`,
      `${f(`${k}<${smeshannoe(d.x)}<${k + 1}`)}, значит, ${f(`${k}<${X}<${k + 1}`)}.`,
      `Это пара ${para([k, k + 1])} — вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyeMezhduCelymiDrob(r: Sluchay): DannyeMezhduCelymiDrob {
  return poka(
    r,
    (r) => {
      const q = r.ot(7, 19);
      const k = r.ot(5, 14);
      const p = k * q + r.ot(1, q - 1);
      if (nod(p, q) !== 1) return null;
      const minus = r.ot(0, 2) === 0;
      const x = drob(minus ? -p : p, q);
      const kx = pol(x);
      const s = r.ot(0, 3);
      /* Четыре пары подряд, верная — на месте s. */
      const pary = [0, 1, 2, 3].map((i) => [kx - s + i, kx - s + i + 1] as const);
      /* У ФИПИ отрицательные пары — от нуля вглубь: «−11 и −10», «−12 и −11»… */
      return { x, varianty: minus ? pary.reverse() : pary };
    },
    'mezhdu-celymi-drob',
  );
}

/* ══ Между какими целыми заключено число: корень ════════════════ */

export interface DannyeMezhduCelymiKoren {
  n: number;
  varianty: readonly (readonly [number, number])[];
}

export function sobratMezhduCelymiKoren(d: DannyeMezhduCelymiKoren): Zadacha {
  if (kvadrat(d.n)) throw new Error('mezhdu-celymi-koren: полный квадрат');
  const j = edinstvennyy(
    d.varianty.map(([a, b]) => a >= 0 && a * a < d.n && d.n < b * b),
    'mezhdu-celymi-koren',
  );
  const k = korenVniz(d.n);
  const lovushka = d.varianty.find(([a, b]) => a === d.n - 1 && b === d.n + 1);
  return {
    tip: 'mezhdu-celymi-koren',
    tekst: `Между какими целыми числами заключено число ${f(`\\sqrt{${d.n}}`)}?`,
    varianty: d.varianty.map(para),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Ближайшие к ${d.n} квадраты: ${f(`${k}^2=${k * k}`)} и ${f(`${k + 1}^2=${(k + 1) ** 2}`)}. Значит, ${f(
        `${k}=\\sqrt{${k * k}}`,
      )}, ${f(`${k + 1}=\\sqrt{${(k + 1) ** 2}}`)}.`,
      `${f(`\\sqrt{${k * k}}<\\sqrt{${d.n}}<\\sqrt{${(k + 1) ** 2}}`)}, то есть ${f(`${k}<\\sqrt{${d.n}}<${k + 1}`)} — вариант ${j + 1}.`,
      ...(lovushka === undefined
        ? []
        : [
            `Пара ${para(lovushka)} — ловушка: между этими числами само ${d.n}, а не ${f(`\\sqrt{${d.n}}`)}.`,
          ]),
    ],
  };
}

export function sluchaynyeMezhduCelymiKoren(r: Sluchay): DannyeMezhduCelymiKoren {
  return poka(
    r,
    (r) => {
      const n = r.ot(11, 99);
      if (kvadrat(n)) return null;
      const k = korenVniz(n);
      const vernaya = [k, k + 1] as const;
      /* Ловушки задачника: n−1 и n+1; около половины или трети n; соседняя пара. */
      const pol2 = Math.floor(n / 2);
      const tret = Math.round(n / 3);
      const lovushki: (readonly [number, number])[] = [
        [n - 1, n + 1],
        r.iz([
          [pol2, pol2 + 1],
          [tret - 1, tret + 1],
        ] as const),
        r.iz([
          [k + 1, k + 2],
          [k - 1, k],
          [Math.max(1, Math.floor(k / 2)), Math.max(1, Math.floor(k / 2)) + 1],
        ] as const),
      ];
      const vse = [vernaya, ...lovushki];
      if (new Set(vse.map((p) => p.join())).size !== 4) return null;
      if (vse.some(([a]) => a <= 0)) return null;
      /* Ловушка не должна случайно оказаться верной (√11 между 3 и 5). */
      if (lovushki.some(([a, b]) => a * a < n && n < b * b)) return null;
      return { n, varianty: r.peremeshat(vse) };
    },
    'mezhdu-celymi-koren',
  );
}

/* ══ Какому промежутку принадлежит дробь (десятые) ══════════════ */

export interface DannyePromezhutokDrob {
  x: Drob;
  /** Концы промежутков в десятичной записи: [«0,4», «0,5»]. */
  varianty: readonly (readonly [string, string])[];
}

export function sobratPromezhutokDrob(d: DannyePromezhutokDrob): Zadacha {
  const vnutri = d.varianty.map(
    ([a, b]) => sravnit(izDesyatichnoy(a), d.x) <= 0 && sravnit(d.x, izDesyatichnoy(b)) <= 0,
  );
  const j = edinstvennyy(vnutri, 'promezhutok-drob');
  const [a, b] = d.varianty[j]!;
  const A = izDesyatichnoy(a);
  const B = izDesyatichnoy(b);
  const L = nok(nok(A.q, B.q), d.x.q);
  const v = (z: Drob) => `\\frac{${(z.p * L) / z.q}}{${L}}`;
  const X = texDrobi(d.x);
  return {
    tip: 'promezhutok-drob',
    tekst: `Какому из данных промежутков принадлежит число ${f(X)}?`,
    varianty: d.varianty.map(([p, q]) => otrezok(texDes(p), texDes(q))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Разделим уголком: ${f(`${X}=${texZnacheniya(d.x)}`)}.`,
      `Проверим точно, общим знаменателем ${L}: ${f(`${texDes(a)}=${v(A)}`)}, ${f(`${X}=${v(d.x)}`)}, ${f(
        `${texDes(b)}=${v(B)}`,
      )}.`,
      `${f(`${v(A)}<${v(d.x)}<${v(B)}`)}, значит, ${f(`${texDes(a)}<${X}<${texDes(b)}`)} — промежуток ${otrezok(
        texDes(a),
        texDes(b),
      )}, вариант ${j + 1}.`,
    ],
  };
}

const desyat = (j: number) => desyatichnaya(drob(j, 10))!;

export function sluchaynyePromezhutokDrob(r: Sluchay): DannyePromezhutokDrob {
  return poka(
    r,
    (r) => {
      const q = r.iz([3, 6, 7, 9, 11, 12, 13, 14, 15, 17, 19]);
      const p = r.ot(1, q - 1);
      if (nod(p, q) !== 1) return null;
      const t = (10 * p) % q;
      /* Не на конце промежутка и не вплотную к нему. */
      if (20 * t < 3 * q || 20 * t > 17 * q) return null;
      const j = Math.floor((10 * p) / q);
      const s = r.ot(0, 3);
      const start = j - s;
      if (start < 0 || start + 4 > 10) return null;
      const varianty = [0, 1, 2, 3].map((i) => [desyat(start + i), desyat(start + i + 1)] as const);
      return { x: drob(p, q), varianty };
    },
    'promezhutok-drob',
  );
}

/* ══ Какому промежутку принадлежит корень ═══════════════════════ */

export interface DannyePromezhutokKoren {
  n: number;
  varianty: readonly (readonly [number, number])[];
}

export function sobratPromezhutokKoren(d: DannyePromezhutokKoren): Zadacha {
  const j = edinstvennyy(
    d.varianty.map(([a, b]) => a * a <= d.n && d.n <= b * b),
    'promezhutok-koren',
  );
  const [a, b] = d.varianty[j]!;
  return {
    tip: 'promezhutok-koren',
    tekst: `Какому из данных промежутков принадлежит число ${f(`\\sqrt{${d.n}}`)}?`,
    varianty: d.varianty.map(([p, q]) => otrezok(String(p), String(q))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Запишем целые как корни: ${d.varianty
        .flatMap(([p]) => [p])
        .concat(d.varianty.at(-1)![1])
        .map((c) => f(`${c}=\\sqrt{${c * c}}`))
        .join(', ')}.`,
      `${f(`\\sqrt{${a * a}}<\\sqrt{${d.n}}<\\sqrt{${b * b}}`)}, значит, ${f(`${a}<\\sqrt{${d.n}}<${b}`)}.`,
      `Это промежуток ${otrezok(String(a), String(b))} — вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyePromezhutokKoren(r: Sluchay): DannyePromezhutokKoren {
  return poka(
    r,
    (r) => {
      const n = r.ot(10, 99);
      if (kvadrat(n)) return null;
      const k = korenVniz(n);
      const start = k - r.ot(0, 3);
      if (start < 1) return null;
      return { n, varianty: [0, 1, 2, 3].map((i) => [start + i, start + i + 1] as const) };
    },
    'promezhutok-koren',
  );
}

/* ══ Какое число заключено между двумя дробями ══════════════════ */

export interface DannyeMezhduDrobyami {
  a: Drob;
  b: Drob;
  /** Десятичные варианты: «2,1», «3». */
  varianty: readonly string[];
}

export function sobratMezhduDrobyami(d: DannyeMezhduDrobyami): Zadacha {
  const [lo, hi] = sravnit(d.a, d.b) < 0 ? [d.a, d.b] : [d.b, d.a];
  const zn = d.varianty.map(izDesyatichnoy);
  const j = edinstvennyy(
    zn.map((z) => sravnit(lo, z) < 0 && sravnit(z, hi) < 0),
    'mezhdu-drobyami',
  );
  const ne = d.varianty
    .map((s, i) => ({ s, z: zn[i]!, i }))
    .filter((v) => v.i !== j)
    .map((v) =>
      sravnit(v.z, lo) <= 0
        ? `${f(texDes(v.s))} — не больше ${f(texDrobi(lo))}`
        : `${f(texDes(v.s))} — не меньше ${f(texDrobi(hi))}`,
    );
  return {
    tip: 'mezhdu-drobyami',
    tekst: `Какое из следующих чисел заключено между числами ${f(texDrobi(d.a))} и ${f(texDrobi(d.b))}?`,
    varianty: d.varianty.map((s) => f(texDes(s))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Переведём дроби в десятичные: ${f(`${texDrobi(d.a)}=${texZnacheniya(d.a)}`)}, ${f(
        `${texDrobi(d.b)}=${texZnacheniya(d.b)}`,
      )}.`,
      `${f(`${texZnacheniya(lo)}<${texDes(d.varianty[j]!)}<${texZnacheniya(hi)}`)} — подходит ${f(texDes(d.varianty[j]!))}.`,
      `Остальные — нет: ${ne.join('; ')}. Ответ — вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyeMezhduDrobyami(r: Sluchay): DannyeMezhduDrobyami {
  return poka(
    r,
    (r) => {
      const t = r.ot(5, 29);
      const T = drob(t, 10);
      const LO = drob(t - 1, 10);
      const HI = drob(t + 1, 10);
      /* Дробь в (t − 0,1; t) и дробь в (t; t + 0,1), не целые и несократимые. */
      const najti = (ot: Drob, ddo: Drob): Drob | null => {
        const kandidaty: Drob[] = [];
        for (let q = 3; q <= 19; q += 1) {
          for (let p = 1; p <= 60; p += 1) {
            const x = drob(p, q);
            if (nod(p, q) !== 1 || q === 1) continue;
            if (sravnit(ot, x) < 0 && sravnit(x, ddo) < 0 && desyatichnaya(x) === null)
              kandidaty.push(x);
          }
        }
        return kandidaty.length === 0 ? null : r.iz(kandidaty);
      };
      const a = najti(LO, T);
      const b = najti(T, HI);
      if (a === null || b === null) return null;
      const s = r.ot(0, 3);
      const varianty = [0, 1, 2, 3].map((i) => desyatichnaya(drob(t - s + i, 10))!);
      return { a, b, varianty };
    },
    'mezhdu-drobyami',
  );
}

/* ══ Какое из чисел принадлежит отрезку: дроби ══════════════════ */

export interface DannyeOtrezokDrob {
  otrezok: readonly [number, number];
  varianty: readonly Drob[];
}

export function sobratOtrezokDrob(d: DannyeOtrezokDrob): Zadacha {
  const [a, b] = d.otrezok;
  const q = d.varianty[0]!.q;
  if (d.varianty.some((v) => v.q !== q)) throw new Error('otrezok-drob: знаменатели разные');
  const j = edinstvennyy(
    d.varianty.map((v) => sravnit(drob(a), v) <= 0 && sravnit(v, drob(b)) <= 0),
    'otrezok-drob',
  );
  const A = texDrobi(drob(a * q, q));
  const B = texDrobi(drob(b * q, q));
  const V = texDrobi(d.varianty[j]!);
  return {
    tip: 'otrezok-drob',
    tekst: `Какое из данных чисел принадлежит отрезку ${otrezok(String(a), String(b))}?`,
    varianty: d.varianty.map((v) => f(texDrobi(v))),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Запишем концы отрезка со знаменателем ${q}: ${f(`${a}=${A}`)}, ${f(`${b}=${B}`)}.`,
      `На отрезке лежат дроби с числителем от ${f(String(a * q))} до ${f(String(b * q))}: ${f(`${A}<${V}<${B}`)}.`,
      `Проверим выделением целой части: ${f(`${V}=${smeshannoe(d.varianty[j]!)}`)} — между ${a} и ${b}. Ответ — вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyeOtrezokDrob(r: Sluchay): DannyeOtrezokDrob {
  return poka(
    r,
    (r) => {
      const q = r.ot(7, 19);
      const minus = r.ot(0, 2) === 0;
      const k = r.ot(3, 8);
      /* Положительный отрезок [k; k+1] или отрицательный [−k−1; −k]. */
      const [a, b] = minus ? [-k - 1, -k] : [k, k + 1];
      const pV = a * q + r.ot(1, q - 1);
      if (nod(pV, q) !== 1) return null;
      /* Отвлекающие: соседние единичные отрезки и «чуть за краем». */
      const vne: number[] = [];
      for (let p = (a - 2) * q + 1; p < (b + 2) * q; p += 1) {
        if (p >= a * q && p <= b * q) continue;
        if (p % q === 0 || nod(p, q) !== 1 || p === 0) continue;
        if (minus ? p >= 0 : p <= 0) continue;
        vne.push(p);
      }
      const vybor = r.peremeshat(vne).slice(0, 3);
      if (vybor.length < 3) return null;
      const ps = [pV, ...vybor];
      /* Порядок записи — по модулю числителя, как у ФИПИ. */
      ps.sort((x, y) => Math.abs(x) - Math.abs(y));
      if (minus && r.ot(0, 1) === 0) ps.reverse();
      return { otrezok: [a, b] as const, varianty: ps.map((p) => drob(p, q)) };
    },
    'otrezok-drob',
  );
}

/* ══ Какое из чисел принадлежит отрезку: корни ══════════════════ */

export interface DannyeOtrezokKoren {
  otrezok: readonly [number, number];
  varianty: readonly number[];
}

export function sobratOtrezokKoren(d: DannyeOtrezokKoren): Zadacha {
  const [a, b] = d.otrezok;
  const j = edinstvennyy(
    d.varianty.map((n) => a * a <= n && n <= b * b),
    'otrezok-koren',
  );
  const n = d.varianty[j]!;
  const lovushki = d.varianty.filter((m) => m === a || m === b);
  return {
    tip: 'otrezok-koren',
    tekst: `Какое из данных чисел принадлежит промежутку ${otrezok(String(a), String(b))}?`,
    varianty: d.varianty.map((m) => f(`\\sqrt{${m}}`)),
    klyuch: klyuchNomera(j),
    reshenie: [
      `Запишем концы как корни: ${f(`${a}=\\sqrt{${a * a}}`)}, ${f(`${b}=\\sqrt{${b * b}}`)}. Под корнем должно быть число от ${a * a} до ${b * b}.`,
      `${f(`\\sqrt{${a * a}}<\\sqrt{${n}}<\\sqrt{${b * b}}`)}, значит, ${f(`${a}<\\sqrt{${n}}<${b}`)} — вариант ${j + 1}.`,
      ...(lovushki.length === 0
        ? []
        : [
            `${lovushki.map((m) => f(`\\sqrt{${m}}`)).join(' и ')} — ловушка: под корнем те же числа, что на концах промежутка, но ${lovushki
              .map((m) => f(`\\sqrt{${m}}<${korenVniz(m) + 1}`))
              .join(', ')}.`,
          ]),
    ],
  };
}

export function sluchaynyeOtrezokKoren(r: Sluchay): DannyeOtrezokKoren {
  return poka(
    r,
    (r) => {
      const k = r.ot(4, 9);
      const lo = k * k;
      const hi = (k + 1) ** 2;
      const vnutri = r.ot(lo + 1, hi - 1);
      /* Вне промежутка: ниже k² (но больше k+1) или выше (k+1)². */
      const vne = r.ot(0, 1) === 0 ? r.ot(k + 2, lo - 1) : r.ot(hi + 1, hi + 2 * k);
      const varianty = [k, k + 1, vnutri, vne];
      if (new Set(varianty).size !== 4 || varianty.some((m) => kvadrat(m))) return null;
      return { otrezok: [k, k + 1] as const, varianty: varianty.sort((x, y) => x - y) };
    },
    'otrezok-koren',
  );
}

/* ══ Сколько целых чисел между двумя корнями ═══════════════════ */

/** Число k√n (k = 1 — просто √n). */
export interface Koren {
  k: number;
  n: number;
}

export interface DannyeCelyeMezhduKornyami {
  a: Koren;
  b: Koren;
}

const texKornya = (c: Koren) => (c.k === 1 ? `\\sqrt{${c.n}}` : `${c.k}\\sqrt{${c.n}}`);
const podKornem = (c: Koren) => c.k * c.k * c.n;

/** Целые m с A < m² < B — точно, по квадратам (m > 0). */
export function celyeMezhdu(A: number, B: number): number[] {
  const res: number[] = [];
  for (let m = 1; m * m < B; m += 1) if (m * m > A) res.push(m);
  return res;
}

export function sobratCelyeMezhduKornyami(d: DannyeCelyeMezhduKornyami): Zadacha {
  const A = podKornem(d.a);
  const B = podKornem(d.b);
  if (A >= B || kvadrat(A) || kvadrat(B))
    throw new Error('celye-mezhdu-kornyami: нужны A < B, не квадраты');
  const celye = celyeMezhdu(A, B);
  const vnesti = [d.a, d.b]
    .filter((c) => c.k !== 1)
    .map((c) => f(`${texKornya(c)}=\\sqrt{${c.k}^2\\cdot${c.n}}=\\sqrt{${podKornem(c)}}`));
  const spisok = celye.map((m) => String(m));
  const kv = celye.map((m) => String(m * m));
  return {
    tip: 'celye-mezhdu-kornyami',
    tekst: `Сколько целых чисел расположено между ${f(texKornya(d.a))} и ${f(texKornya(d.b))}?`,
    klyuch: { tip: 'chislo', otvet: String(celye.length) },
    reshenie: [
      ...(vnesti.length === 0 ? [] : [`Внесём множитель под корень: ${vnesti.join(', ')}.`]),
      `Целое число ${f('m')} лежит между ${f(`\\sqrt{${A}}`)} и ${f(`\\sqrt{${B}}`)}, если ${f(`${A}<m^2<${B}`)}.`,
      `Квадраты между ${A} и ${B}: ${f(kv.join(',\\ '))} — это квадраты чисел ${f(spisok.join(',\\ '))}.`,
      `Целых чисел между корнями — ${celye.length}.`,
    ],
  };
}

export function sluchaynyeCelyeMezhduKornyami(r: Sluchay): DannyeCelyeMezhduKornyami {
  return poka(
    r,
    (r) => {
      const prostye = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15];
      const s = r.ot(0, 1) === 0;
      let a: Koren;
      let b: Koren;
      if (s) {
        /* Просто корни: √5 и √95. */
        a = { k: 1, n: r.ot(3, 30) };
        b = { k: 1, n: r.ot(a.n + 20, 150) };
      } else {
        /* С множителями: 2√5 и 5√2. */
        a = { k: r.ot(2, 6), n: r.iz(prostye) };
        b = { k: r.ot(2, 11), n: r.iz(prostye) };
      }
      const A = podKornem(a);
      const B = podKornem(b);
      if (A >= B || kvadrat(A) || kvadrat(B) || B > 300) return null;
      const n = celyeMezhdu(A, B).length;
      if (n < 1 || n > 9) return null;
      return { a, b };
    },
    'celye-mezhdu-kornyami',
  );
}
