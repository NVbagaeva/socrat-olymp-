/**
 * База, задание №3: движок рисунков — график по точкам, столбчатая
 * диаграмма, график зависимости и таблица. Чистые функции: данные →
 * строка SVG. Рисунок уходит в поле risunok задачи банка (тренажёр,
 * лист генератора) и в блоки теории {vid: 'risunok'}.
 *
 * Правила, ради которых движок написан своим, а не взят из graph/:
 *   - каждая точка стоит на узле сетки — значение читается однозначно;
 *   - подписи осей как в экзаменационных рисунках: числа месяца, месяцы,
 *     дни недели под группами делений, деления с ценой из условия;
 *   - цвета — только токены дизайн-системы (var(--graph-axis),
 *     var(--graph-grid), var(--chertezh-vershina)…), без запасных хексов:
 *     тёмная тема и ч/б печать листа подменяют сами переменные;
 *   - размер в px системы координат близок к экранному (ширина 300–420),
 *     шрифт 11–12 px — читается на телефоне 360 px без увеличения.
 */

import { CHISLA } from '@/lib/risunki/shrifty.js';

/* ── Стиль ─────────────────────────────────────────────────────── */

const C = {
  fon: 'var(--color-surface)',
  os: 'var(--graph-axis)',
  setka: 'var(--graph-grid)',
  tekst: 'var(--graph-axis)',
  stolbec: 'var(--chertezh-vershina)',
  vtoraya: 'var(--chertezh-vershina)',
  shapka: 'var(--color-surface-2)',
} as const;

const SANS = 'var(--font-sans, sans-serif)';
const FS = 11.5;
const FS_TABL = 12;

/** Число на подписи оси: десятичная запятая, типографский минус. */
export function chPodpis(x: number): string {
  const s = String(Math.round(x * 1000) / 1000);
  return s.replace('.', ',').replace('-', '−');
}

