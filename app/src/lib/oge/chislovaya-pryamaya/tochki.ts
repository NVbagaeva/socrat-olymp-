/**
 * Задание 7, группа «Точка и число»: какая из точек A–D соответствует
 * дроби или корню, какое из чисел отмечено точкой, порядок десятичных
 * дробей и дробей с одинаковым числителем, шкала с дробными делениями.
 *
 * Положение точки на рисунке задаёт клетку — участок между штрихами или
 * половину деления; ответ — та точка (тот вариант), что лежит в одной
 * клетке с числом. Принадлежность клетке проверяется точно.
 */

import type { Sluchay } from '@/lib/oge/chisla';
import {
  desyatichnaya,
  drob,
  izDesyatichnoy,
  kvadrat,
  naEkran,
  nachaloDrobi,
  nod,
  nok,
  pol,
  smeshannoe,
  sokratit,
  sravnit,
  sravnitKoren,
  texDes,
  texDrobi,
  texZnacheniya,
  type Drob,
} from './drob';
import {
  edinstvennyy,
  f,
  klyuchNomera,
  poka,
  SLEVA,
  SLEVA_CHISLO,
  VARIANTY_ABCD,
} from './obshchee';
import {
  BUKVY_TOCHEK,
  celyeShtrikhi,
  podpisChisla,
  poPoryadku,
  pryamayaBezShtrikhov,
  tochkaABCD,
} from './risunok';
import type { Pryamaya, Shtrikh, Zadacha } from './tipy';

const texD = (d: Drob) => texDes(desyatichnaya(d)!);
/** «6,5» для половин: 13/2 → «6{,}5». */
const polovina = (dvoyki: number) => texD(drob(dvoyki, 2));
/** Квадрат половины: (13/2)² → «42{,}25». */
const kvadratPoloviny = (dvoyki: number) => texD(drob(dvoyki * dvoyki, 4));

/* ══ Точки A–D между целыми: какая — дробь / корень ═════════════ */

/**
 * Рисунок задачника: подписаны три целых k, k+1, k+2, точки A–D стоят
 * по одной в каждой половине деления (k+¼, k+¾, k+1¼, k+1¾).
 */
function risunokChetvertey(k: number, opisanie: string): Pryamaya {
  return {
    ot: k - 0.55,
    do: k + 2.7,
    shtrikhi: celyeShtrikhi(k, k + 2, 'vse'),
    tochki: BUKVY_TOCHEK.map((b, i) => tochkaABCD(k + 0.25 + 0.5 * i, b)),
    opisanie,
  };
}

export interface DannyeTochkaDrob {
  /** Первое подписанное целое. */
  k: number;
  x: Drob;
}

/** Номер половины деления (0…3), в которой лежит x; null — на границе или вне. */
function polovinaDeleniya(x: Drob, k: number): number | null {
  for (let i = 0; i < 4; i += 1) {
    const lo = drob(2 * k + i, 2);
    const hi = drob(2 * k + i + 1, 2);
    if (sravnit(x, lo) > 0 && sravnit(x, hi) < 0) return i;
  }
  return null;
}

export function sobratTochkaDrob(d: DannyeTochkaDrob): Zadacha {
  const i = polovinaDeleniya(d.x, d.k);
  if (i === null) throw new Error('tochka-drob: число не внутри половины деления');
  const cel = pol(d.x);
  const ost = drob(d.x.p - cel * d.x.q, d.x.q);
  const levaya = sravnit(ost, drob(1, 2)) < 0;
  const lo = 2 * cel + (levaya ? 0 : 1);
  return {
    tip: 'tochka-drob',
    tekst: 'На координатной прямой отмечены точки $A$, $B$, $C$ и $D$.',
    risunok: risunokChetvertey(
      d.k,
      `Координатная прямая, подписаны ${d.k}, ${d.k + 1} и ${d.k + 2}; четыре отмеченные точки — по одной в каждой половине деления.`,
    ),
    vopros: `Одна из них соответствует числу ${f(texDrobi(d.x))}. Какая это точка?`,
    varianty: VARIANTY_ABCD,
    klyuch: klyuchNomera(i),
    reshenie: [
      `Выделим целую часть: ${f(`${texDrobi(d.x)}=${smeshannoe(d.x)}`)}, значит, ${f(`${cel}<${texDrobi(d.x)}<${cel + 1}`)}.`,
      `Сравним дробную часть с половиной: ${f(`${texDrobi(ost)}${levaya ? '<' : '>'}\\frac{1}{2}`)}, ведь ${f(
        `2\\cdot${ost.p}${levaya ? '<' : '>'}${ost.q}`,
      )}. Значит, ${f(`${polovina(lo)}<${texDrobi(d.x)}<${polovina(lo + 1)}`)}.`,
      `Между ${f(polovina(lo))} и ${f(polovina(lo + 1))} лежит точка ${f(BUKVY_TOCHEK[i]!)}.`,
    ],
  };
}

