/**
 * Вопросы 1–5 сюжета «Листы бумаги». Каждый собирает функция по
 * таблице условия: текст (дословно как у ФИПИ), верный ответ (запись
 * бланка) и разбор по шагам — как в стороннем задачнике: соседние
 * форматы, удвоение числа листов, 1 м² = 10 000 см², пропорция для
 * шрифта.
 *
 * Разбор на странице собран этими же функциями по таблице ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import {
  A,
  MAX_FORMAT,
  RAZMERY,
  blizhayshiy,
  chislo,
  kratnost,
  listov,
  nomerLista,
  okruglit,
  ploshchadSm2,
  razmeryPoTablice,
  sosed,
  stroka,
} from './formaty';
import type { Format, Raskladka, Razmer, Uslovie } from './tipy';

export type VidVoprosa =
  | 'sootvetstvie'
  | 'kolichestvo'
  | 'razmer'
  | 'ploshchad'
  | 'otnoshenie'
  | 'diagonal'
  | 'massa'
  | 'shrift';

export interface Vopros {
  vid: VidVoprosa;
  tekst: string;
  /** Задание 1: форматы в шапке таблицы для заполнения. */
  formaty?: readonly string[];
  klyuch: Klyuch;
  reshenie: readonly string[];
}

/* ── Запись чисел и слов ──────────────────────────────────────── */

/** Десятичная запись с n знаками, хвостовые нули сохраняются: «0,70». */
export const fiks = (x: number, n: number) => x.toFixed(n).replace('.', ',');

/** Число для формулы в долларах: «0,7» → «0{,}7», «10 000» → «10\,000». */
const tx = (x: number) => vTex(chislo(x));

/** Форма слова после числа: 1 лист, 2 листа, 5 листов. */
export function forma(n: number, odin: string, dva: string, pyat: string): string {
  const d = n % 100;
  const e = n % 10;
  if (d >= 11 && d <= 14) return pyat;
  if (e === 1) return odin;
  if (e >= 2 && e <= 4) return dva;
  return pyat;
}
const listy = (n: number) => forma(n, 'лист', 'листа', 'листов');
const punktov = (n: number) => forma(n, 'пункт', 'пункта', 'пунктов');

/** Лист в таблице: «лист № 3 (1189 × 841 мм)». */
function listTablicy(u: Uslovie, n: Format): string {
  const s = stroka(u, n)!;
  return `лист № ${nomerLista(u, n)}: ${chislo(s.dlina)} × ${chislo(s.shirina)} мм`;
}

/** «1 лист А1 = 2 листа А2 = 4 листа А3». */
function cepochka(iz: Format, v: Format): string {
  const chasti: string[] = [];
  for (let k = iz; k <= v; k += 1) {
    const n = listov(iz, k);
    chasti.push(`${n} ${listy(n)} ${A(k)}`);
  }
  return chasti.join(' = ');
}

/* ── 1. Соответствие форматов и номеров листов ────────────────── */

export function voprosSootvetstvie(u: Uslovie): Vopros {
  const formaty = u.stroki.map((s) => s.format).sort((a, b) => a - b);
  const otvet = formaty.map((f) => String(nomerLista(u, f))).join('');
  return {
    vid: 'sootvetstvie',
    tekst:
      'Установите соответствие между форматами и номерами листов бумаги из таблицы. Заполните таблицу, в бланк ответов перенесите последовательность четырёх цифр.',
    formaty: formaty.map(A),
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      'Чем больше цифра формата, тем меньше лист: каждый следующий формат — половина предыдущего. Значит, длины листов идут по убыванию.',
      `Расставим длины листов из таблицы по убыванию: ${formaty
        .map((f) => chislo(stroka(u, f)!.dlina))
        .join(', ')} — это форматы ${formaty.map(A).join(', ')}.`,
      `${formaty.map((f) => `${A(f)} — лист № ${nomerLista(u, f)}`).join(', ')}.`,
      `Записываем номера в порядке таблицы: ${otvet}.`,
    ],
  };
}

/* ── 2. Сколько листов одного формата получится из другого ────── */

