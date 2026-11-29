/** Метод интервалов и множества-промежутки на числовой прямой. */

export interface CritPoint {
  x: number;
  /** Кратность: чётная — знак не меняется. */
  mult: number;
  /** Ноль числителя (может входить в ответ) или ноль знаменателя (всегда выколот). */
  kind: 'zero' | 'pole';
}

export type Sign = '+' | '-';

/**
 * Знаки на промежутках: самый правый — знак старшего коэффициента,
 * при переходе через точку нечётной кратности знак меняется.
 * Возвращает n+1 знак слева направо для отсортированных точек.
 */
export function intervalSigns(points: readonly CritPoint[], leading: Sign = '+'): Sign[] {
  const pts = [...points].sort((a, b) => a.x - b.x);
  const signs: Sign[] = new Array(pts.length + 1);
  let s: Sign = leading;
  signs[pts.length] = s;
  for (let i = pts.length - 1; i >= 0; i--) {
    if (pts[i]!.mult % 2 === 1) s = s === '+' ? '-' : '+';
    signs[i] = s;
  }
  return signs;
}

export interface Interval {
  a: number; // -Infinity допустимо
  b: number; // Infinity допустимо
  aIn: boolean;
  bIn: boolean;
}
/** Отдельная точка — промежуток [a; a]. */

export type Rel = '>' | '>=' | '<' | '<=';

/** Решение неравенства f(x) rel 0 по знакам метода интервалов. */
export function solveBySigns(points: readonly CritPoint[], leading: Sign, rel: Rel): Interval[] {
  const pts = [...points].sort((a, b) => a.x - b.x);
  const signs = intervalSigns(pts, leading);
  const want: Sign = rel === '>' || rel === '>=' ? '+' : '-';
  const strict = rel === '>' || rel === '<';
  const res: Interval[] = [];
  for (let i = 0; i <= pts.length; i++) {
    if (signs[i] !== want) continue;
    const a = i === 0 ? -Infinity : pts[i - 1]!.x;
    const b = i === pts.length ? Infinity : pts[i]!.x;
    const aIn = i > 0 && !strict && pts[i - 1]!.kind === 'zero';
    const bIn = i < pts.length && !strict && pts[i]!.kind === 'zero';
    res.push({ a, b, aIn, bIn });
  }
  if (!strict) {
    for (const p of pts) {
      if (p.kind === 'zero') res.push({ a: p.x, b: p.x, aIn: true, bIn: true });
    }
  }
  return normalize(res);
}

/** Склейка: (1;2] ∪ [2;3) → (1;3); точки внутри поглощаются. */
export function normalize(list: readonly Interval[]): Interval[] {
  const xs = list
    .filter((i) => i.a < i.b || (i.a === i.b && i.aIn && i.bIn))
    .map((i) => ({ ...i }))
    .sort((p, q) => p.a - q.a || Number(q.aIn) - Number(p.aIn));
  const out: Interval[] = [];
  for (const cur of xs) {
    const last = out[out.length - 1];
    if (last && (cur.a < last.b || (cur.a === last.b && (last.bIn || cur.aIn)))) {
      if (cur.b > last.b) {
        last.b = cur.b;
        last.bIn = cur.bIn;
      } else if (cur.b === last.b) last.bIn = last.bIn || cur.bIn;
      if (cur.a === last.a) last.aIn = last.aIn || cur.aIn;
    } else out.push(cur);
  }
  return out;
}

export function sameSet(p: readonly Interval[], q: readonly Interval[], eps = 1e-6): boolean {
  const a = normalize(p);
  const b = normalize(q);
  if (a.length !== b.length) return false;
  const eq = (x: number, y: number) => x === y || Math.abs(x - y) < eps;
  return a.every((i, k) => {
    const j = b[k]!;
    return (
      eq(i.a, j.a) &&
      eq(i.b, j.b) &&
      (i.a === -Infinity || i.aIn === j.aIn) &&
      (i.b === Infinity || i.bIn === j.bIn)
    );
  });
}

function num(s: string): number {
  const t = s.trim().replace(/[−–]/g, '-').replace(',', '.');
  if (/^[+-]?(∞|inf)$/i.test(t)) return t.startsWith('-') ? -Infinity : Infinity;
  const v = Number(t);
  if (!Number.isFinite(v)) throw new Error(`Непонятное число «${s.trim()}»`);
  return v;
}

/** Разбор «(-∞;-2]∪(1;3)∪{5}». Пустое множество — «∅». */
export function parseIntervals(src: string): Interval[] {
  const s = src.replace(/\s+/g, '').replace(/U/g, '∪');
  if (s === '' || s === '∅') return [];
  return s.split('∪').map((part) => {
    if (part.startsWith('{') && part.endsWith('}')) {
      const v = num(part.slice(1, -1));
      return { a: v, b: v, aIn: true, bIn: true };
    }
    const m = /^([([])([^;]+);([^\])]+)([)\]])$/.exec(part);
    if (!m) throw new Error(`Не понял промежуток «${part}»`);
    return { a: num(m[2]!), b: num(m[3]!), aIn: m[1] === '[', bIn: m[4] === ']' };
  });
}

function show(x: number): string {
  if (x === Infinity) return '+∞';
  if (x === -Infinity) return '−∞';
  return String(Math.round(x * 1e6) / 1e6).replace('.', ',').replace('-', '−');
}

export function formatIntervals(list: readonly Interval[]): string {
  const n = normalize(list);
  if (!n.length) return '∅';
  return n
    .map((i) =>
      i.a === i.b ? `{${show(i.a)}}` : `${i.aIn ? '[' : '('}${show(i.a)}; ${show(i.b)}${i.bIn ? ']' : ')'}`,
    )
    .join(' ∪ ');
}

export function contains(list: readonly Interval[], x: number): boolean {
  return list.some(
    (i) => (x > i.a || (x === i.a && i.aIn)) && (x < i.b || (x === i.b && i.bIn)),
  );
}

/**
 * Ответ по разметке прямой: выделенные промежутки между отмеченными
 * точками (shaded[i] — промежуток слева от i-й точки, последний — справа
 * от всех) и отдельные закрашенные точки вне выделенного.
 */
export function answerFromMarks(points: readonly { x: number; open: boolean }[], shaded: readonly boolean[]): Interval[] {
  const pts = [...points].sort((a, b) => a.x - b.x);
  const out: Interval[] = [];
  for (let i = 0; i <= pts.length; i++) {
    if (!shaded[i]) continue;
    out.push({
      a: i === 0 ? -Infinity : pts[i - 1]!.x,
      b: i === pts.length ? Infinity : pts[i]!.x,
      aIn: i > 0 && !pts[i - 1]!.open,
      bIn: i < pts.length && !pts[i]!.open,
    });
  }
  pts.forEach((q, i) => {
    if (!q.open && !shaded[i] && !shaded[i + 1]) out.push({ a: q.x, b: q.x, aIn: true, bIn: true });
  });
  return normalize(out);
}
