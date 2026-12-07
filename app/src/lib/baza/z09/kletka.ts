/**
 * База, задание №9: движок рисунков на клетчатой бумаге. Чистые
 * функции: описание фигур → строка SVG. Рисунок уходит в поле risunok
 * задачи банка (тренажёр, лист генератора) и в блоки теории
 * {vid: 'risunok'}.
 *
 * Правила:
 *   - вершины многоугольников стоят в узлах сетки, центры кругов — тоже:
 *     длины по клеткам читаются однозначно;
 *   - ось y направлена вверх, как в тетради: точка (0; 0) — левый нижний
 *     узел сетки;
 *   - цвета — только токены дизайн-системы (var(--chertezh-…)), тёмная
 *     тема и ч/б печать подменяют сами переменные;
 *   - штриховка — узор <pattern> с ключом из данных рисунка: два рисунка
 *     на одной странице не делят один id;
 *   - на листе рисунок клетчатый (data-grid-cell): лист масштабирует его
 *     по клетке, 6 мм на печати, а не по ширине строки — высокий узкий
 *     участок не растягивается на страницу.
 */

/* ── Стиль ─────────────────────────────────────────────────────── */

const C = {
  fon: 'var(--color-surface)',
  setka: 'var(--chertezh-setka)',
  liniya: 'var(--chertezh-liniya)',
  zalivka: 'var(--chertezh-zalivka-siniy)',
  akcent: 'var(--chertezh-akcent)',
  akcentZalivka: 'var(--chertezh-akcent-zalivka)',
  tekst: 'var(--chertezh-tekst)',
} as const;

const SANS = 'var(--font-sans, sans-serif)';
/** Сторона клетки, px. */
export const KLETKA = 22;
const POLE = 4;

const px = (x: number): string => String(Math.round(x * 100) / 100);

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ── Описание рисунка ──────────────────────────────────────────── */

export type Tochka = readonly [number, number];

/** Как закрашена фигура: светлой заливкой, штриховкой или акцентом. */
export type Zalivka = 'svet' | 'shtrih' | 'akcent' | 'net';

export type Figura =
  | { vid: 'mnogougolnik'; tochki: readonly Tochka[]; zalivka?: Zalivka; podpis?: string }
  | { vid: 'krug'; c: Tochka; r: number; zalivka?: Zalivka }
  /** Кольцо между кругами радиусов r1 < r2 с общим центром. */
  | { vid: 'kolco'; c: Tochka; r1: number; r2: number; zalivka?: Zalivka }
  /** Сектор: от угла ot до угла do (в градусах, против часовой стрелки). */
  | { vid: 'sektor'; c: Tochka; r: number; ot: number; do: number; zalivka?: Zalivka }
  | { vid: 'otrezok'; a: Tochka; b: Tochka };

export interface RisunokKletki {
  /** Размер листа в клетках. */
  w: number;
  h: number;
  figury: readonly Figura[];
  /** Подпись для чтения с экрана. */
  opisanie: string;
}

/* ── Сборка ────────────────────────────────────────────────────── */