export function voprosKolichestvo(iz: Format, v: Format): Vopros {
  const n = listov(iz, v);
  const shagov = v - iz;
  return {
    vid: 'kolichestvo',
    tekst: `Сколько листов формата ${A(v)} получится из одного листа формата ${A(iz)}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(n) },
    reshenie: [
      'Каждый лист режут пополам, и получаются два листа следующего формата — число листов удваивается.',
      `${cepochka(iz, v)}.`,
      shagov === 1
        ? `Формат меняется на один шаг: листов 2.`
        : `От ${A(iz)} до ${A(v)} — ${shagov} ${forma(shagov, 'шаг', 'шага', 'шагов')}, на каждом число листов удваивается: ${Array.from({ length: shagov }, () => '2').join(' · ')} = ${n}.`,
    ],
  };
}

/* ── 3. Длина или ширина листа ────────────────────────────────── */

export type Storona = 'dlina' | 'shirina';

/**
 * Длина или ширина листа Аn по соседнему формату таблицы. ot — от
 * какого формата считать (как в разборе задачника); по умолчанию —
 * ближайший формат таблицы.
 */
export function razmerPoSosedu(u: Uslovie, n: Format, storona: Storona, ot?: Format) {
  const m = ot ?? blizhayshiy(u, n);
  const s = stroka(u, m)!;
  if (Math.abs(m - n) !== 1) {
    const v = razmeryPoTablice(u, n);
    return { m, x: v[storona], shagi: v.shagi };
  }
  const vniz = n > m;
  const r = sosed(s, vniz);
  const x = r[storona];
  const kto = `${storona === 'dlina' ? 'Длина' : 'Ширина'} листа формата ${A(n)}`;
  let shag: string;
  if (vniz) {
    shag =
      storona === 'dlina'
        ? `${kto} равна ширине листа формата ${A(m)}: ${chislo(x)} мм.`
        : `${kto} в 2 раза меньше длины листа формата ${A(m)}: ${chislo(s.dlina)} : 2 = ${chislo(x)} (мм).`;
  } else {
    shag =
      storona === 'shirina'
        ? `${kto} равна длине листа формата ${A(m)}: ${chislo(x)} мм.`
        : `${kto} в 2 раза больше ширины листа формата ${A(m)}: ${chislo(s.shirina)} · 2 = ${chislo(x)} (мм).`;
  }
  return {
    m,
    x,
    shagi: [
      vniz
        ? `Лист ${A(n)} — половина листа ${A(m)}, разрезанного параллельно меньшей стороне.`
        : `Лист ${A(n)} складывается из двух листов ${A(m)}, приложенных длинными сторонами.`,
      `Формат ${A(m)} — ${listTablicy(u, m)}.`,
      shag,
    ],
  };
}

export function voprosRazmer(
  u: Uslovie,
  n: Format,
  storona: Storona,
  { ot, k = kratnost(n) }: { ot?: Format; k?: number } = {},
): Vopros {
  const { x, shagi } = razmerPoSosedu(u, n, storona, ot);
  const otvet = okruglit(x, k);
  return {
    vid: 'razmer',
    tekst: `Найдите ${storona === 'dlina' ? 'длину' : 'ширину'} листа бумаги формата ${A(n)}. Ответ дайте в миллиметрах и округлите до ближайшего целого числа, кратного ${k}.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      ...shagi,
      x === otvet
        ? `Число уже кратно ${k}, округлять не нужно: ${chislo(otvet)}.`
        : `Округляем до ближайшего целого, кратного ${k}: ${chislo(x)} ≈ ${chislo(otvet)}.`,
    ],
  };
}

/* ── 4. Площадь листа ─────────────────────────────────────────── */

