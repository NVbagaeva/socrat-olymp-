import { compile, parameters, type Env, type Fn } from './expr.ts';

/** Строка графика: «y = …», «f(x) = …», просто «…», или неравенство «y > …», «x ≤ 2». */
export type Row =
  | { ok: true; kind: 'fn'; fn: Fn; params: string[] }
  | { ok: true; kind: 'ineq'; axis: 'y' | 'x'; op: '>' | '>=' | '<' | '<='; fn: Fn; params: string[] }
  | { ok: false; error: string };

const OPS: Record<string, '>' | '>=' | '<' | '<='> = { '>=': '>=', '≥': '>=', '<=': '<=', '≤': '<=', '>': '>', '<': '<' };

export function parseRow(src: string): Row {
  const s = src.trim();
  if (!s) return { ok: false, error: '' };
  const m = /^\s*([yx])\s*(>=|<=|≥|≤|>|<)\s*(.+)$/.exec(s);
  if (m) {
    const c = compile(m[3]!);
    if (!c.ok) return { ok: false, error: c.error };
    const axis = m[1] as 'y' | 'x';
    if (axis === 'x' && c.vars.includes('x')) return { ok: false, error: 'Справа от «x >» не должно быть x' };
    return { ok: true, kind: 'ineq', axis, op: OPS[m[2]!]!, fn: c.fn, params: parameters(c.vars) };
  }
  const body = s.replace(/^\s*(y|f\s*\(\s*x\s*\))\s*=\s*/, '');
  if (/[<>≤≥=]/.test(body)) return { ok: false, error: 'Пишите «y = …» или неравенство «y > …»' };
  const c = compile(body);
  if (!c.ok) return { ok: false, error: c.error };
  return { ok: true, kind: 'fn', fn: c.fn, params: parameters(c.vars) };
}

export const evalAt = (fn: Fn, x: number, params: Env): number => fn({ ...params, x });
