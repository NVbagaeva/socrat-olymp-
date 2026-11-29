/**
 * Безопасный разбор выражений: рекурсивный спуск → дерево → замыкание.
 * Никакого eval / new Function. Ошибки — по-русски, с позицией.
 *
 * Поддержано: + − * / ^, унарный минус, неявное умножение (2x, 3(x+1), xy),
 * функции sqrt, abs, ln, lg, log(x) = lg x, log(a; x) / log(a, x),
 * sin, cos, tg/tan, ctg/cot, arcsin, arccos, arctg/atan, exp, sign,
 * константы pi/π, e. Десятичный разделитель — точка или запятая между цифрами.
 */

export type Node =
  | { k: 'num'; v: number }
  | { k: 'var'; name: string }
  | { k: 'neg'; a: Node }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { k: 'call'; f: string; args: Node[] };

export class ExprError extends Error {
  pos: number;
  constructor(message: string, pos: number) {
    super(message);
    this.pos = pos;
  }
}

const FUNCS: Record<string, { n: number[]; f: (...a: number[]) => number }> = {
  sqrt: { n: [1], f: Math.sqrt },
  abs: { n: [1], f: Math.abs },
  ln: { n: [1], f: Math.log },
  lg: { n: [1], f: Math.log10 },
  log: { n: [1, 2], f: (a, b) => (b === undefined ? Math.log10(a!) : Math.log(b) / Math.log(a!)) },
  sin: { n: [1], f: Math.sin },
  cos: { n: [1], f: Math.cos },
  tg: { n: [1], f: Math.tan },
  tan: { n: [1], f: Math.tan },
  ctg: { n: [1], f: (x) => 1 / Math.tan(x!) },
  cot: { n: [1], f: (x) => 1 / Math.tan(x!) },
  arcsin: { n: [1], f: Math.asin },
  arccos: { n: [1], f: Math.acos },
  arctg: { n: [1], f: Math.atan },
  atan: { n: [1], f: Math.atan },
  exp: { n: [1], f: Math.exp },
  sign: { n: [1], f: Math.sign },
};
const CONSTS: Record<string, number> = { pi: Math.PI, π: Math.PI, e: Math.E };

type Tok =
  | { t: 'num'; v: number; p: number }
  | { t: 'id'; v: string; p: number }
  | { t: 'op'; v: string; p: number };

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const s = src.replace(/[−–]/g, '-').replace(/[·×]/g, '*').replace(/÷/g, '/');
  while (i < s.length) {
    const c = s[i]!;
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(c) || (c === ',' && /[0-9]/.test(s[i + 1] ?? '') && /[0-9]/.test(s[i - 1] ?? ''))) {
      let j = i;
      let seenDot = false;
      while (j < s.length) {
        const d = s[j]!;
        if (/[0-9]/.test(d)) j++;
        else if ((d === '.' || (d === ',' && /[0-9]/.test(s[j + 1] ?? ''))) && !seenDot) {
          seenDot = true;
          j++;
        } else break;
      }
      const text = s.slice(i, j).replace(',', '.');
      const v = Number(text);
      if (!Number.isFinite(v)) throw new ExprError(`Непонятное число «${text}»`, i);
      out.push({ t: 'num', v, p: i });
      i = j;
      continue;
    }
    if (/[a-zA-Zπ]/.test(c)) {
      let j = i;
      while (j < s.length && /[a-zA-Zπ]/.test(s[j]!)) j++;
      const word = s.slice(i, j).toLowerCase();
      // Известное слово целиком — функция или константа; иначе — произведение букв.
      if (Object.hasOwn(FUNCS, word) || Object.hasOwn(CONSTS, word)) out.push({ t: 'id', v: word, p: i });
      else splitWord(word, i, out);
      i = j;
      continue;
    }
    if ('+-*/^(),;'.includes(c)) {
      out.push({ t: 'op', v: c === ';' ? ',' : c, p: i });
      i++;
      continue;
    }
    if (/[а-яё]/i.test(c)) throw new ExprError(`Русская буква «${c}» — переменные пишите латиницей`, i);
    throw new ExprError(`Непонятный символ «${c}»`, i);
  }
  return out;
}

/** «sinx» → sin, x; «ax» → a, x; «2pix» → pi, x. */
function splitWord(word: string, p: number, out: Tok[]) {
  let i = 0;
  while (i < word.length) {
    let found = '';
    for (const name of [...Object.keys(FUNCS), ...Object.keys(CONSTS)]) {
      if (word.startsWith(name, i) && name.length > found.length) found = name;
    }
    if (found) {
      out.push({ t: 'id', v: found, p: p + i });
      i += found.length;
    } else {
      out.push({ t: 'id', v: word[i]!, p: p + i });
      i++;
    }
  }
}