export function voprosPloshchad(n: Format): Vopros {
  const s = ploshchadSm2(n);
  return {
    vid: 'ploshchad',
    tekst: `Найдите площадь листа формата ${A(n)}. Ответ дайте в квадратных сантиметрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      `Площадь листа А0 — 1 м². В 1 м 100 см, поэтому 1 м² = $100 \\cdot 100 = ${tx(10000)}$ см².`,
      `Из одного листа А0 получается ${listov(0, n)} ${listy(listov(0, n))} ${A(n)}: ${cepochka(0, n)}.`,
      `Площадь листа ${A(n)}: ${chislo(10000)} : ${listov(0, n)} = ${chislo(s)} см².`,
    ],
  };
}

/* ── 4–5. Отношения сторон и диагонали ────────────────────────── */

export type VidOtnosheniya =
  'bolshaya-k-menshey' | 'menshaya-k-bolshey' | 'diagonal-k-menshey' | 'diagonal-k-bolshey';

/**
 * Стороны листа Аn, по которым удобно считать отношение: из таблицы;
 * у соседа — целыми числами за один шаг (как А6 по А5 в задачнике);
 * иначе — лист таблицы того же вида (все листы подобны).
 */
export function storonyDlyaOtnosheniya(
  u: Uslovie,
  n: Format,
): { r: Razmer; f: Format; shagi: string[] } {
  if (stroka(u, n) !== undefined) {
    return { r: stroka(u, n)!, f: n, shagi: [`Формат ${A(n)} — ${listTablicy(u, n)}.`] };
  }
  const m = blizhayshiy(u, n);
  if (Math.abs(m - n) === 1) {
    const r = sosed(stroka(u, m)!, n > m);
    if (Number.isInteger(r.dlina) && Number.isInteger(r.shirina)) {
      return {
        r,
        f: n,
        shagi: [`Формат ${A(m)} — ${listTablicy(u, m)}.`, ...razmeryPoTablice(u, n).shagi],
      };
    }
  }
  return {
    r: stroka(u, m)!,
    f: m,
    shagi: [
      `Все листы подобны, поэтому это отношение одно и то же для листа любого формата. Возьмём лист из таблицы: формат ${A(m)} — ${listTablicy(u, m)}.`,
    ],
  };
}

/** Целое, ближайшее к √s, и соседние квадраты — чтобы извлечь корень без калькулятора. */
export function koren(s: number) {
  const p = Math.floor(Math.sqrt(s));
  const d = s - p * p <= (p + 1) * (p + 1) - s ? p : p + 1;
  return { p, d };
}

export function voprosOtnoshenie(u: Uslovie, n: Format, vid: VidOtnosheniya): Vopros {
  const { r, f, shagi } = storonyDlyaOtnosheniya(u, n);
  const L = r.dlina;
  const W = r.shirina;
  const diag = vid === 'diagonal-k-menshey' || vid === 'diagonal-k-bolshey';
  const tekst = {
    'bolshaya-k-menshey': `Найдите отношение длины большей стороны листа формата ${A(n)} к меньшей. Ответ округлите до десятых.`,
    'menshaya-k-bolshey': `Найдите отношение длины меньшей стороны листа формата ${A(n)} к большей. Ответ округлите до десятых.`,
    'diagonal-k-menshey': `Найдите отношение длины диагонали листа формата ${A(n)} к его меньшей стороне. Ответ округлите до десятых.`,
    'diagonal-k-bolshey': `Найдите отношение длины диагонали листа формата ${A(n)} к его большей стороне. Ответ округлите до десятых.`,
  }[vid];

  if (!diag) {
    const [a, b] = vid === 'bolshaya-k-menshey' ? [L, W] : [W, L];
    const x = a / b;
    const otvet = Math.round(x * 10) / 10;
    return {
      vid: 'otnoshenie',
      tekst,
      klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
      reshenie: [
        ...shagi,
        `Большая сторона листа${f === n ? '' : ` ${A(f)}`} — ${chislo(L)} мм, меньшая — ${chislo(W)} мм.`,
        `Отношение: ${chislo(a)} : ${chislo(b)} ≈ ${fiks(x, 3)} ≈ ${chislo(otvet)}.`,
      ],
    };
  }

  const s = L * L + W * W;
  const { p, d } = koren(s);
  const k = vid === 'diagonal-k-menshey' ? W : L;
  const x = Math.sqrt(s) / k;
  const otvet = Math.round(x * 10) / 10;
  return {
    vid: 'diagonal',
    tekst,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      ...shagi,
      `Диагональ — гипотенуза прямоугольного треугольника с катетами ${chislo(L)} и ${chislo(W)}. По теореме Пифагора её квадрат: ${chislo(L)}² + ${chislo(W)}² = ${chislo(L * L)} + ${chislo(W * W)} = ${chislo(s)}.`,
      `${p}² = ${chislo(p * p)}, ${p + 1}² = ${chislo((p + 1) * (p + 1))}, поэтому диагональ ≈ ${d} мм.`,
      `${vid === 'diagonal-k-menshey' ? 'Меньшая' : 'Большая'} сторона — ${chislo(k)} мм. Отношение: ${d} : ${chislo(k)} ≈ ${fiks(d / k, 3)} ≈ ${chislo(otvet)}.`,
    ],
  };
}

/* ── 5. Масса пачки ───────────────────────────────────────────── */

export function voprosMassa(n: Format, shtuk: number, gramm: number): Vopros {
  const iz = listov(0, n);
  const massa = (shtuk * gramm) / iz;
  const shagi: string[] = [
    `Лист А0 имеет площадь 1 м², значит, его масса ${gramm} г. Из одного листа А0 получается ${iz} ${listy(iz)} ${A(n)}.`,
  ];
  if (gramm % iz === 0) {
    shagi.push(
      `Масса одного листа ${A(n)}: ${gramm} : ${iz} = ${chislo(gramm / iz)} г.`,
      `Масса пачки: ${chislo(gramm / iz)} · ${shtuk} = ${chislo(massa)} (г).`,
    );
  } else if (shtuk % iz === 0) {
    shagi.push(
      `${shtuk} листов ${A(n)} по площади — это ${shtuk} : ${iz} = ${chislo(shtuk / iz)} ${listy(shtuk / iz)} А0, то есть ${chislo(shtuk / iz)} м².`,
      `Масса пачки: ${gramm} · ${chislo(shtuk / iz)} = ${chislo(massa)} (г).`,
    );
  } else {
    shagi.push(
      `Пропорция: ${iz} ${listy(iz)} — ${gramm} г, ${shtuk} листов — $x$ г.`,
      `$x = ${shtuk} \\cdot ${gramm} : ${iz} = ${tx(massa)}$ (г).`,
    );
  }
  return {
    vid: 'massa',
    tekst: `Бумагу формата ${A(n)} упаковали в пачки по ${shtuk} ${listy(shtuk)}. Найдите массу пачки, если масса бумаги площади 1 кв. м равна ${gramm} г. Ответ дайте в граммах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(massa) },
    reshenie: shagi,
  };
}

