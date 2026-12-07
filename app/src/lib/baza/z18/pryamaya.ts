/**
 * База, задание «Числа и неравенства»: движок рисунков — координатная
 * прямая с отмеченными точками и числами, и решения неравенств на
 * прямой (промежутки с закрашенными и выколотыми концами). Чистые
 * функции: данные → строка SVG; рисунок уходит в поле risunok задачи
 * банка и в блоки теории {vid: 'risunok'}.
 *
 * Цвета — только токены дизайн-системы (var(--graph-axis),
 * var(--chertezh-vershina), var(--color-surface)), без запасных хексов:
 * тёмная тема и ч/б печать подменяют сами переменные.
 */

import { BUKVY, CHISLA } from '@/lib/risunki/shrifty.js';

const C = {
  fon: 'var(--color-surface)',
  os: 'var(--graph-axis)',
  tochka: 'var(--chertezh-vershina)',
  reshenie: 'var(--chertezh-vershina)',
} as const;

const px = (x: number): string => String(Math.round(x * 100) / 100);

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Число на подписи: десятичная запятая, типографский минус. */
export function chPodpis(x: number): string {
  const s = String(Math.round(x * 1000) / 1000);
  return s.replace('.', ',').replace('-', '−');
}

function tekst(
  x: number,
  y: number,
  s: string,
  o: { kursiv?: boolean; bold?: boolean; fs?: number; anchor?: 'start' | 'middle' | 'end' } = {},
): string {
  const shrift = o.kursiv === true ? BUKVY : CHISLA;
  return (
    `<text x="${px(x)}" y="${px(y)}" text-anchor="${o.anchor ?? 'middle'}" font-family="${shrift}"` +
    ` font-size="${o.fs ?? 13}"${o.kursiv === true ? ' font-style="italic"' : ''}` +
    `${o.bold === true ? ' font-weight="700"' : ''} fill="${C.os}">${esc(s)}</text>`
  );
}