export function parse(src: string): Node {
  if (!src.trim()) throw new ExprError('Пустое выражение', 0);
  const toks = tokenize(src);
  let i = 0;
  const peek = () => toks[i];
  const isOp = (v: string) => {
    const t = toks[i];
    return t !== undefined && t.t === 'op' && t.v === v;
  };
  const expect = (v: string) => {
    if (!isOp(v)) {
      const t = toks[i];
      throw new ExprError(
        v === ')' ? 'Не хватает закрывающей скобки' : `Ожидалось «${v}»`,
        t ? t.p : src.length,
      );
    }
    i++;
  };

  function expr(): Node {
    let a = term();
    while (isOp('+') || isOp('-')) {
      const op = (toks[i++] as { v: '+' | '-' }).v;
      a = { k: 'bin', op, a, b: term() };
    }
    return a;
  }
  function startsFactor(): boolean {
    const t = peek();
    if (!t) return false;
    if (t.t === 'num' || t.t === 'id') return true;
    return t.t === 'op' && t.v === '(';
  }
  function term(): Node {
    let a = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = (toks[i++] as { v: '*' | '/' }).v;
        a = { k: 'bin', op, a, b: unary() };
      } else if (startsFactor()) {
        a = { k: 'bin', op: '*', a, b: power() };
      } else break;
    }
    return a;
  }
  function unary(): Node {
    if (isOp('-')) {
      i++;
      return { k: 'neg', a: unary() };
    }
    if (isOp('+')) {
      i++;
      return unary();
    }
    return power();
  }
  function power(): Node {
    const base = atom();
    if (isOp('^')) {
      i++;
      return { k: 'bin', op: '^', a: base, b: unary() };
    }
    return base;
  }
  function atom(): Node {
    const t = peek();
    if (!t) throw new ExprError('Выражение оборвалось', src.length);
    if (t.t === 'num') {
      i++;
      return { k: 'num', v: t.v };
    }
    if (t.t === 'id') {
      i++;
      if (Object.hasOwn(CONSTS, t.v)) return { k: 'num', v: CONSTS[t.v]! };
      if (Object.hasOwn(FUNCS, t.v)) {
        const def = FUNCS[t.v]!;
        const args: Node[] = [];
        if (isOp('(')) {
          i++;
          args.push(expr());
          while (isOp(',')) {
            i++;
            args.push(expr());
          }
          expect(')');
        } else {
          // sin x, sqrt 2 — аргумент без скобок: один множитель
          args.push(power());
        }
        if (!def.n.includes(args.length)) {
          throw new ExprError(`У функции ${t.v} неверное число аргументов`, t.p);
        }
        return { k: 'call', f: t.v, args };
      }
      return { k: 'var', name: t.v };
    }
    if (t.v === '(') {
      i++;
      const e = expr();
      expect(')');
      return e;
    }
    if (t.v === ')') throw new ExprError('Лишняя закрывающая скобка', t.p);
    throw new ExprError(`Здесь не хватает числа перед «${t.v}»`, t.p);
  }

  const node = expr();
  const rest = toks[i];
  if (rest) {
    throw new ExprError(
      rest.t === 'op' && rest.v === ')' ? 'Лишняя закрывающая скобка' : `Непонятно, что делать с «${rest.v}»`,
      rest.p,
    );
  }
  return node;
}

export function variables(n: Node, out = new Set<string>()): Set<string> {
  switch (n.k) {
    case 'var':
      out.add(n.name);
      break;
    case 'neg':
      variables(n.a, out);
      break;
    case 'bin':
      variables(n.a, out);
      variables(n.b, out);
      break;
    case 'call':
      n.args.forEach((a) => variables(a, out));
      break;
  }
  return out;
}

export type Env = Record<string, number>;
export type Fn = (env: Env) => number;

export function compileNode(n: Node): Fn {
  switch (n.k) {
    case 'num': {
      const v = n.v;
      return () => v;
    }
    case 'var': {
      const name = n.name;
      return (env) => (Object.hasOwn(env, name) ? env[name]! : NaN);
    }
    case 'neg': {
      const a = compileNode(n.a);
      return (env) => -a(env);
    }
    case 'bin': {
      const a = compileNode(n.a);
      const b = compileNode(n.b);
      switch (n.op) {
        case '+':
          return (e) => a(e) + b(e);
        case '-':
          return (e) => a(e) - b(e);
        case '*':
          return (e) => a(e) * b(e);
        case '/':
          return (e) => a(e) / b(e);
        case '^':
          return (e) => powReal(a(e), b(e));
      }
      break;
    }
    case 'call': {
      const f = FUNCS[n.f]!.f;
      const args = n.args.map(compileNode);
      if (args.length === 1) {
        const a0 = args[0]!;
        return (e) => f(a0(e));
      }
      return (e) => f(...args.map((a) => a(e)));
    }
  }
  return () => NaN;
}