/* ── 5. Высота шрифта ─────────────────────────────────────────── */

/** Длина листа Аx по таблице: из строки или за один шаг от соседа. */
function dlinaPoTablice(u: Uslovie, x: Format, para: Format): { L: number; shag: string } {
  const s = stroka(u, x);
  if (s !== undefined) {
    return {
      L: s.dlina,
      shag: `Длина листа формата ${A(x)} (лист № ${nomerLista(u, x)}) — ${chislo(s.dlina)} мм.`,
    };
  }
  const m = stroka(u, para) !== undefined ? para : blizhayshiy(u, x);
  const sm = stroka(u, m)!;
  if (m === x + 1) {
    return {
      L: sm.shirina * 2,
      shag: `Длина листа формата ${A(x)} в 2 раза больше ширины листа ${A(m)}: ${chislo(sm.shirina)} · 2 = ${chislo(sm.shirina * 2)} мм.`,
    };
  }
  if (m === x - 1) {
    return {
      L: sm.shirina,
      shag: `Длина листа формата ${A(x)} равна ширине листа ${A(m)}: ${chislo(sm.shirina)} мм.`,
    };
  }
  const v = razmeryPoTablice(u, x);
  return { L: v.dlina, shag: `${v.shagi.join(' ')} Длина листа ${A(x)} — ${chislo(v.dlina)} мм.` };
}

