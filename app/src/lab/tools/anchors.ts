import { getTool } from '../core/registry';
import { localToWorld } from '../core/transform';
import type { Item, ToolApi } from '../core/types';
import type { P2 } from '../math/vec';

/** Ключевые точки всех объектов (концы отрезков, вершины фигур) в мировых координатах. */
export function worldAnchors(items: readonly Item[], except?: string): P2[] {
  const out: P2[] = [];
  for (const it of items) {
    if (it.id === except) continue;
    const t = getTool(it.type);
    if (t?.anchors) for (const a of t.anchors(it.props)) out.push(localToWorld(it, a));
  }
  return out;
}

/** Притянуть точку к ближайшей ключевой (в пределах tol), иначе — к сетке. */
export function snapToAnchors(api: ToolApi, p: P2, tol: number, except?: string): P2 {
  let best: P2 | null = null;
  let bd = tol;
  for (const a of worldAnchors(api.getItems(), except)) {
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  return best ?? api.snap(p);
}