/** Дробная часть далеко от краёв половины деления: [0,15; 0,4] или [0,6; 0,85]. */
function vSeredinePoloviny(r: number, q: number): boolean {
  return (20 * r >= 3 * q && 5 * r <= 2 * q) || (5 * r >= 3 * q && 20 * r <= 17 * q);
}

export function sluchaynyeTochkaDrob(r: Sluchay): DannyeTochkaDrob {
  return poka(
    r,
    (r) => {
      const k = r.ot(3, 10);
      const q = r.ot(7, 19);
      const p = r.ot(k * q + 1, (k + 2) * q - 1);
      if (nod(p, q) !== 1 || !vSeredinePoloviny(p % q, q)) return null;
      return { k, x: drob(p, q) };
    },
    'tochka-drob',
  );
}

export interface DannyeTochkaKoren {
  k: number;
  n: number;
}

/** Номер половины деления для √n (0…3) или null. */
function polovinaKornya(n: number, k: number): number | null {
  for (let i = 0; i < 4; i += 1) {
    if (sravnitKoren(n, drob(2 * k + i, 2)) > 0 && sravnitKoren(n, drob(2 * k + i + 1, 2)) < 0)
      return i;
  }
  return null;
}

export function sobratTochkaKoren(d: DannyeTochkaKoren): Zadacha {
  const i = polovinaKornya(d.n, d.k);
  if (i === null) throw new Error('tochka-koren: корень не внутри половины деления');
  const gr = [0, 1, 2, 3, 4].map((t) => 2 * d.k + t);
  const lo = gr[i]!;
  return {
    tip: 'tochka-koren',
    tekst: 'На координатной прямой отмечены точки $A$, $B$, $C$ и $D$.',
    risunok: risunokChetvertey(
      d.k,
      `Координатная прямая, подписаны ${d.k}, ${d.k + 1} и ${d.k + 2}; четыре отмеченные точки — по одной в каждой половине деления.`,
    ),
    vopros: `Одна из них соответствует числу ${f(`\\sqrt{${d.n}}`)}. Какая это точка?`,
    varianty: VARIANTY_ABCD,
    klyuch: klyuchNomera(i),
    reshenie: [
      `Запишем границы половин делений как корни: ${gr.map((g) => f(`${polovina(g)}=\\sqrt{${kvadratPoloviny(g)}}`)).join(', ')}.`,
      `${f(`\\sqrt{${kvadratPoloviny(lo)}}<\\sqrt{${d.n}}<\\sqrt{${kvadratPoloviny(lo + 1)}}`)}, значит, ${f(
        `${polovina(lo)}<\\sqrt{${d.n}}<${polovina(lo + 1)}`,
      )}.`,
      `На этом участке — точка ${f(BUKVY_TOCHEK[i]!)}.`,
    ],
  };
}

/**
 * √n читается однозначно: не ближе 0,15 деления к штриху целого и не
 * ближе 0,1 к середине деления. Точно, в сотых: (100b + 15)² ≤ 10 000·n.
 */
function korenVSeredine(n: number, k: number): boolean {
  for (let i = 0; i < 4; i += 1) {
    const b100 = 100 * k + 50 * i;
    const [ot, ddo] = i % 2 === 0 ? [15, 40] : [10, 35];
    if (10000 * n >= (b100 + ot) ** 2 && 10000 * n <= (b100 + ddo) ** 2) return true;
  }
  return false;
}

export function sluchaynyeTochkaKoren(r: Sluchay): DannyeTochkaKoren {
  return poka(
    r,
    (r) => {
      const k = r.ot(3, 9);
      const n = r.ot(k * k + 1, (k + 2) ** 2 - 1);
      if (kvadrat(n) || !korenVSeredine(n, k)) return null;
      return { k, n };
    },
    'tochka-koren',
  );
}

/* ══ Какое из чисел отмечено точкой A: дроби ════════════════════ */

export interface DannyeChisloTochkiDrob {
  /** Шкала: десятые доли от 0 до 1 или целые от 0. */
  shkala: 'desyatye' | 'celye';
  /** Положение точки A по рисунку. */
  tochka: Drob;
  varianty: readonly Drob[];
}

/**
 * Клетка числа: на шкале десятых — номер десятой доли, на шкале целых —
 * номер половины деления (у ФИПИ два варианта бывают между одними и
 * теми же целыми: 64/19 и 72/19 — различает их только половина).
 */
const DOLI = { desyatye: 10, celye: 2 } as const;
const kletkaDrobi = (x: Drob, shkala: DannyeChisloTochkiDrob['shkala']) =>
  Math.floor((DOLI[shkala] * x.p) / x.q);