export function voprosShrift(
  u: Uslovie,
  iz: Format,
  v: Format,
  punkty: number,
  vid: 'fipi' | 'trenazher' = 'trenazher',
): Vopros {
  const a = dlinaPoTablice(u, iz, v);
  const b = dlinaPoTablice(u, v, iz);
  const x = (punkty * b.L) / a.L;
  const otvet = Math.round(x);
  const nachalo =
    'Размер (высота) типографского шрифта измеряется в пунктах. Один пункт равен $1/72$ дюйма, то есть 0,3528 мм.';
  const tekst =
    vid === 'fipi'
      ? `${nachalo} Текст напечатан шрифтом высотой ${punkty} ${punktov(punkty)} на листе формата ${A(iz)}. Какой высоты нужен шрифт (в пунктах), чтобы текст был расположен на листе формата ${A(v)} таким же образом? Размер шрифта округляется до целого.`
      : `${nachalo} Какой высоты нужен шрифт (в пунктах), чтобы текст был расположен на листе формата ${A(v)} так же, как этот же текст, напечатанный шрифтом высотой ${punkty} ${punktov(punkty)} на листе формата ${A(iz)}? Размер шрифта округляется до целого.`;
  return {
    vid: 'shrift',
    tekst,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      'Листы всех форматов подобны, поэтому высота шрифта меняется во столько же раз, во сколько длина листа.',
      a.shag,
      b.shag,
      `Пропорция: $${punkty} : x = ${tx(a.L)} : ${tx(b.L)}$, $x = ${punkty} \\cdot ${tx(b.L)} : ${tx(a.L)} \\approx ${vTex(fiks(x, 2))}$.`,
      `Размер шрифта округляется до целого: ${otvet}.`,
    ],
  };
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  raskladka: Raskladka;
  uslovie: Uslovie;
  voprosy: readonly Vopros[];
  zerno: number;
}

/** Таблица условия: четыре разных формата А0–А6 в случайном порядке строк. */
export function sluchaynoeUslovie(r: Sluchay): Uslovie {
  const formaty = r.peremeshat([0, 1, 2, 3, 4, 5, 6]).slice(0, 4);
  return { stroki: formaty.map((f) => ({ format: f, ...RAZMERY[f]! })) };
}

/** Ответ, далёкий от границы округления: дробная часть x/k не ближе 0,1 к половине. */
function nadyozhno(x: number, k: number): boolean {
  const q = x / k;
  return Math.abs(q - Math.floor(q) - 0.5) >= 0.1;
}

/**
 * Можно ли спросить сторону листа Аn: формата нет в таблице, сосед есть,
 * и по любому соседу из таблицы ответ тот же, что по точным размерам.
 */
export function razmerGoditsya(u: Uslovie, n: Format, storona: Storona): boolean {
  if (stroka(u, n) !== undefined) return false;
  const k = kratnost(n);
  const tochno = RAZMERY[n]![storona];
  const sosedi = [n - 1, n + 1].filter((m) => stroka(u, m) !== undefined);
  if (sosedi.length === 0) return false;
  return sosedi.every((m) => {
    const x = razmerPoSosedu(u, n, storona, m).x;
    return okruglit(x, k) === okruglit(tochno, k) && nadyozhno(x, k) && nadyozhno(tochno, k);
  });
}

/**
 * Можно ли спросить шрифт: один из форматов — в таблице, и ответ один и
 * тот же по таблице, по точному √2 и по коэффициентам 0,7 и 1,4 из
 * задачника — ни один верный способ не даёт другого числа.
 */
export function shriftGoditsya(u: Uslovie, iz: Format, v: Format, punkty: number): boolean {
  if (stroka(u, iz) === undefined && stroka(u, v) === undefined) return false;
  const q = voprosShrift(u, iz, v, punkty);
  const otvet = Number(q.klyuch.otvet);
  const vniz = v > iz;
  const tochno = vniz ? punkty / Math.SQRT2 : punkty * Math.SQRT2;
  const koef = vniz ? punkty * 0.7 : punkty * 1.4;
  const poTablice = (punkty * RAZMERY[v]!.dlina) / RAZMERY[iz]!.dlina;
  const poShirine = (punkty * RAZMERY[v]!.shirina) / RAZMERY[iz]!.shirina;
  return [tochno, koef, poTablice, poShirine].every(
    (x) => Math.round(x) === otvet && nadyozhno(x, 1),
  );
}