/** Короткий ключ рисунка для id узора штриховки. */
function klyuch(s: string): string {
  let hash = 0x811c9dc5;
  for (const ch of s) {
    hash ^= ch.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** Самопроверка разметки: теги закрыты, нет мусора из шаблонов. */
function proverit(svg: string): void {
  if (/undefined|NaN|\$\{/.test(svg)) throw new Error('рисунок №9: мусор в разметке');
  const otkr = (svg.match(/<(?!\/)[a-z]+[^>]*[^/]>/g) ?? []).length;
  const zakr = (svg.match(/<\/[a-z]+>/g) ?? []).length;
  if (otkr !== zakr) throw new Error(`рисунок №9: открыто ${otkr}, закрыто ${zakr}`);
}

/** Рисунок на клетчатой бумаге → SVG. */
export function kletka(r: RisunokKletki): string {
  const { w, h } = r;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 2 || h < 2 || w > 16 || h > 14) {
    throw new Error(`рисунок №9: лист ${w}×${h}`);
  }
  const W = w * KLETKA + 2 * POLE;
  const H = h * KLETKA + 2 * POLE;
  const X = (x: number): number => POLE + x * KLETKA;
  const Y = (y: number): number => POLE + (h - y) * KLETKA;
  const vnutri = ([x, y]: Tochka): boolean => x >= 0 && x <= w && y >= 0 && y <= h;
  const id = `g9s-${klyuch(JSON.stringify(r))}`;
  const nuzhnaShtrihovka = r.figury.some((f) => 'zalivka' in f && f.zalivka === 'shtrih');

  const fill = (z: Zalivka | undefined): string => {
    if (z === 'shtrih') return `url(#${id})`;
    if (z === 'akcent') return C.akcentZalivka;
    if (z === 'net') return 'none';
    return C.zalivka;
  };
  const stroke = (z: Zalivka | undefined): string => (z === 'akcent' ? C.akcent : C.liniya);

  const telo: string[] = [];
  if (nuzhnaShtrihovka) {
    telo.push(
      `<defs><pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
        `<line x1="0" y1="0" x2="0" y2="5" stroke="${C.liniya}" stroke-width="1.3"/></pattern></defs>`,
    );
  }
  telo.push(`<rect x="0" y="0" width="${px(W)}" height="${px(H)}" fill="${C.fon}"/>`);
  const setka: string[] = [];
  for (let i = 0; i <= w; i += 1) setka.push(`M${px(X(i))} ${px(Y(0))}V${px(Y(h))}`);
  for (let j = 0; j <= h; j += 1) setka.push(`M${px(X(0))} ${px(Y(j))}H${px(X(w))}`);
  telo.push(
    `<path d="${setka.join('')}" stroke="${C.setka}" stroke-width="0.8" stroke-opacity="0.7" fill="none"/>`,
  );

  const krugPut = (c: Tochka, rad: number, protiv: boolean): string => {
    const [cx, cy] = [X(c[0]), Y(c[1])];
    const R = rad * KLETKA;
    const sw = protiv ? 0 : 1;
    return `M${px(cx + R)} ${px(cy)}A${px(R)} ${px(R)} 0 1 ${sw} ${px(cx - R)} ${px(cy)}A${px(R)} ${px(R)} 0 1 ${sw} ${px(cx + R)} ${px(cy)}Z`;
  };

  for (const f of r.figury) {
    if (f.vid === 'mnogougolnik') {
      if (!f.tochki.every(vnutri)) throw new Error('рисунок №9: вершина вне листа');
      const d = f.tochki.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${px(X(x))} ${px(Y(y))}`);
      telo.push(
        `<path d="${d.join('')}Z" fill="${fill(f.zalivka)}" stroke="${stroke(f.zalivka)}" stroke-width="2" stroke-linejoin="round"/>`,
      );
      if (f.podpis !== undefined) {
        const cx = f.tochki.reduce((s, t) => s + t[0], 0) / f.tochki.length;
        const cy = f.tochki.reduce((s, t) => s + t[1], 0) / f.tochki.length;
        telo.push(
          `<text x="${px(X(cx))}" y="${px(Y(cy) + 4)}" text-anchor="middle" style="font-family:${SANS}" font-size="13" font-weight="600" fill="${C.tekst}">${esc(f.podpis)}</text>`,
        );
      }
    } else if (f.vid === 'krug') {
      const [cx, cy] = f.c;
      if (!vnutri([cx - f.r, cy - f.r]) || !vnutri([cx + f.r, cy + f.r])) {
        throw new Error('рисунок №9: круг вне листа');
      }
      telo.push(
        `<circle cx="${px(X(cx))}" cy="${px(Y(cy))}" r="${px(f.r * KLETKA)}" fill="${fill(f.zalivka)}" stroke="${stroke(f.zalivka)}" stroke-width="2"/>`,
      );
    } else if (f.vid === 'kolco') {
      const [cx, cy] = f.c;
      if (!(f.r1 < f.r2) || !vnutri([cx - f.r2, cy - f.r2]) || !vnutri([cx + f.r2, cy + f.r2])) {
        throw new Error('рисунок №9: кольцо вне листа');
      }
      telo.push(
        `<path d="${krugPut(f.c, f.r2, false)}${krugPut(f.c, f.r1, true)}" fill="${fill(f.zalivka)}" fill-rule="evenodd" stroke="${stroke(f.zalivka)}" stroke-width="2"/>`,
      );
    } else if (f.vid === 'sektor') {
      const [cx, cy] = f.c;
      if (!vnutri([cx - f.r, cy - f.r]) || !vnutri([cx + f.r, cy + f.r])) {
        throw new Error('рисунок №9: сектор вне листа');
      }
      const R = f.r * KLETKA;
      const ugol = (((f.do - f.ot) % 360) + 360) % 360;
      const tochka = (g: number): [number, number] => [
        X(cx) + R * Math.cos((g * Math.PI) / 180),
        Y(cy) - R * Math.sin((g * Math.PI) / 180),
      ];
      const [x1, y1] = tochka(f.ot);
      const [x2, y2] = tochka(f.do);
      telo.push(
        `<circle cx="${px(X(cx))}" cy="${px(Y(cy))}" r="${px(R)}" fill="none" stroke="${C.liniya}" stroke-width="2"/>`,
        `<path d="M${px(X(cx))} ${px(Y(cy))}L${px(x1)} ${px(y1)}A${px(R)} ${px(R)} 0 ${ugol > 180 ? 1 : 0} 0 ${px(x2)} ${px(y2)}Z" fill="${fill(f.zalivka)}" stroke="${C.liniya}" stroke-width="2" stroke-linejoin="round"/>`,
      );
    } else {
      if (!vnutri(f.a) || !vnutri(f.b)) throw new Error('рисунок №9: отрезок вне листа');
      telo.push(
        `<line x1="${px(X(f.a[0]))}" y1="${px(Y(f.a[1]))}" x2="${px(X(f.b[0]))}" y2="${px(Y(f.b[1]))}" stroke="${C.liniya}" stroke-width="2"/>`,
      );
    }
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" class="g9" data-engine="baza-kletka" data-grid-cell="${KLETKA}" data-cell-mm="6" viewBox="0 0 ${px(W)} ${px(H)}" width="${px(W)}" height="${px(H)}" role="img" aria-label="${esc(r.opisanie)}" style="max-width:100%;height:auto">` +
    `<title>${esc(r.opisanie)}</title>` +
    telo.join('') +
    `</svg>`;
  proverit(svg);
  return svg;
}

/* ── Геометрия узлов ───────────────────────────────────────────── */

/**
 * Одно из восьми положений фигуры (повороты на 90° и отражения),
 * затем сдвиг в лист с полем в одну клетку. Возвращает точки и размер
 * листа.
 */
export function razmestit(
  tochki: readonly Tochka[],
  polozhenie: number,
  pole = 1,
): { tochki: Tochka[]; w: number; h: number } {
  const k = ((polozhenie % 8) + 8) % 8;
  const t = tochki.map(([x, y]): Tochka => {
    let [a, b] = k % 2 === 1 ? [y, x] : [x, y];
    if (k & 2) a = -a;
    if (k & 4) b = -b;
    return [a, b];
  });
  const minX = Math.min(...t.map((p) => p[0]));
  const minY = Math.min(...t.map((p) => p[1]));
  const sdvig = t.map(([x, y]): Tochka => [x - minX + pole, y - minY + pole]);
  const w = Math.max(...sdvig.map((p) => p[0])) + pole;
  const h = Math.max(...sdvig.map((p) => p[1])) + pole;
  return { tochki: sdvig, w, h };
}

/** Точки из плоского списка параметров [x1, y1, x2, y2, …]. */
export function izSpiska(s: readonly number[]): Tochka[] {
  const out: Tochka[] = [];
  for (let i = 0; i + 1 < s.length; i += 2) out.push([s[i] ?? 0, s[i + 1] ?? 0]);
  return out;
}

/** Плоский список из точек. */
export const vSpisok = (t: readonly Tochka[]): number[] => t.flatMap(([x, y]) => [x, y]);

const nodd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : nodd(b, a % b));

/** Точка внутри многоугольника (строго, не на границе) — лучом. */
function vnutriMnogougolnika(x: number, y: number, t: readonly Tochka[]): boolean {
  let v = false;
  for (let i = 0, j = t.length - 1; i < t.length; j = i, i += 1) {
    const [xi, yi] = t[i] ?? [0, 0];
    const [xj, yj] = t[j] ?? [0, 0];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) v = !v;
  }
  return v;
}