function obertka(w: number, h: number, opisanie: string, telo: string[]): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="g18" data-engine="baza-pryamaya" viewBox="0 0 ${px(w)} ${px(h)}" width="${px(w)}" height="${px(h)}" role="img" aria-label="${esc(opisanie)}" style="max-width:100%;height:auto">` +
    `<title>${esc(opisanie)}</title>` +
    `<rect x="0" y="0" width="${px(w)}" height="${px(h)}" fill="${C.fon}"/>` +
    telo.join('') +
    '</svg>'
  );
}

/** Ось со стрелкой вправо. */
function os(x1: number, x2: number, y: number): string {
  return (
    `<line x1="${px(x1)}" y1="${px(y)}" x2="${px(x2)}" y2="${px(y)}" stroke="${C.os}" stroke-width="1.3"/>` +
    `<path d="M${px(x2)} ${px(y)} l-8 -3.5 v7 z" fill="${C.os}"/>`
  );
}

/* ── Прямая с точками ──────────────────────────────────────────── */

export interface Metka {
  x: number;
  /** Подпись над меткой: «A», «m». */
  podpis: string;
  /** Буква-переменная (m, n) — курсивом; точка (A, B) — прямым полужирным. */
  peremennaya?: boolean;
}

/**
 * Координатная прямая от `ot` до `doX` (целые) с делениями в целых
 * точках и подписями чисел под ними; над прямой — точки и числа-буквы.
 */
export function pryamayaSTochkami(
  ot: number,
  doX: number,
  metki: readonly Metka[],
  opisanie: string,
): string {
  const n = doX - ot;
  const U = Math.min(44, 360 / n);
  const pad = 22;
  const w = n * U + 2 * pad + 10;
  const h = 64;
  const y = 34;
  const X = (x: number) => pad + (x - ot) * U;
  const telo: string[] = [os(pad - 12, w - 4, y)];
  for (let k = ot; k <= doX; k += 1) {
    telo.push(
      `<line x1="${px(X(k))}" y1="${px(y - 4)}" x2="${px(X(k))}" y2="${px(y + 4)}" stroke="${C.os}" stroke-width="1.2"/>`,
      tekst(X(k), y + 19, chPodpis(k), { fs: 12 }),
    );
  }
  for (const m of metki) {
    telo.push(
      `<circle cx="${px(X(m.x))}" cy="${px(y)}" r="3.6" fill="${m.peremennaya === true ? C.os : C.tochka}"/>`,
      tekst(
        X(m.x),
        y - 10,
        m.podpis,
        m.peremennaya === true ? { kursiv: true, fs: 15 } : { bold: true, fs: 13 },
      ),
    );
  }
  return obertka(w, h, opisanie, telo);
}

/* ── Решения неравенств на прямой ──────────────────────────────── */

/** Конец промежутка: значение, подпись (TeX не нужен — число), входит ли. */
export interface Konec {
  x: number;
  podpis: string;
  vhodit: boolean;
}

/** Промежуток: null — бесконечность в эту сторону. */
export interface Promezhutok {
  ot: Konec | null;
  do: Konec | null;
}

/**
 * Несколько решений, каждое на своей прямой, с номером слева: «1)»,
 * «2)»… Прямые схематичные, как в экзаменационных рисунках: все концы
 * всех решений расставлены по порядку на равных расстояниях (так 0 и
 * 0,1 не сливаются рядом с 10), подписаны только концы этой прямой.
 */
export function resheniyaNaPryamyh(
  resheniya: readonly (readonly Promezhutok[])[],
  opisanie: string,
): string {
  const lw = 30;
  const dlina = 280;
  const w = lw + dlina + 20;
  const rowH = 52;
  const h = resheniya.length * rowH + 6;
  const vse = [
    ...new Set(
      resheniya.flatMap((r) =>
        r.flatMap((p) => [p.ot, p.do].filter((k): k is Konec => k !== null).map((k) => k.x)),
      ),
    ),
  ].sort((a, b) => a - b);
  const shag = (dlina - 60) / Math.max(1, vse.length - 1);
  const X = (x: number) =>
    lw + 30 + vse.indexOf(x) * shag + (vse.length === 1 ? (dlina - 60) / 2 : 0);
  const telo: string[] = [];
  resheniya.forEach((r, i) => {
    const y = 24 + i * rowH;
    telo.push(tekst(4, y + 5, `${i + 1})`, { anchor: 'start', fs: 13 }));
    telo.push(os(lw, w - 6, y));
    const koncy: Konec[] = [];
    for (const p of r) {
      const a = p.ot === null ? lw + 2 : X(p.ot.x);
      const b = p.do === null ? w - 14 : X(p.do.x);
      telo.push(
        `<line x1="${px(a)}" y1="${px(y)}" x2="${px(b)}" y2="${px(y)}" stroke="${C.reshenie}" stroke-width="5" stroke-opacity="0.55" stroke-linecap="butt"/>`,
      );
      if (p.ot !== null) koncy.push(p.ot);
      if (p.do !== null) koncy.push(p.do);
    }
    /* Общий конец двух промежутков (выколотая точка внутри объединения)
       рисуется один раз: выколотой, если не входит хотя бы в один. */
    const poX = new Map<number, Konec>();
    for (const k of koncy) {
      const byl = poX.get(k.x);
      poX.set(k.x, byl === undefined ? k : { ...k, vhodit: byl.vhodit && k.vhodit });
    }
    for (const k of poX.values()) {
      telo.push(
        `<circle cx="${px(X(k.x))}" cy="${px(y)}" r="4" fill="${k.vhodit ? C.os : C.fon}" stroke="${C.os}" stroke-width="1.5"/>`,
        tekst(X(k.x), y + 20, k.podpis, { fs: 12 }),
      );
    }
  });
  return obertka(w, h, opisanie, telo);
}