const px = (x: number): string => String(Math.round(x * 100) / 100);

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Примерная ширина строки в px: для раскладки полей и столбцов таблицы. */
export function shirinaTeksta(s: string, fs: number, cifry = false): number {
  let w = 0;
  for (const ch of s) {
    if (/[0-9]/.test(ch)) w += 0.56;
    else if (/[,.:;!|'’ ]/.test(ch)) w += 0.3;
    else if (/[−\-–—]/.test(ch)) w += cifry ? 0.6 : 0.4;
    else if (/[«»()]/.test(ch)) w += 0.42;
    else if (/[шщжмюЖШЩМЮWMm]/.test(ch)) w += 0.82;
    else if (/[А-ЯЁA-Z]/.test(ch)) w += 0.7;
    else w += 0.56;
  }
  return w * fs;
}

function tekst(
  x: number,
  y: number,
  s: string,
  o: { anchor?: 'start' | 'middle' | 'end'; fs?: number; slovo?: boolean; bold?: boolean } = {},
): string {
  const fs = o.fs ?? FS;
  const shrift = o.slovo === true ? `style="font-family:${SANS}"` : `font-family="${CHISLA}"`;
  return `<text x="${px(x)}" y="${px(y)}" text-anchor="${o.anchor ?? 'middle'}" ${shrift} font-size="${fs}"${o.bold === true ? ' font-weight="700"' : ''} fill="${C.tekst}">${esc(s)}</text>`;
}

const liniya = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  w: number,
): string =>
  `<line x1="${px(x1)}" y1="${px(y1)}" x2="${px(x2)}" y2="${px(y2)}" stroke="${stroke}" stroke-width="${w}"/>`;

/** Корень SVG: размер = viewBox, ширина подстраивается под колонку. */
function obertka(w: number, h: number, opisanie: string, telo: string[], vid: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="g3 g3-${vid}" data-engine="baza-grafik" viewBox="0 0 ${px(w)} ${px(h)}" width="${px(w)}" height="${px(h)}" role="img" aria-label="${esc(opisanie)}" style="max-width:100%;height:auto">` +
    `<title>${esc(opisanie)}</title>` +
    `<rect x="0" y="0" width="${px(w)}" height="${px(h)}" fill="${C.fon}"/>` +
    telo.join('') +
    `</svg>`;
  proverit(svg);
  return svg;
}

/** Самопроверка разметки: теги закрыты, нет мусора из шаблонов. */
function proverit(svg: string): void {
  if (/undefined|NaN|\$\{/.test(svg)) throw new Error('рисунок №3: мусор в разметке');
  const otkr = (svg.match(/<(?!\/)[a-z]+[^>]*[^/]>/g) ?? []).length;
  const zakr = (svg.match(/<\/[a-z]+>/g) ?? []).length;
  if (otkr !== zakr) throw new Error(`рисунок №3: открыто ${otkr}, закрыто ${zakr}`);
}

/* ── Оси ───────────────────────────────────────────────────────── */

/** Вертикальная ось: от min до max с шагом сетки shag. */
export interface OsY {
  min: number;
  max: number;
  shag: number;
  /** Подпись у каждой k-й линии сетки (по умолчанию у каждой). */
  podpisKazhdye?: number;
}

/** Группа делений по горизонтали с общей подписью: «вторник». */
export interface GruppaX {
  ot: number;
  do: number;
  podpis: string;
}

function urovni(os: OsY): number[] {
  const n = Math.round((os.max - os.min) / os.shag);
  if (n < 2 || n > 24 || Math.abs(n * os.shag - (os.max - os.min)) > 1e-9) {
    throw new Error(`рисунок №3: ось ${os.min}…${os.max} не делится на шаг ${os.shag}`);
  }
  return Array.from({ length: n + 1 }, (_, i) => Math.round((os.min + i * os.shag) * 1000) / 1000);
}

/** Значение лежит на линии сетки. */
export function naSetke(v: number, os: OsY): boolean {
  const k = (v - os.min) / os.shag;
  return Math.abs(k - Math.round(k)) < 1e-9 && v >= os.min - 1e-9 && v <= os.max + 1e-9;
}

interface Pole {
  left: number;
  top: number;
  w: number;
  h: number;
  y: (v: number) => number;
}

/** Поле с сеткой и подписями вертикальной оси. */
function pole(
  os: OsY,
  shirinaPolya: number,
  otstupNiz: number,
  telo: string[],
): Pole & { shirina: number; vysota: number } {
  const ur = urovni(os);
  const k = os.podpisKazhdye ?? 1;
  const podpisi = ur.map((v, i) => (i % k === 0 ? chPodpis(v) : ''));
  const left = 8 + Math.max(...podpisi.map((s) => shirinaTeksta(s, FS, true)));
  const rowH = ur.length <= 9 ? 24 : ur.length <= 13 ? 20 : ur.length <= 17 ? 16 : 13;
  const h = (ur.length - 1) * rowH;
  const top = 9;
  const y = (v: number): number => top + h - ((v - os.min) / (os.max - os.min)) * h;
  ur.forEach((v, i) => {
    telo.push(liniya(left, y(v), left + shirinaPolya, y(v), C.setka, 0.8));
    if (podpisi[i] !== '')
      telo.push(tekst(left - 5, y(v) + 4, podpisi[i] ?? '', { anchor: 'end' }));
  });
  return {
    left,
    top,
    w: shirinaPolya,
    h,
    y,
    shirina: left + shirinaPolya + 12,
    vysota: top + h + otstupNiz,
  };
}

/* ── График по точкам ──────────────────────────────────────────── */

export interface GrafikTochki {
  /** Подпись под каждым узлом по горизонтали ('' — без подписи). */
  podpisiX: readonly string[];
  /** Значение в каждом узле — на линии сетки. */
  y: readonly number[];
  os: OsY;
  /** Жирные точки (по умолчанию да); без них — сплошная ломаная. */
  tochki?: boolean;
  /** Подписи групп делений под осью: дни недели. */
  gruppyX?: readonly GruppaX[];
  /** Толстые вертикальные линии на этих узлах: границы суток. */
  granicy?: readonly number[];
  /** Ширина клетки по горизонтали, px. */
  kletka?: number;
  /** Подписи осей: «t, мин» справа, «T, °C» сверху. */
  podpisOsiX?: string;
  podpisOsiY?: string;
  /** Вторая линия на том же поле (№7: мальчики и девочки): пунктир и
      полые точки — различима и в ч/б печати. */
  vtoraya?: readonly number[];
  /** Легенда над полем: подпись первой и второй линии. */
  legenda?: readonly [string, string];
  opisanie: string;
}

/** Линейный график: точки на узлах, соединённые отрезками. */
export function grafikTochki(g: GrafikTochki): string {
  const n = g.y.length;
  if (g.podpisiX.length !== n)
    throw new Error('рисунок №3: подписей по x не столько, сколько точек');
  [...g.y, ...(g.vtoraya ?? [])].forEach((v) => {
    if (!naSetke(v, g.os)) throw new Error(`рисунок №3: точка ${v} не на сетке`);
  });
  if (g.vtoraya !== undefined && g.vtoraya.length !== n)
    throw new Error('рисунок №3: во второй линии не столько точек, сколько в первой');
  const kletka = g.kletka ?? Math.min(30, Math.max(20, 320 / (n - 1)));
  const telo: string[] = [];
  const niz = 20 + (g.gruppyX === undefined ? 0 : 16) + (g.podpisOsiX === undefined ? 0 : 0);
  const p = pole(g.os, kletka * (n - 1), niz, telo);
  const x = (i: number): number => p.left + i * kletka;
  for (let i = 0; i < n; i += 1) {
    const granica = g.granicy?.includes(i) === true;
    telo.push(liniya(x(i), p.top, x(i), p.top + p.h, granica ? C.os : C.setka, granica ? 1 : 0.8));
    const s = g.podpisiX[i] ?? '';
    if (s !== '') telo.push(tekst(x(i), p.top + p.h + 15, s));
  }
  for (const gr of g.gruppyX ?? []) {
    telo.push(
      tekst(
        (x(gr.ot) + x(gr.do)) / 2,
        p.top + p.h + (g.podpisiX.some((s) => s !== '') ? 31 : 15),
        gr.podpis,
        { slovo: true },
      ),
    );
  }
  /* Рамка осей: левая и нижняя. */
  telo.push(liniya(p.left, p.top, p.left, p.top + p.h, C.os, 1.2));
  telo.push(liniya(p.left, p.top + p.h, p.left + p.w, p.top + p.h, C.os, 1.2));
  const tochki = g.y.map((v, i) => `${px(x(i))},${px(p.y(v))}`).join(' ');
  telo.push(
    `<polyline points="${tochki}" fill="none" stroke="${C.os}" stroke-width="${g.tochki === false ? 1.8 : 1.4}" stroke-linejoin="round" stroke-linecap="round"/>`,
  );
  /* Вторая линия — под точками первой: полое кольцо крупнее точки, и
     совпавшие значения видны как точка в кольце. */
  if (g.vtoraya !== undefined) {
    const t2 = g.vtoraya.map((v, i) => `${px(x(i))},${px(p.y(v))}`).join(' ');
    telo.push(
      `<polyline points="${t2}" fill="none" stroke="${C.vtoraya}" stroke-width="1.4" stroke-dasharray="5 3" stroke-linejoin="round"/>`,
    );
    g.vtoraya.forEach((v, i) =>
      telo.push(
        `<circle cx="${px(x(i))}" cy="${px(p.y(v))}" r="4.6" fill="${C.fon}" stroke="${C.vtoraya}" stroke-width="1.5"/>`,
      ),
    );
  }
  if (g.tochki !== false) {
    g.y.forEach((v, i) =>
      telo.push(`<circle cx="${px(x(i))}" cy="${px(p.y(v))}" r="3.2" fill="${C.os}"/>`),
    );
  }
  let shirina = p.shirina;
  let verh = 0;
  if (g.legenda !== undefined) {
    /* Образцы линий с подписями — над полем (подпись оси y с легендой не ставить). */
    const ly = -8;
    const l0 = p.left;
    const w1 = shirinaTeksta(g.legenda[0], FS);
    telo.push(liniya(l0, ly, l0 + 22, ly, C.os, 1.4));
    telo.push(`<circle cx="${px(l0 + 11)}" cy="${ly}" r="3.2" fill="${C.os}"/>`);
    telo.push(tekst(l0 + 28, ly + 4, g.legenda[0], { anchor: 'start', slovo: true }));
    const l1 = l0 + 28 + w1 + 16;
    telo.push(
      `<line x1="${px(l1)}" y1="${ly}" x2="${px(l1 + 22)}" y2="${ly}" stroke="${C.vtoraya}" stroke-width="1.4" stroke-dasharray="5 3"/>`,
    );
    telo.push(
      `<circle cx="${px(l1 + 11)}" cy="${ly}" r="4.6" fill="${C.fon}" stroke="${C.vtoraya}" stroke-width="1.5"/>`,
    );
    telo.push(tekst(l1 + 28, ly + 4, g.legenda[1], { anchor: 'start', slovo: true }));
    shirina = Math.max(shirina, l1 + 28 + shirinaTeksta(g.legenda[1], FS) + 6);
    verh = 20;
  }
  if (g.podpisOsiX !== undefined) {
    telo.push(
      tekst(p.left + p.w + 6, p.top + p.h + 4, g.podpisOsiX, { anchor: 'start', slovo: true }),
    );
    shirina += shirinaTeksta(g.podpisOsiX, FS) + 2;
  }
  if (g.podpisOsiY !== undefined) {
    verh = Math.max(verh, 16);
    telo.push(tekst(p.left, p.top - 4, g.podpisOsiY, { anchor: 'start', slovo: true }));
  }
  return obertka(
    shirina,
    p.vysota + verh,
    g.opisanie,
    verh === 0 ? telo : [`<g transform="translate(0 ${verh})">`, ...telo, '</g>'],
    'liniya',
  );
}

/* ── Столбчатая диаграмма ──────────────────────────────────────── */

export interface Diagramma {
  /** Подпись под столбцом: «янв», «12». */
  podpisiX: readonly string[];
  y: readonly number[];
  os: OsY;
  kletka?: number;
  opisanie: string;
}

/** Столбцы от нуля (или от низа оси, если ось не включает ноль). */
export function diagramma(d: Diagramma): string {
  const n = d.y.length;
  d.y.forEach((v) => {
    if (!naSetke(v, d.os)) throw new Error(`рисунок №3: столбец ${v} не на сетке`);
  });
  const kletka = d.kletka ?? Math.min(32, Math.max(22, 330 / n));
  const telo: string[] = [];
  const p = pole(d.os, kletka * n, 20, telo);
  const osnova = d.os.min <= 0 && d.os.max >= 0 ? 0 : d.os.min;
  d.y.forEach((v, i) => {
    const x0 = p.left + i * kletka + kletka * 0.18;
    const w = kletka * 0.64;
    const y1 = Math.min(p.y(v), p.y(osnova));
    const h = Math.abs(p.y(v) - p.y(osnova));
    if (h > 0) {
      telo.push(
        `<rect x="${px(x0)}" y="${px(y1)}" width="${px(w)}" height="${px(h)}" fill="${C.stolbec}" fill-opacity="0.45" stroke="${C.stolbec}" stroke-width="1"/>`,
      );
    }
    telo.push(
      tekst(p.left + (i + 0.5) * kletka, p.top + p.h + 15, d.podpisiX[i] ?? '', {
        slovo: /[а-я]/.test(d.podpisiX[i] ?? ''),
        fs: /[а-я]/.test(d.podpisiX[i] ?? '') ? 10.5 : FS,
      }),
    );
  });
  telo.push(liniya(p.left, p.top, p.left, p.top + p.h, C.os, 1.2));
  telo.push(liniya(p.left, p.y(osnova), p.left + p.w, p.y(osnova), C.os, 1.2));
  if (osnova !== d.os.min)
    telo.push(liniya(p.left, p.top + p.h, p.left + p.w, p.top + p.h, C.setka, 0.8));
  return obertka(p.shirina, p.vysota, d.opisanie, telo, 'stolbcy');
}

/* ── Таблица ───────────────────────────────────────────────────── */

export interface Tablica {
  /** Строки шапки; ячейка шапки может занимать несколько столбцов. */
  shapka: readonly (readonly (string | { tekst: string; stolbcov: number })[])[];
  stroki: readonly (readonly string[])[];
  /** Выравнивание столбцов: первый обычно по левому краю. */
  vyravnivanie?: readonly ('start' | 'middle')[];
  opisanie: string;
}

/** Таблица в SVG: шапка жирным, сетка, столбцы по ширине текста. */
export function tablica(t: Tablica): string {
  const stolbcov = t.stroki[0]?.length ?? 0;
  const pad = 8;
  const rowH = 23;
  const shiriny = Array.from({ length: stolbcov }, (_, j) =>
    Math.max(
      ...t.stroki.map((r) => shirinaTeksta(r[j] ?? '', FS_TABL) + 2 * pad),
      ...t.shapka.map((r) => {
        let k = 0;
        for (const c of r) {
          const s = typeof c === 'string' ? 1 : c.stolbcov;
          if (k === j && s === 1)
            return shirinaTeksta(typeof c === 'string' ? c : c.tekst, FS_TABL) * 1.05 + 2 * pad;
          k += s;
        }
        return 0;
      }),
    ),
  );
  const xs = [1];
  for (const w of shiriny) xs.push((xs[xs.length - 1] ?? 0) + w);
  const W = (xs[xs.length - 1] ?? 0) + 1;
  const strok = t.shapka.length + t.stroki.length;
  const H = strok * rowH + 2;
  const telo: string[] = [];
  telo.push(
    `<rect x="1" y="1" width="${px(W - 2)}" height="${px(t.shapka.length * rowH)}" fill="${C.shapka}"/>`,
  );
  /* Шапка. */
  t.shapka.forEach((r, i) => {
    let j = 0;
    for (const c of r) {
      const s = typeof c === 'string' ? 1 : c.stolbcov;
      const x0 = xs[j] ?? 0;
      const x1 = xs[j + s] ?? W;
      telo.push(
        tekst((x0 + x1) / 2, 1 + i * rowH + 16, typeof c === 'string' ? c : c.tekst, {
          slovo: true,
          bold: true,
          fs: FS_TABL,
        }),
      );
      /* Вертикальная граница справа от ячейки. */
      if (j + s < stolbcov) telo.push(liniya(x1, 1 + i * rowH, x1, 1 + (i + 1) * rowH, C.os, 0.8));
      j += s;
    }
  });
  t.stroki.forEach((r, i) => {
    const y0 = 1 + (t.shapka.length + i) * rowH;
    r.forEach((c, j) => {
      const v = t.vyravnivanie?.[j] ?? (j === 0 ? 'start' : 'middle');
      const x0 = xs[j] ?? 0;
      const x1 = xs[j + 1] ?? W;
      telo.push(
        tekst(v === 'start' ? x0 + pad : (x0 + x1) / 2, y0 + 16, c, {
          anchor: v,
          slovo: /[^0-9 ,.:−\-–]/.test(c),
          fs: FS_TABL,
        }),
      );
      if (j + 1 < stolbcov) telo.push(liniya(x1, y0, x1, y0 + rowH, C.os, 0.8));
    });
  });
  for (let i = 1; i < strok; i += 1) {
    const y = 1 + i * rowH;
    telo.push(liniya(1, y, W - 1, y, C.os, i === t.shapka.length ? 1.2 : 0.8));
  }
  telo.push(
    `<rect x="1" y="1" width="${px(W - 2)}" height="${px(H - 2)}" fill="none" stroke="${C.os}" stroke-width="1.2"/>`,
  );
  return obertka(W, H, t.opisanie, telo, 'tablica');
}

/* ── Подписи ───────────────────────────────────────────────────── */

export const MESYACY_KRATKO = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
] as const;