/** Узел на стороне многоугольника. */
function naGranice(x: number, y: number, t: readonly Tochka[]): boolean {
  for (let i = 0, j = t.length - 1; i < t.length; j = i, i += 1) {
    const [xi, yi] = t[i] ?? [0, 0];
    const [xj, yj] = t[j] ?? [0, 0];
    const kros = (xj - xi) * (y - yi) - (yj - yi) * (x - xi);
    if (
      kros === 0 &&
      x >= Math.min(xi, xj) &&
      x <= Math.max(xi, xj) &&
      y >= Math.min(yi, yj) &&
      y <= Math.max(yi, yj)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Удвоенная площадь многоугольника с вершинами в узлах — по формуле
 * Пика, подсчётом узлов: S = В + Г/2 − 1. Независимая проверка ответа:
 * решение считает площадь формулами фигур.
 */
export function dvePloshchadiPoPiku(t: readonly Tochka[]): number {
  let gran = 0;
  for (let i = 0, j = t.length - 1; i < t.length; j = i, i += 1) {
    const [xi, yi] = t[i] ?? [0, 0];
    const [xj, yj] = t[j] ?? [0, 0];
    gran += nodd(Math.abs(xj - xi), Math.abs(yj - yi));
  }
  const xs = t.map((p) => p[0]);
  const ys = t.map((p) => p[1]);
  let vnutr = 0;
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) {
      if (!naGranice(x, y, t) && vnutriMnogougolnika(x, y, t)) vnutr += 1;
    }
  }
  return 2 * vnutr + gran - 2;
}