const naGranice = (x: Drob, shkala: DannyeChisloTochkiDrob['shkala']) =>
  (DOLI[shkala] * x.p) % x.q === 0;

const desyataya = (j: number) => texD(drob(j, 10));

export function sobratChisloTochkiDrob(d: DannyeChisloTochkiDrob): Zadacha {
  const { shkala } = d;
  if (naGranice(d.tochka, shkala)) throw new Error('chislo-tochki-drob: точка на штрихе');
  const kl = kletkaDrobi(d.tochka, shkala);
  for (const v of d.varianty)
    if (naGranice(v, shkala)) throw new Error('chislo-tochki-drob: вариант на штрихе');
  const j = edinstvennyy(
    d.varianty.map((v) => kletkaDrobi(v, shkala) === kl),
    'chislo-tochki-drob',
  );
  const N = shkala === 'celye' ? Math.max(9, Math.floor(kl / 2) + 2) : 0;
  const risunok: Pryamaya =
    shkala === 'desyatye'
      ? {
          ot: -0.06,
          do: 1.1,
          shtrikhi: Array.from({ length: 11 }, (_, i): Shtrikh => ({
            x: i / 10,
            podpis: podpisChisla(i === 0 ? '0' : i === 10 ? '1' : `0,${i}`),
          })),
          tochki: [tochkaABCD(naEkran(d.tochka), 'A')],
          opisanie: `Отрезок от 0 до 1 с делениями через 0,1; отмеченная точка между ${desyataya(kl).replace('{,}', ',')} и ${desyataya(kl + 1).replace('{,}', ',')}.`,
        }
      : {
          ot: -0.6,
          do: N + 0.9,
          shtrikhi: celyeShtrikhi(0, N, [0, 1]),
          tochki: [tochkaABCD(naEkran(d.tochka), 'A')],
          opisanie: `Координатная прямая с делениями через единицу, подписаны 0 и 1; отмеченная точка между ${Math.floor(kl / 2)} и ${Math.floor(kl / 2) + 1}.`,
        };
  const spisok = d.varianty.map((v) => f(texDrobi(v)));
  const gde = (v: Drob) => {
    const k = kletkaDrobi(v, shkala);
    if (shkala === 'celye') {
      return `${f(`${texDrobi(v)}=${smeshannoe(v)}`)} — между ${f(polovina(k))} и ${f(polovina(k + 1))}`;
    }
    return `${f(`${texDrobi(v)}=${texZnacheniya(v)}`)} — ${
      k >= 10 ? 'больше 1' : `между ${f(desyataya(k))} и ${f(desyataya(k + 1))}`
    }`;
  };
  const otrezokA =
    shkala === 'celye'
      ? `между ${f(polovina(kl))} и ${f(polovina(kl + 1))}`
      : `между ${f(desyataya(kl))} и ${f(desyataya(kl + 1))}`;
  return {
    tip: 'chislo-tochki-drob',
    tekst: `Одно из чисел ${spisok.join(', ')} отмечено на прямой точкой $A$.`,
    risunok,
    vopros: 'Какое это число?',
    varianty: spisok,
    klyuch: klyuchNomera(j),
    reshenie: [
      shkala === 'celye'
        ? `Считаем деления от нуля: точка $A$ лежит ${otrezokA} — в ${kl % 2 === 0 ? 'левой' : 'правой'} половине деления.`
        : `Точка $A$ лежит ${otrezokA}.`,
      shkala === 'celye'
        ? `Выделим целые части и сравним дробную часть с половиной: ${d.varianty.map(gde).join('; ')}.`
        : `Переведём дроби в десятичные (делим уголком): ${d.varianty.map(gde).join('; ')}.`,
      `${otrezokA[0]!.toUpperCase()}${otrezokA.slice(1)} — только ${spisok[j]}, вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyeChisloTochkiDrob(r: Sluchay): DannyeChisloTochkiDrob {
  return poka(
    r,
    (r) => {
      const shkala = r.iz(['desyatye', 'celye'] as const);
      const q = shkala === 'desyatye' ? r.ot(7, 23) : r.ot(11, 23);
      /* Верное число — не ближе 0,15 деления к штриху. */
      const [lo, hi] = shkala === 'desyatye' ? [1, q - 1] : [2 * q + 1, 8 * q - 1];
      const p = r.ot(lo, hi);
      const x = drob(p, q);
      const t = (DOLI[shkala] * p) % q;
      if (nod(p, q) !== 1 || 20 * t < 3 * q || 20 * t > 17 * q) return null;
      /* На шкале целых — ещё и не ближе 0,15 деления к штриху. */
      if (shkala === 'celye' && !vSeredinePoloviny(p % q, q)) return null;
      /* Отвлекающие — в других клетках, числители рядом. */
      const kl = kletkaDrobi(x, shkala);
      const shag =
        shkala === 'desyatye' ? Math.max(1, Math.round(q / 8)) : Math.max(2, Math.round(q / 2));
      const kandidaty: Drob[] = [];
      for (let s = -4; s <= 5; s += 1) {
        if (s === 0) continue;
        const pp = p + s * shag + r.ot(-1, 1);
        if (pp <= 0) continue;
        const v = drob(pp, q);
        if (naGranice(v, shkala) || kletkaDrobi(v, shkala) === kl) continue;
        if (shkala === 'desyatye' && sravnit(v, drob(16, 10)) > 0) continue;
        if (shkala === 'celye' && sravnit(v, drob(10)) > 0) continue;
        kandidaty.push(v);
      }
      const ot = r.peremeshat(kandidaty);
      const vybor: Drob[] = [];
      const kletki = new Set([kl]);
      for (const v of ot) {
        const k = kletkaDrobi(v, shkala);
        if (kletki.has(k) || vybor.some((u) => u.p === v.p)) continue;
        kletki.add(k);
        vybor.push(v);
        if (vybor.length === 3) break;
      }
      if (vybor.length < 3) return null;
      const varianty = [x, ...vybor].sort((a, b) => sravnit(a, b));
      return { shkala, tochka: x, varianty };
    },
    'chislo-tochki-drob',
  );
}

/* ══ Какое из чисел отмечено точкой A: корни ════════════════════ */

export interface DannyeChisloTochkiKoren {
  /** Первое подписанное целое (подписаны k, k+1, k+2). */
  k: number;
  /** Положение A по рисунку. */
  tochka: Drob;
  /** Подкоренные числа вариантов. */
  varianty: readonly number[];
}

export function sobratChisloTochkiKoren(d: DannyeChisloTochkiKoren): Zadacha {
  /* Половина деления, где точка A: [lo/2; (lo+1)/2]. */
  const lo = Math.floor((2 * d.tochka.p) / d.tochka.q);
  if ((2 * d.tochka.p) % d.tochka.q === 0) throw new Error('chislo-tochki-koren: точка на штрихе');
  const L = drob(lo, 2);
  const H = drob(lo + 1, 2);
  const vnutri = d.varianty.map((n) => sravnitKoren(n, L) > 0 && sravnitKoren(n, H) < 0);
  const j = edinstvennyy(vnutri, 'chislo-tochki-koren');
  const spisok = d.varianty.map((n) => f(`\\sqrt{${n}}`));
  const pochemu = d.varianty
    .map((n, i) =>
      i === j
        ? null
        : sravnitKoren(n, L) <= 0
          ? f(`\\sqrt{${n}}<\\sqrt{${kvadratPoloviny(lo)}}`)
          : f(`\\sqrt{${n}}>\\sqrt{${kvadratPoloviny(lo + 1)}}`),
    )
    .filter((s): s is string => s !== null);
  return {
    tip: 'chislo-tochki-koren',
    tekst: 'Одно из чисел отмечено на прямой точкой $A$. Какое это число?',
    risunok: {
      ot: d.k - 0.55,
      do: d.k + 2.7,
      shtrikhi: celyeShtrikhi(d.k, d.k + 2, 'vse'),
      tochki: [tochkaABCD(naEkran(d.tochka), 'A')],
      opisanie: `Координатная прямая, подписаны ${d.k}, ${d.k + 1} и ${d.k + 2}; отмеченная точка между ${polovina(lo).replace('{,}', ',')} и ${polovina(lo + 1).replace('{,}', ',')}.`,
    },
    varianty: spisok,
    klyuch: klyuchNomera(j),
    reshenie: [
      `Точка $A$ лежит между ${f(polovina(lo))} и ${f(polovina(lo + 1))} (между штрихом и серединой деления).`,
      `Возведём границы в квадрат: ${f(`${polovina(lo)}=\\sqrt{${kvadratPoloviny(lo)}}`)}, ${f(
        `${polovina(lo + 1)}=\\sqrt{${kvadratPoloviny(lo + 1)}}`,
      )}. Под корнем должно быть число от ${f(kvadratPoloviny(lo))} до ${f(kvadratPoloviny(lo + 1))}.`,
      `Подходит ${spisok[j]}: ${f(`\\sqrt{${kvadratPoloviny(lo)}}<\\sqrt{${d.varianty[j]}}<\\sqrt{${kvadratPoloviny(lo + 1)}}`)}. Остальные — нет: ${pochemu.join(', ')}.`,
      `Ответ — вариант ${j + 1}.`,
    ],
  };
}

export function sluchaynyeChisloTochkiKoren(r: Sluchay): DannyeChisloTochkiKoren {
  return poka(
    r,
    (r) => {
      const k = r.ot(3, 8);
      const n = r.ot(k * k + 1, (k + 2) ** 2 - 1);
      if (kvadrat(n) || !korenVSeredine(n, k)) return null;
      const pol2 = polovinaKornya(n, k)!;
      const L = drob(2 * k + pol2, 2);
      const H = drob(2 * k + pol2 + 1, 2);
      /* Отвлекающие: в других половинах делений, не ближе 0,3 к ответу. */
      const kandidaty: number[] = [];
      for (let m = Math.max(2, (k - 1) ** 2); m <= (k + 3) ** 2; m += 1) {
        if (kvadrat(m) || m === n) continue;
        if (sravnitKoren(m, L) > 0 && sravnitKoren(m, H) < 0) continue;
        /* |√m − √n| ≥ 0,3 ⇔ (√m)² и (√n ± 0,3)² — проверим по клеткам: m вне (√n−0,3; √n+0,3). */
        const blizko = Math.abs(Math.sqrt(m) - Math.sqrt(n)) < 0.3;
        if (blizko) continue;
        kandidaty.push(m);
      }
      const vybor = r.peremeshat(kandidaty).slice(0, 3);
      if (vybor.length < 3) return null;
      const varianty = [n, ...vybor].sort((a, b) => a - b);
      /* Положение A — само √n; для данных — десятичная дробь с точностью 0,01. */
      const t = drob(Math.round(Math.sqrt(n) * 100), 100);
      if (polovinaDeleniya(t, k) !== pol2) return null;
      return { k, tochka: t, varianty };
    },
    'chislo-tochki-koren',
  );
}

/* ══ Точки A–D и десятичные дроби ═══════════════════════════════ */

export interface DannyePoryadokDesyatichnyh {
  /** Числа в записи условия: «0,27», «-0,028». */
  chisla: readonly string[];
  /** Какое из них спрашивается. */
  iskomoe: number;
}

const texStroki = (s: string) => texDes(s);
const tekstChisla = (s: string) => f(texStroki(s));

export function sobratPoryadokDesyatichnyh(d: DannyePoryadokDesyatichnyh): Zadacha {
  const zn = d.chisla.map(izDesyatichnoy);
  const poVozr = d.chisla.map((s, i) => ({ s, z: zn[i]! })).sort((a, b) => sravnit(a.z, b.z));
  for (let i = 1; i < poVozr.length; i += 1) {
    if (sravnit(poVozr[i - 1]!.z, poVozr[i]!.z) === 0)
      throw new Error('poryadok-desyatichnyh: равные числа');
  }
  const iskomoe = d.chisla[d.iskomoe]!;
  const j = poVozr.findIndex((p) => p.s === iskomoe);
  const xs = poPoryadku(zn.map(naEkran));
  const tochki = poVozr.map((p, i) => tochkaABCD(xs[d.chisla.indexOf(p.s)]!, BUKVY_TOCHEK[i]!));
  const znakov = Math.max(...d.chisla.map((s) => (s.split(',')[1] ?? '').length));
  const dopisat = (s: string) => {
    const [c, dr = ''] = s.split(',');
    return `${c},${dr.padEnd(znakov, '0')}`;
  };
  return {
    tip: 'poryadok-desyatichnyh',
    tekst: `На координатной прямой точки $A$, $B$, $C$ и $D$ соответствуют числам ${d.chisla.map(tekstChisla).join('; ')}.`,
    risunok: pryamayaBezShtrikhov(
      tochki,
      'Координатная прямая без делений, на ней четыре отмеченные точки.',
    ),
    vopros: `Какой точке соответствует число ${tekstChisla(iskomoe)}?`,
    varianty: VARIANTY_ABCD,
    klyuch: klyuchNomera(j),
    reshenie: [
      `Допишем нули, чтобы знаков после запятой было поровну: ${d.chisla.map((s) => tekstChisla(dopisat(s))).join('; ')}.`,
      `Расставим по возрастанию (слева направо на прямой): ${f(poVozr.map((p) => texStroki(dopisat(p.s))).join('<'))}.`,
      `Число ${tekstChisla(iskomoe)} — ${SLEVA_CHISLO[j]} слева, это точка ${f(BUKVY_TOCHEK[j]!)}.`,
    ],
  };
}

export function sluchaynyePoryadokDesyatichnyh(r: Sluchay): DannyePoryadokDesyatichnyh {
  return poka(
    r,
    (r) => {
      /* Ловушка задачника: больше цифр — не значит больше число. */
      const a = r.ot(1, 9);
      const b = r.ot(1, 9);
      const c = r.ot(1, 9);
      const shablony = [
        `0,${a}${b}`,
        `0,0${a}${b}`,
        `0,${a}0${b}`,
        `0,${a}`,
        `0,0${a}`,
        `0,${c}${a}`,
        `0,${a}${b}${c}`,
        `0,00${a}`,
      ];
      const vybor = r.peremeshat(shablony).slice(0, 4);
      const minusov = r.iz([1, 2, 2, 3]);
      const znaki = r.peremeshat([...Array(minusov).fill('-'), ...Array(4 - minusov).fill('')]);
      const chisla = vybor.map((s, i) => `${znaki[i]}${s}`);
      const zn = chisla.map(izDesyatichnoy);
      for (let i = 0; i < 4; i += 1)
        for (let k = i + 1; k < 4; k += 1) if (sravnit(zn[i]!, zn[k]!) === 0) return null;
      return { chisla, iskomoe: r.ot(0, 3) };
    },
    'poryadok-desyatichnyh',
  );
}

/* ══ Точки A–D и дроби с одинаковым числителем ══════════════════ */

export interface DannyePoryadokDrobey {
  chisla: readonly Drob[];
  iskomoe: number;
}

export function sobratPoryadokDrobey(d: DannyePoryadokDrobey): Zadacha {
  const k = Math.abs(d.chisla[0]!.p);
  if (d.chisla.some((x) => Math.abs(x.p) !== k))
    throw new Error('poryadok-drobey: числители разные');
  const poVozr = d.chisla.map((z, i) => ({ z, i })).sort((a, b) => sravnit(a.z, b.z));
  for (let i = 1; i < 4; i += 1) {
    if (sravnit(poVozr[i - 1]!.z, poVozr[i]!.z) === 0)
      throw new Error('poryadok-drobey: равные числа');
  }
  const j = poVozr.findIndex((p) => p.i === d.iskomoe);
  const xs = poPoryadku(d.chisla.map(naEkran));
  const tochki = poVozr.map((p, n) => tochkaABCD(xs[p.i]!, BUKVY_TOCHEK[n]!));
  const pol = poVozr.filter((p) => p.z.p > 0);
  const otr = poVozr.filter((p) => p.z.p < 0);
  const shagi: string[] = [];
  if (pol.length >= 2) {
    shagi.push(
      `Числители одинаковые. Из положительных дробей больше та, у которой знаменатель меньше: ${f(
        pol.map((p) => texDrobi(p.z)).join('<'),
      )}.`,
    );
  }
  if (otr.length >= 2) {
    shagi.push(
      `Из отрицательных больше та, что ближе к нулю, — с бо́льшим знаменателем: ${f(otr.map((p) => texDrobi(p.z)).join('<'))}.`,
    );
  }
  shagi.push(
    `Отрицательные числа меньше положительных. По возрастанию: ${f(poVozr.map((p) => texDrobi(p.z)).join('<'))}.`,
  );
  shagi.push(
    `Число ${f(texDrobi(d.chisla[d.iskomoe]!))} — ${SLEVA_CHISLO[j]} слева, это точка ${f(BUKVY_TOCHEK[j]!)}.`,
  );
  return {
    tip: 'poryadok-drobey',
    tekst: `На координатной прямой точки $A$, $B$, $C$ и $D$ соответствуют числам ${d.chisla
      .map((x) => f(texDrobi(x)))
      .join('; ')}. Какой точке соответствует число ${f(texDrobi(d.chisla[d.iskomoe]!))}?`,
    risunok: pryamayaBezShtrikhov(
      tochki,
      'Координатная прямая без делений, на ней четыре отмеченные точки.',
    ),
    varianty: VARIANTY_ABCD,
    klyuch: klyuchNomera(j),
    reshenie: shagi,
  };
}

export function sluchaynyePoryadokDrobey(r: Sluchay): DannyePoryadokDrobey {
  return poka(
    r,
    (r) => {
      const k = r.ot(2, 9);
      const znam = r.peremeshat(Array.from({ length: 14 }, (_, i) => k + 1 + i)).slice(0, 3);
      /* Знаки: один отрицательный и три положительных, наоборот или по два. */
      const minusov = r.iz([1, 2, 3]);
      /* Четвёртое число — противоположное одному из трёх (как −6/7 и 6/7). */
      const para = r.ot(0, 2);
      const chisla: Drob[] = znam.map((q) => drob(k, q));
      chisla.push(drob(-k, znam[para]!));
      const otr = minusov - 1;
      /* Ещё otr чисел (кроме пары) делаем отрицательными. */
      const kandidaty = [0, 1, 2].filter((i) => i !== para);
      for (const i of r.peremeshat(kandidaty).slice(0, Math.min(otr, 2)))
        chisla[i] = drob(-k, chisla[i]!.q);
      const vse = r.peremeshat(chisla);
      for (let i = 0; i < 4; i += 1)
        for (let m = i + 1; m < 4; m += 1) if (sravnit(vse[i]!, vse[m]!) === 0) return null;
      return { chisla: vse, iskomoe: r.ot(0, 3) };
    },
    'poryadok-drobey',
  );
}

/* ══ Точки A–D: дроби и десятичные вперемешку ═══════════════════ */

/** Число условия: обыкновенная дробь или десятичная запись. */
export type ChisloZapisi = { vid: 'drob'; d: Drob } | { vid: 'des'; s: string };

const znachenie = (c: ChisloZapisi) => (c.vid === 'drob' ? c.d : izDesyatichnoy(c.s));
const texZapisi = (c: ChisloZapisi) => (c.vid === 'drob' ? texDrobi(c.d) : texDes(c.s));

export interface DannyeTochkaSmeshannye {
  chisla: readonly ChisloZapisi[];
  /** Какая точка спрашивается: 0 — A, …, 3 — D. */
  tochka: number;
  /** С вариантами (ответ — номер) или без (ответ — само число). */
  sVariantami: boolean;
}

export function sobratTochkaSmeshannye(d: DannyeTochkaSmeshannye): Zadacha {
  const zn = d.chisla.map(znachenie);
  const poVozr = d.chisla.map((c, i) => ({ c, i, z: zn[i]! })).sort((a, b) => sravnit(a.z, b.z));
  for (let i = 1; i < 4; i += 1) {
    if (sravnit(poVozr[i - 1]!.z, poVozr[i]!.z) === 0)
      throw new Error('tochka-smeshannye: равные числа');
  }
  const nuzhnoe = poVozr[d.tochka]!;
  const xs = poPoryadku(zn.map(naEkran));
  const tochki = poVozr.map((p, n) => tochkaABCD(xs[p.i]!, BUKVY_TOCHEK[n]!));
  /* Знаков в «0,22…» столько, чтобы записи не совпали. */
  let n = 2;
  for (; n < 6; n += 1) {
    const zapisi = zn.map((z) => desyatichnaya(z) ?? nachaloDrobi(z, n));
    if (new Set(zapisi).size === 4) break;
  }
  const drobi = d.chisla.filter((c): c is { vid: 'drob'; d: Drob } => c.vid === 'drob');
  const bukva = BUKVY_TOCHEK[d.tochka]!;
  const otvetChislo = desyatichnaya(nuzhnoe.z);
  let klyuch;
  if (d.sVariantami) {
    klyuch = klyuchNomera(nuzhnoe.i);
  } else {
    if (otvetChislo === null)
      throw new Error('tochka-smeshannye: ответ без вариантов должен быть десятичной дробью');
    klyuch = { tip: 'chislo' as const, otvet: otvetChislo };
  }
  const spisok = d.chisla.map((c) => f(texZapisi(c)));
  return {
    tip: 'tochka-smeshannye',
    tekst: d.sVariantami
      ? 'На координатной прямой точками отмечены числа.'
      : `На координатной прямой точками отмечены числа ${spisok.slice(0, -1).join(', ')} и ${spisok.at(-1)}.`,
    risunok: pryamayaBezShtrikhov(
      tochki,
      'Координатная прямая без делений, на ней четыре отмеченные точки.',
    ),
    vopros: `Какому числу соответствует точка ${f(bukva)}?`,
    ...(d.sVariantami ? { varianty: spisok } : {}),
    klyuch,
    reshenie: [
      `Переведём обыкновенные дроби в десятичные: ${drobi
        .map((c) =>
          f(
            `${texDrobi(c.d)}=${desyatichnaya(c.d) !== null ? texD(c.d) : `${texDes(nachaloDrobi(c.d, n))}\\ldots`}`,
          ),
        )
        .join(', ')}.`,
      `Расставим числа по возрастанию: ${f(poVozr.map((p) => texZapisi(p.c)).join('<'))}.`,
      `Точка ${f(bukva)} — ${SLEVA[d.tochka]} слева: это ${f(texZapisi(nuzhnoe.c))}${
        d.sVariantami ? `, вариант ${nuzhnoe.i + 1}` : ''
      }.`,
    ],
  };
}

export function sluchaynyeTochkaSmeshannye(r: Sluchay): DannyeTochkaSmeshannye {
  return poka(
    r,
    (r) => {
      /* Числа вокруг центра c: две дроби и две десятичные (как у ФИПИ). */
      const c10 = r.ot(3, 27);
      const chisla: ChisloZapisi[] = [];
      const ZNAM = [3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14];
      for (let t = 0; t < 2; t += 1) {
        const q = r.iz(ZNAM);
        const p = Math.round((c10 / 10) * q) + r.ot(-1, 1);
        if (p <= 0) return null;
        const dd = sokratit(drob(p, q));
        if (dd.q === 1) return null;
        chisla.push({ vid: 'drob', d: drob(p, q) });
      }
      for (let t = 0; t < 2; t += 1) {
        const tochnost = r.iz([10, 100]);
        const v = Math.round((c10 / 10) * tochnost) + r.ot(-3, 3) * (tochnost === 100 ? 5 : 1);
        if (v <= 0) return null;
        const s = desyatichnaya(drob(v, tochnost))!;
        chisla.push({ vid: 'des', s });
      }
      const zn = chisla.map(znachenie);
      for (let i = 0; i < 4; i += 1)
        for (let k = i + 1; k < 4; k += 1) if (sravnit(zn[i]!, zn[k]!) === 0) return null;
      const tochka = r.ot(0, 3);
      const poVozr = chisla.map((c, i) => ({ c, z: zn[i]! })).sort((a, b) => sravnit(a.z, b.z));
      const sVariantami = r.ot(0, 2) > 0 || desyatichnaya(poVozr[tochka]!.z) === null;
      /* Порядок записи — как у ФИПИ: сначала дроби, потом десятичные (или вперемешку). */
      return { chisla: r.ot(0, 1) === 0 ? chisla : r.peremeshat(chisla), tochka, sVariantami };
    },
    'tochka-smeshannye',
  );
}

/* ══ Шкала с дробными делениями: какая точка — данное число ═════ */

export interface DannyeShkalaDrobey {
  /** Деления через 1/m от 0 до 1. */
  m: number;
  x: Drob;
  /** Клетки (между j/m и (j+1)/m), в которых стоят A, B, C, D. */
  kletki: readonly number[];
}

/** Подпись деления j/m — сокращённой дробью, как у ФИПИ (3/9 → 1/3). */
function podpisDeleniya(j: number, m: number): Shtrikh['podpis'] {
  if (j === 0) return podpisChisla(0);
  if (j === m) return podpisChisla(1);
  const s = sokratit(drob(j, m));
  return { vid: 'drob', p: s.p, q: s.q };
}

const texDeleniya = (j: number, m: number) => texDrobi(sokratit(drob(j, m)));

export function sobratShkalaDrobey(d: DannyeShkalaDrobey): Zadacha {
  const { m, x } = d;
  if ((m * x.p) % x.q === 0) throw new Error('shkala-drobey: число на делении');
  const kl = Math.floor((m * x.p) / x.q);
  const j = edinstvennyy(
    d.kletki.map((k) => k === kl),
    'shkala-drobey',
  );
  const L = nok(m, x.q);
  const v = (num: number, den: number) => `\\frac{${(num * L) / den}}{${L}}`;
  return {
    tip: 'shkala-drobey',
    tekst: `Одна из точек, отмеченных на координатной прямой, соответствует числу ${f(texDrobi(x))}. Какая это точка?`,
    risunok: {
      ot: -0.07,
      do: 1.12,
      shtrikhi: Array.from({ length: m + 1 }, (_, i): Shtrikh => ({
        x: i / m,
        podpis: podpisDeleniya(i, m)!,
      })),
      tochki: d.kletki.map((k, i) =>
        tochkaABCD((k + 0.5 + (i % 2 === 0 ? -0.08 : 0.08)) / m, BUKVY_TOCHEK[i]!),
      ),
      opisanie: `Отрезок от 0 до 1, разделённый на ${m} равных частей; четыре отмеченные точки — между делениями.`,
    },
    varianty: VARIANTY_ABCD,
    klyuch: klyuchNomera(j),
    reshenie: [
      `Приведём к общему знаменателю ${L}: ${f(`${texDeleniya(kl, m)}=${v(kl, m)}`)}, ${f(
        `${texDrobi(x)}=${v(x.p, x.q)}`,
      )}, ${f(`${texDeleniya(kl + 1, m)}=${v(kl + 1, m)}`)}.`,
      `${f(`${v(kl, m)}<${v(x.p, x.q)}<${v(kl + 1, m)}`)}: число лежит между делениями ${f(texDeleniya(kl, m))} и ${f(
        texDeleniya(kl + 1, m),
      )}.`,
      `Там отмечена точка ${f(BUKVY_TOCHEK[j]!)}.`,
    ],
  };
}

export function sluchaynyeShkalaDrobey(r: Sluchay): DannyeShkalaDrobey {
  return poka(
    r,
    (r) => {
      const m = r.iz([5, 6, 7, 8, 9]);
      const q = r.ot(7, 15);
      if (q === m || q % m === 0 || m % q === 0) return null;
      const p = r.ot(1, q - 1);
      if (nod(p, q) !== 1) return null;
      const t = (m * p) % q;
      if (20 * t < 3 * q || 20 * t > 17 * q) return null;
      const kl = Math.floor((m * p) / q);
      /* Четыре клетки подряд или почти подряд, верная среди них. */
      const ostalnye = r
        .peremeshat(
          Array.from({ length: m }, (_, i) => i).filter((i) => i !== kl && Math.abs(i - kl) <= 3),
        )
        .slice(0, 3);
      if (ostalnye.length < 3) return null;
      const kletki = [kl, ...ostalnye].sort((a, b) => a - b);
      return { m, x: drob(p, q), kletki };
    },
    'shkala-drobey',
  );
}
