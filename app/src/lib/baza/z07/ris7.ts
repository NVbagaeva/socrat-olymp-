/**
 * База, №7: рисунки графиков функций — координатная плоскость в клетку,
 * кривая, касательные, точки и интервалы на оси Ox. Один рисунок или
 * несколько маленьких «панелей» с подписями А) Б) В) Г) — как в
 * экзаменационных заданиях на соответствие.
 *
 * Чистые функции: описание → строка SVG. Цвета — только токены
 * дизайн-системы (var(--graph-axis), var(--graph-grid),
 * var(--color-primary), var(--graph-accent)): тёмная тема и печать листа
 * подменяют сами переменные.
 */

import { BUKVY, CHISLA } from '@/lib/risunki/shrifty.js';

const C = {
  fon: 'var(--color-surface)',
  os: 'var(--graph-axis)',
  setka: 'var(--graph-grid)',
  krivaya: 'var(--color-primary)',
  kasat: 'var(--graph-accent)',
} as const;

const px = (x: number): string => String(Math.round(x * 100) / 100);

export interface Okno {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Krivaya {
  f: (x: number) => number;
  /** Область определения на рисунке; по умолчанию — всё окно. */
  ot?: number;
  do?: number;
}

/** Касательная в точке (x; y) с угловым коэффициентом k. */
export interface Kasatelnaya {
  x: number;
  y: number;
  k: number;
  /** Половина длины отрезка касательной по горизонтали, клеток. */
  dl?: number;
}

/** Подпись точки на оси Ox: буква и, если нужно, пунктир до графика. */
export interface MetkaX {
  x: number;
  t: string;
  /** Ордината точки графика: пунктир от оси до неё. */
  doY?: number;
  /** Буква над осью (когда график под осью — под ней). */
  verh?: boolean;
  /** Буква прописная латинская (A, B…) или строчная (a, b…): обе — курсивом. */
}

export interface Panel {
  okno: Okno;
  cell: number;
  krivye: Krivaya[];
  kasatelnye?: Kasatelnaya[];
  metki?: MetkaX[];
  /** Подписи 0 и 1 на осях (по умолчанию есть). */
  edinicy?: boolean;
  /** Подпись графика: «y = f(x)» в точке (x; y) окна. */
  podpis?: { x: number; y: number; t: string };
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const tekst = (
  x: number,
  y: number,
  s: string,
  o: { anchor?: string; fs?: number; kursiv?: boolean; zhirno?: boolean } = {},
): string =>
  `<text x="${px(x)}" y="${px(y)}" text-anchor="${o.anchor ?? 'middle'}" font-family="${o.kursiv === true ? BUKVY : CHISLA}"${o.kursiv === true ? ' font-style="italic"' : ''}${o.zhirno === true ? ' font-weight="700"' : ''} font-size="${o.fs ?? 12}" fill="${C.os}">${esc(s)}</text>`;

const liniya = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  st: string,
  w: number,
  dash?: string,
) =>
  `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" stroke="${st}" stroke-width="${w}"${dash === undefined ? '' : ` stroke-dasharray="${dash}"`}/>`;

const PAD = 10;

/** Размер панели в px. */
export function razmerPaneli(p: Panel): { w: number; h: number } {
  return {
    w: (p.okno.x1 - p.okno.x0) * p.cell + 2 * PAD,
    h: (p.okno.y1 - p.okno.y0) * p.cell + 2 * PAD,
  };
}

/** Панель в группе со сдвигом (ox; oy). clip — id обрезки по окну. */
function panelSvg(p: Panel, ox: number, oy: number, clip: string): string {
  const { okno: o, cell } = p;
  const X = (x: number): number => ox + PAD + (x - o.x0) * cell;
  const Y = (y: number): number => oy + PAD + (o.y1 - y) * cell;
  const out: string[] = [];
  const w = (o.x1 - o.x0) * cell;
  const h = (o.y1 - o.y0) * cell;
  out.push(
    `<clipPath id="${clip}"><rect x="${px(X(o.x0))}" y="${px(Y(o.y1))}" width="${px(w)}" height="${px(h)}"/></clipPath>`,
  );
  for (let x = Math.ceil(o.x0); x <= o.x1; x += 1)
    out.push(liniya(X(x), Y(o.y1), X(x), Y(o.y0), C.setka, 0.8));
  for (let y = Math.ceil(o.y0); y <= o.y1; y += 1)
    out.push(liniya(X(o.x0), Y(y), X(o.x1), Y(y), C.setka, 0.8));
  /* Оси со стрелками. */
  const strelka = (x: number, y: number, vverh: boolean): string =>
    vverh
      ? `<path d="M${px(x)} ${px(y - 6)} L${px(x - 3.2)} ${px(y + 2)} L${px(x + 3.2)} ${px(y + 2)} Z" fill="${C.os}"/>`
      : `<path d="M${px(x + 6)} ${px(y)} L${px(x - 2)} ${px(y - 3.2)} L${px(x - 2)} ${px(y + 3.2)} Z" fill="${C.os}"/>`;
  if (o.y0 <= 0 && o.y1 >= 0) {
    out.push(liniya(X(o.x0) - 4, Y(0), X(o.x1) + 4, Y(0), C.os, 1.3));
    out.push(strelka(X(o.x1) + 4, Y(0), false));
    out.push(tekst(X(o.x1) + 2, Y(0) + 13, 'x', { kursiv: true, fs: 12 }));
  }
  if (o.x0 <= 0 && o.x1 >= 0) {
    out.push(liniya(X(0), Y(o.y0) + 4, X(0), Y(o.y1) - 4, C.os, 1.3));
    out.push(strelka(X(0), Y(o.y1) - 4, true));
    out.push(tekst(X(0) + 9, Y(o.y1) + 3, 'y', { kursiv: true, fs: 12 }));
  }
  if (p.edinicy !== false && o.x0 <= 0 && o.x1 >= 1 && o.y0 <= 0 && o.y1 >= 1) {
    const fs = cell < 16 ? 9.5 : 11;
    out.push(tekst(X(0) - 3, Y(0) + fs, '0', { anchor: 'end', fs }));
    out.push(tekst(X(1) + 3, Y(0) + fs, '1', { anchor: 'start', fs }));
    out.push(tekst(X(0) - 3, Y(1) + fs - 1, '1', { anchor: 'end', fs }));
  }
  /* Пунктиры от оси к графику — под кривой. */
  for (const m of p.metki ?? []) {
    if (m.doY !== undefined && Math.abs(m.doY) > 0.15)
      out.push(liniya(X(m.x), Y(0), X(m.x), Y(m.doY), C.os, 0.9, '3 3'));
  }
  /* Кривые. */
  for (const k of p.krivye) {
    const a = Math.max(k.ot ?? o.x0, o.x0 - 0.5);
    const b = Math.min(k.do ?? o.x1, o.x1 + 0.5);
    const n = Math.max(8, Math.round((b - a) / 0.02));
    const pts: string[] = [];
    for (let i = 0; i <= n; i += 1) {
      const x = a + ((b - a) * i) / n;
      const y = Math.max(o.y0 - 2, Math.min(o.y1 + 2, k.f(x)));
      pts.push(`${px(X(x))},${px(Y(y))}`);
    }
    out.push(
      `<polyline clip-path="url(#${clip})" points="${pts.join(' ')}" fill="none" stroke="${C.krivaya}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`,
    );
  }
  for (const t of p.kasatelnye ?? []) {
    const dl = t.dl ?? 2.5 / Math.sqrt(1 + t.k * t.k);
    out.push(
      `<g clip-path="url(#${clip})">${liniya(X(t.x - dl), Y(t.y - t.k * dl), X(t.x + dl), Y(t.y + t.k * dl), C.kasat, 1.7)}</g>`,
    );
    out.push(`<circle cx="${px(X(t.x))}" cy="${px(Y(t.y))}" r="2.8" fill="${C.os}"/>`);
  }
  for (const m of p.metki ?? []) {
    out.push(`<circle cx="${px(X(m.x))}" cy="${px(Y(0))}" r="2.4" fill="${C.os}"/>`);
    out.push(
      tekst(X(m.x) + (m.verh === true ? 0 : 0), m.verh === true ? Y(0) - 6 : Y(0) + 15, m.t, {
        kursiv: true,
        fs: 13,
      }),
    );
  }
  if (p.podpis !== undefined)
    out.push(tekst(X(p.podpis.x), Y(p.podpis.y), p.podpis.t, { kursiv: true, fs: 12 }));
  return out.join('');
}

/** Простая свёртка строки: уникальные id обрезок у разных рисунков одной страницы. */
function hash(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function obertka(w: number, h: number, opisanie: string, telo: string): string {
  const id = hash(telo + opisanie);
  const t = telo.replace(/CLIP(\d+)/g, `g7-${id}-$1`);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="g7" data-engine="baza-grafik" viewBox="0 0 ${px(w)} ${px(h)}" width="${px(w)}" height="${px(h)}" role="img" aria-label="${esc(opisanie)}" style="max-width:100%;height:auto">` +
    `<title>${esc(opisanie)}</title>` +
    `<rect x="0" y="0" width="${px(w)}" height="${px(h)}" fill="${C.fon}"/>` +
    t +
    `</svg>`;
  if (/undefined|NaN|\$\{/.test(svg)) throw new Error('рисунок №7: мусор в разметке');
  return svg;
}

/** Один график. */
export function grafik(p: Panel, opisanie: string): string {
  const { w, h } = razmerPaneli(p);
  return obertka(w, h + 6, opisanie, panelSvg(p, 0, 0, 'CLIP0'));
}

/**
 * Несколько панелей с подписями «А)», «1)» в рядах по cols штук. ryady —
 * необязательные заголовки рядов («Графики функций»): над каждым рядом.
 */
export function paneli(
  spisok: readonly { metka: string; p: Panel }[],
  cols: number,
  opisanie: string,
  zagolovki?: readonly string[],
): string {
  const r0 = razmerPaneli(spisok[0]?.p as Panel);
  const lev = 20;
  const zag = zagolovki === undefined ? 0 : 18;
  const shirina = cols * (r0.w + lev) + 4;
  const ryadov = Math.ceil(spisok.length / cols);
  const ryadH = r0.h + 8 + zag;
  const telo: string[] = [];
  spisok.forEach((s, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const ox = c * (r0.w + lev) + lev;
    const oy = r * ryadH + zag;
    if (c === 0 && zagolovki?.[r] !== undefined)
      telo.push(
        `<text x="${px(shirina / 2)}" y="${px(oy - 5)}" text-anchor="middle" style="font-family:var(--font-sans, sans-serif)" font-size="11" font-weight="700" fill="${C.os}">${esc(zagolovki[r] ?? '')}</text>`,
      );
    telo.push(tekst(ox - 4, oy + 16, s.metka, { anchor: 'end', fs: 12, zhirno: true }));
    telo.push(panelSvg(s.p, ox, oy, `CLIP${i}`));
  });
  return obertka(shirina, ryadov * ryadH, opisanie, telo.join(''));
}
