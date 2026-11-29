import type { Board, Item } from '../core/types';
import { localToWorld } from '../core/transform';
import { parseIntervals, sameSet } from '../math/intervals';
import { answerFromMarks } from '../math/intervals';
import { sectionThrough } from '../math/section';
import { polyOf, type SolidProps } from '../tools/solid/solid';
import { solvedValue, type BalanceProps } from '../tools/algebra/balance';
import type { Check, CheckResult } from './types';

const ok = (message = 'Верно!'): CheckResult => ({ ok: true, message });
const no = (message: string): CheckResult => ({ ok: false, message });

function parseNumber(s: string): number {
  const t = s.trim().replace(',', '.').replace('−', '-');
  const m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) return Number(m[1]) / Number(m[2]);
  return t === '' ? NaN : Number(t);
}

export function runCheck(check: Check, board: Board, answer: string): CheckResult {
  const items = board.items;
  const of = (type: string) => items.filter((i) => i.type === type);
  switch (check.kind) {
    case 'all': {
      for (const c of check.of) {
        const r = runCheck(c, board, answer);
        if (!r.ok) return r;
      }
      return ok();
    }
    case 'any': {
      const rs = check.of.map((c) => runCheck(c, board, answer));
      return rs.find((r) => r.ok) ?? rs[0] ?? no('Нет условий проверки');
    }
    case 'answer': {
      if (!answer.trim()) return no('Введите ответ');
      if (check.number !== undefined) {
        const v = parseNumber(answer);
        if (!Number.isFinite(v)) return no('Ответ должен быть числом, например 12 или 0,5');
        return Math.abs(v - check.number) <= (check.tolerance ?? 1e-6) ? ok() : no('Ответ неверный — попробуйте ещё раз или откройте подсказку');
      }
      if (check.intervals !== undefined) {
        try {
          return sameSet(parseIntervals(answer.replace(/[uU]/g, '∪').replace(/inf/gi, '∞')), parseIntervals(check.intervals))
            ? ok()
            : no('Множество не совпадает с ответом. Проверьте концы промежутков и скобки');
        } catch (e) {
          return no(e instanceof Error ? e.message : 'Не понял запись промежутков');
        }
      }
      if (check.text) return check.text.some((t) => t.toLowerCase() === answer.trim().toLowerCase()) ? ok() : no('Ответ неверный');
      return no('В задании не задан ответ');
    }
    case 'section': {
      const solids = of('solid') as unknown as Item<SolidProps>[];
      for (const s of solids) {
        const poly = polyOf(s.props);
        if (!poly || !s.props.section) continue;
        const [a, b, c] = s.props.section as [never, never, never];
        const sec = sectionThrough(poly, a, b, c);
        if (!sec) continue;
        if ((check.sides === undefined || sec.sides === check.sides) && (check.type === undefined || sec.type === check.type)) return ok();
        return no(`Сейчас сечение — ${sec.type}. Двигайте точки K, L, M по рёбрам`);
      }
      return no('Включите сечение у тела (кнопка «Сечение» на панели над ним)');
    }
    case 'balance': {
      const bs = of('balance') as unknown as Item<BalanceProps>[];
      for (const b of bs) {
        const v = solvedValue(b.props);
        if (v === check.x) return ok(`Верно: x = ${v}`);
      }
      return no('Пока не решено: на одной чаше должен остаться один x, на другой — только единицы, и весы в равновесии');
    }
    case 'numberLine': {
      const ls = of('numberLine');
      const want = parseIntervals(check.answer);
      for (const l of ls) {
        const p = l.props as { points: { x: number; open: boolean }[]; shaded: boolean[] };
        if (sameSet(answerFromMarks(p.points, p.shaded), want)) return ok();
      }
      return no('Ответ на прямой не совпадает: проверьте корни, закрашенные/выколотые точки и выделенные промежутки');
    }
    case 'perpBisector': {
      const seg = items.find((i) => i.id === check.segment);
      if (!seg) return no('Нет исходного отрезка');
      const sp = seg.props as { x1: number; y1: number; x2: number; y2: number };
      const A = localToWorld(seg, { x: sp.x1, y: sp.y1 });
      const B = localToWorld(seg, { x: sp.x2, y: sp.y2 });
      const M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      const ux = B.x - A.x;
      const uy = B.y - A.y;
      const L = Math.hypot(ux, uy);
      const lines = items.flatMap((i) => {
        if (i.id === seg.id) return [];
        if (i.type === 'line') {
          const p = i.props as { x1: number; y1: number; x2: number; y2: number };
          return [[localToWorld(i, { x: p.x1, y: p.y1 }), localToWorld(i, { x: p.x2, y: p.y2 })]];
        }
        if (i.type === 'stroke') {
          const pts = (i.props as { points: [number, number][] }).points;
          if (pts.length < 2) return [];
          const a = pts[0]!;
          const b = pts[pts.length - 1]!;
          return [[localToWorld(i, { x: a[0], y: a[1] }), localToWorld(i, { x: b[0], y: b[1] })]];
        }
        return [];
      });
      for (const [P, Q] of lines) {
        const vx = Q!.x - P!.x;
        const vy = Q!.y - P!.y;
        const vl = Math.hypot(vx, vy);
        if (vl < L * 0.3) continue;
        const cos = Math.abs(ux * vx + uy * vy) / (L * vl);
        // Расстояние от середины AB до прямой PQ
        const d = Math.abs(vx * (M.y - P!.y) - vy * (M.x - P!.x)) / vl;
        if (cos < Math.sin((3 * Math.PI) / 180) && d < Math.max(5, L * 0.025)) return ok('Верно: прямая проходит через середину AB перпендикулярно ему');
      }
      return no('Не вижу прямой, которая проходит через середину AB перпендикулярно ему. Проведите её по линейке через точки пересечения дуг');
    }
    case 'count':
      return of(check.type).length >= check.min ? ok() : no(check.message ?? `Нужно не меньше ${check.min}`);
    case 'prop': {
      const hit = of(check.type).some((i) => {
        const v = i.props[check.key];
        if (check.min !== undefined) return typeof v === 'number' && v >= check.min;
        return JSON.stringify(v) === JSON.stringify(check.equals);
      });
      return hit ? ok() : no(check.message ?? 'Условие ещё не выполнено');
    }
  }
}