/** Степень с отрицательным основанием и дробным показателем вида 1/3 — как в школе. */
function powReal(a: number, b: number): number {
  if (a >= 0 || Number.isInteger(b)) return Math.pow(a, b);
  for (const q of [3, 5, 7]) {
    const p = Math.round(b * q);
    if (Math.abs(p / q - b) < 1e-12 && p % 2 !== 0) {
      return -Math.pow(-a, b);
    }
    if (Math.abs(p / q - b) < 1e-12) return Math.pow(-a, b);
  }
  return NaN;
}

export interface Compiled {
  ok: true;
  fn: Fn;
  vars: string[];
  node: Node;
}
export interface Failed {
  ok: false;
  error: string;
  pos: number;
}

export function compile(src: string): Compiled | Failed {
  try {
    const node = parse(src);
    return { ok: true, node, fn: compileNode(node), vars: [...variables(node)].sort() };
  } catch (e) {
    if (e instanceof ExprError) return { ok: false, error: e.message, pos: e.pos };
    return { ok: false, error: 'Не получилось разобрать выражение', pos: 0 };
  }
}

/** Параметры — все буквы, кроме аргумента x (и y для неявных). */
export function parameters(vars: string[], arg = 'x'): string[] {
  return vars.filter((v) => v !== arg && v !== 'y');
}

/** Численная производная (центральная разность). */
export function derivative(f: (x: number) => number, x: number, h = 1e-5): number {
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** Корни f на [a, b]: смена знака + бисекция, плюс касания (минимум |f| ≈ 0). */
export function findRoots(f: (x: number) => number, a: number, b: number, n = 2000): number[] {
  const roots: number[] = [];
  const h = (b - a) / n;
  let x0 = a;
  let y0 = f(x0);
  const push = (r: number) => {
    if (!roots.some((q) => Math.abs(q - r) < h)) roots.push(r);
  };
  for (let k = 1; k <= n; k++) {
    const x1 = a + k * h;
    const y1 = f(x1);
    if (Number.isFinite(y0) && Number.isFinite(y1)) {
      if (y0 === 0) push(x0);
      else if (y0 * y1 < 0) {
        let lo = x0;
        let hi = x1;
        let flo = y0;
        for (let it = 0; it < 60; it++) {
          const m = (lo + hi) / 2;
          const fm = f(m);
          if (flo * fm <= 0) hi = m;
          else {
            lo = m;
            flo = fm;
          }
        }
        const r = (lo + hi) / 2;
        // Отсекаем разрывы (1/x): у корня значение мало.
        if (Math.abs(f(r)) < 1e-6 * Math.max(1, Math.abs(y0), Math.abs(y1)) || Math.abs(f(r)) < 1e-4) push(r);
      }
    }
    x0 = x1;
    y0 = y1;
  }
  if (Number.isFinite(y0) && y0 === 0) push(x0);
  // Касание оси: локальный минимум |f| около нуля
  for (const e of findExtrema(f, a, b, n)) {
    if (Math.abs(e.y) < 1e-7) push(e.x);
  }
  return roots.map(clean).sort((p, q) => p - q);
}

export interface Extremum {
  x: number;
  y: number;
  kind: 'max' | 'min';
}

/** Экстремумы: смена знака численной производной. */
export function findExtrema(f: (x: number) => number, a: number, b: number, n = 2000): Extremum[] {
  const out: Extremum[] = [];
  const h = (b - a) / n;
  const d = (x: number) => derivative(f, x, h / 10);
  let x0 = a + h;
  let d0 = d(x0);
  for (let k = 2; k < n; k++) {
    const x1 = a + k * h;
    const d1 = d(x1);
    if (Number.isFinite(d0) && Number.isFinite(d1) && d0 * d1 < 0 && Number.isFinite(f(x1))) {
      let lo = x0;
      let hi = x1;
      for (let it = 0; it < 50; it++) {
        const m = (lo + hi) / 2;
        if (d(lo) * d(m) <= 0) hi = m;
        else lo = m;
      }
      const x = clean((lo + hi) / 2);
      const y = f(x);
      if (Number.isFinite(y)) out.push({ x, y, kind: d0 > 0 ? 'max' : 'min' });
    }
    x0 = x1;
    d0 = d1;
  }
  return out;
}

/** Точки пересечения графиков f и g. */
export function intersections(
  f: (x: number) => number,
  g: (x: number) => number,
  a: number,
  b: number,
): { x: number; y: number }[] {
  return findRoots((x) => f(x) - g(x), a, b).map((x) => ({ x, y: f(x) }));
}

/** 1.9999999 → 2: убираем численный шум у «красивых» значений. */
export function clean(x: number): number {
  const r = Math.round(x * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
}
