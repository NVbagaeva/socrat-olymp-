/**
 * Форматы А0–А7: размеры, переход к соседнему формату, округление и
 * раскрой листа А0 для рисунка.
 */

import { chislo as chisloRazryady } from '@/lib/oge/chisla';
import type { Format, Khod, Kusok, Razmer, Razrez, Raskladka, Uslovie } from './tipy';

/**
 * Число в тексте сюжета — без разрядного пробела («66004», как в
 * задачнике): общий набор выкладок (lib/oge/matem.ts) пока ломает
 * KaTeX на числах с узким пробелом («44 100» → «44\{,}100»).
 */
export const chislo = (x: number) => chisloRazryady(x).replace(/\u202F/g, '');

/** Размеры А0–А7 в мм с точностью до мм (ISO 216) — как в таблицах ФИПИ. */
export const RAZMERY: readonly Razmer[] = [
  { dlina: 1189, shirina: 841 },
  { dlina: 841, shirina: 594 },
  { dlina: 594, shirina: 420 },
  { dlina: 420, shirina: 297 },
  { dlina: 297, shirina: 210 },
  { dlina: 210, shirina: 148 },
  { dlina: 148, shirina: 105 },
  { dlina: 105, shirina: 74 },
];

/** Самый мелкий формат сюжета. */
export const MAX_FORMAT = RAZMERY.length - 1;

/** «А4» — русская буква, как в условии. */
export const A = (n: Format) => `А${n}`;

/** Сколько листов Аv получается из одного листа Аiz: 2^(v − iz). */
export const listov = (iz: Format, v: Format) => 2 ** (v - iz);

/** Площадь листа Аn в см²: 10000 : 2^n. */
export const ploshchadSm2 = (n: Format) => 10000 / 2 ** n;

/** Округление до ближайшего целого, кратного k. */
export const okruglit = (x: number, k: number) => Math.round(x / k) * k;

/** До скольких округлять длину и ширину: у А6 и мельче — до 5 мм, как в задачнике. */
export const kratnost = (n: Format): 5 | 10 => (n >= 6 ? 5 : 10);

/** Строка таблицы с форматом n или undefined. */
export function stroka(u: Uslovie, n: Format) {
  return u.stroki.find((s) => s.format === n);
}

/** Номер листа в таблице (1–4). */
export function nomerLista(u: Uslovie, n: Format): number {
  return u.stroki.findIndex((s) => s.format === n) + 1;
}

/** Формат таблицы, ближайший к n (при равенстве — больший лист). */
export function blizhayshiy(u: Uslovie, n: Format): Format {
  const f = u.stroki.map((s) => s.format).sort((a, b) => a - b);
  return f.reduce((best, m) => (Math.abs(m - n) < Math.abs(best - n) ? m : best), f[0]!);
}

/** Один шаг к соседнему формату: вниз — половина, вверх — два листа рядом. */
export function sosed(r: Razmer, vniz: boolean): Razmer {
  return vniz
    ? { dlina: r.shirina, shirina: r.dlina / 2 }
    : { dlina: r.shirina * 2, shirina: r.dlina };
}

export interface Vyvod extends Razmer {
  /** Строки разбора: откуда взялись размеры. Пусто — размеры из таблицы. */
  shagi: string[];
  /** Формат таблицы, от которого считали. */
  ot: Format;
}

/**
 * Размеры листа Аn по таблице условия: из строки таблицы или шагами от
 * ближайшего формата таблицы — так, как их находит ученик.
 */
export function razmeryPoTablice(u: Uslovie, n: Format): Vyvod {
  const m = blizhayshiy(u, n);
  const s = stroka(u, m)!;
  let r: Razmer = { dlina: s.dlina, shirina: s.shirina };
  const shagi: string[] = [];
  if (m === n) {
    return { ...r, shagi, ot: m };
  }
  const vniz = n > m;
  for (let k = m; k !== n; k += vniz ? 1 : -1) {
    const t = sosed(r, vniz);
    const to = vniz ? k + 1 : k - 1;
    shagi.push(
      vniz
        ? `Лист ${A(to)} — половина листа ${A(k)}: длина ${A(to)} равна ширине ${A(k)} — ${chislo(r.shirina)} мм, ширина ${A(to)} — половина длины ${A(k)}: ${chislo(r.dlina)} : 2 = ${chislo(t.shirina)} мм.`
        : `Лист ${A(to)} складывается из двух листов ${A(k)}: ширина ${A(to)} равна длине ${A(k)} — ${chislo(r.dlina)} мм, длина ${A(to)} вдвое больше ширины ${A(k)}: ${chislo(r.shirina)} · 2 = ${chislo(t.dlina)} мм.`,
    );
    r = t;
  }
  return { ...r, shagi, ot: m };
}

/* ── Раскрой листа А0 для рисунка ─────────────────────────────── */

export interface Raskroy {
  /** Размер листа А0 в мм рисунка: длина по горизонтали. */
  w: number;
  h: number;
  kuski: Kusok[];
  razrezy: Razrez[];
}

/**
 * Режем А0 (лёжа: длина по горизонтали) пополам параллельно меньшей
 * стороне, подписываем одну половину, вторую режем дальше. Пропорции —
 * точные (√2), чтобы листы на рисунке были подобны.
 */
export function raskroy(r: Raskladka): Raskroy {
  const W = 1000 * Math.SQRT2;
  const H = 1000;
  const kuski: Kusok[] = [];
  const razrezy: Razrez[] = [];
  let x = 0;
  let y = 0;
  let w = W;
  let h = H;
  r.khody.forEach((khod: Khod, i) => {
    const format = i + 1;
    if (w >= h) {
      /* Лежит: режем вертикально. */
      const pw = w / 2;
      razrezy.push({ x1: x + pw, y1: y, x2: x + pw, y2: y + h });
      if (khod === 'nachalo') {
        kuski.push({ format, x, y, w: pw, h });
        x += pw;
      } else {
        kuski.push({ format, x: x + pw, y, w: pw, h });
      }
      w = pw;
    } else {
      const ph = h / 2;
      razrezy.push({ x1: x, y1: y + ph, x2: x + w, y2: y + ph });
      if (khod === 'nachalo') {
        kuski.push({ format, x, y, w, h: ph });
        y += ph;
      } else {
        kuski.push({ format, x, y: y + ph, w, h: ph });
      }
      h = ph;
    }
  });
  kuski.push({ format: null, x, y, w, h });
  return { w: W, h: H, kuski, razrezy };
}