const PACHKI = [50, 80, 100, 120, 160, 200, 250, 320, 400, 480, 500, 800, 1000] as const;
const PLOTNOSTI = [60, 64, 72, 80, 90, 96, 100, 108, 120, 160, 180, 200] as const;

function vopros3(u: Uslovie, r: Sluchay): Vopros {
  const kandidaty: [Format, Storona][] = [];
  for (let n = 0; n <= MAX_FORMAT; n += 1) {
    for (const s of ['dlina', 'shirina'] as const)
      if (razmerGoditsya(u, n, s)) kandidaty.push([n, s]);
  }
  const [n, s] = r.iz(kandidaty);
  return voprosRazmer(u, n, s);
}

function voprosShriftSluchayno(u: Uslovie, r: Sluchay): Vopros {
  const pary: [Format, Format][] = [];
  for (let x = 0; x < MAX_FORMAT; x += 1) {
    if (stroka(u, x) !== undefined || stroka(u, x + 1) !== undefined) {
      pary.push([x, x + 1], [x + 1, x]);
    }
  }
  for (;;) {
    const [iz, v] = r.iz(pary);
    const punkty = r.ot(8, 36);
    if (shriftGoditsya(u, iz, v, punkty)) return voprosShrift(u, iz, v, punkty);
  }
}

function voprosMassaSluchayno(r: Sluchay): Vopros {
  for (;;) {
    const n = r.ot(1, 6);
    const shtuk = r.iz(PACHKI);
    const gramm = r.iz(PLOTNOSTI);
    const iz = listov(0, n);
    if (gramm % iz === 0 || shtuk % iz === 0) return voprosMassa(n, shtuk, gramm);
  }
}

/** Вариант по зерну: раскладка, таблица из четырёх листов, пять вопросов. */
export function variant(
  raskladki: readonly Raskladka[],
  zerno: number,
  raskladkaId?: string,
): Variant {
  const r = sluchay(zerno);
  const raskladka =
    raskladkaId === undefined
      ? r.iz(raskladki)
      : (raskladki.find((x) => x.id === raskladkaId) ?? raskladki[0]!);
  const u = sluchaynoeUslovie(r);

  const iz = r.ot(0, 5);
  const v = r.ot(iz + 1, MAX_FORMAT);

  const vid4 = r.iz(['ploshchad', 'ploshchad', 'otnoshenie', 'diagonal'] as const);
  const q4 =
    vid4 === 'ploshchad'
      ? voprosPloshchad(r.ot(1, MAX_FORMAT))
      : vid4 === 'otnoshenie'
        ? voprosOtnoshenie(
            u,
            r.ot(0, MAX_FORMAT),
            r.iz(['bolshaya-k-menshey', 'menshaya-k-bolshey'] as const),
          )
        : voprosOtnoshenie(
            u,
            r.ot(0, MAX_FORMAT),
            r.iz(['diagonal-k-menshey', 'diagonal-k-bolshey'] as const),
          );

  const vid5 = r.iz(
    vid4 === 'otnoshenie'
      ? (['shrift', 'massa'] as const)
      : (['shrift', 'massa', 'otnoshenie'] as const),
  );
  const q5 =
    vid5 === 'shrift'
      ? voprosShriftSluchayno(u, r)
      : vid5 === 'massa'
        ? voprosMassaSluchayno(r)
        : voprosOtnoshenie(
            u,
            r.ot(0, MAX_FORMAT),
            r.iz(['bolshaya-k-menshey', 'menshaya-k-bolshey'] as const),
          );

  return {
    raskladka,
    uslovie: u,
    zerno,
    voprosy: [voprosSootvetstvie(u), voprosKolichestvo(iz, v), vopros3(u, r), q4, q5],
  };
}
