import { sortByZ } from '../core/board';
import type { LabStore } from '../core/store';
import { itemBounds, rectsIntersect, worldToLocal, type Rect } from '../core/transform';
import type { Item } from '../core/types';
import { distToSegment, pointInPolygon } from '../math/geometry2d';
import type { P2 } from '../math/vec';
import { ballpointOutline, calligraphyOutline, GRAIN_PASTEL, GRAIN_PENCIL, pressureOutline, smoothPath, type Brush, type SP } from './strokes';

/**
 * Растровый кэш линий. Готовые штрихи пера не лежат в SVG тысячами
 * отдельных элементов, а нарисованы на одном <canvas> поверх холста.
 * Браузеру больше не нужно перестраивать и перекрашивать дерево из
 * тысяч узлов при каждом изменении: стёрли кусок линии — перерисовался
 * только прямоугольник вокруг него, провели новую — она дорисована
 * сверху.
 *
 * В SVG остаются: всё, что не штрих; выделенные штрихи (их двигают,
 * у них рамка); текстовыделитель (ему нужно наложение на то, что под
 * ним); штрихи, поверх которых лежит фигура, картинка или другой
 * «плотный» объект — canvas целиком над SVG, и такой штрих иначе вылез
 * бы поверх. При экспорте в картинку (renderAll) кэш выключен.
 *
 * Вид кистей повторяет StrokeArt.tsx — менять их нужно в обоих местах.
 */

interface StrokeProps {
  points: SP[];
  color: string;
  width: number;
  marker?: boolean;
  brush?: Brush;
  fill?: string | null;
  opacity?: number;
}

/** Тонкие объекты: лежит линия над ними или под ними — на глаз не различить, порядок с ними не соблюдаем. */
const THIN = new Set(['stroke', 'line', 'arc', 'gpoint', 'gline', 'gcircle', 'gangle']);

/** «Плотные» объекты доски (фигуры, картинки, окна): штрих под таким объектом в кэш не идёт. */
export interface Covers {
  list: Item[];
}
let lastCovers: Covers = { list: [] };
const coversOf = new WeakMap<readonly Item[], Covers>();
export function coversIndex(items: readonly Item[]): Covers {
  let c = coversOf.get(items);
  if (c) return c;
  const list = items.filter((i) => !THIN.has(i.type));
  // Тот же набор, что в прошлый раз (менялись только штрихи) — тот же объект: вердикты по штрихам остаются в силе
  c = list.length === lastCovers.list.length && list.every((i, k) => i === lastCovers.list[k]) ? lastCovers : { list };
  lastCovers = c;
  coversOf.set(items, c);
  return c;
}

const brushOf = (p: StrokeProps): Brush => p.brush ?? (p.marker ? 'highlighter' : 'gel');

const verdicts = new WeakMap<Item, { covers: Covers; ok: boolean }>();
/** Можно ли рисовать штрих в кэше (без учёта выделения). */
export function cacheable(it: Item, covers: Covers): boolean {
  if (it.type !== 'stroke') return false;
  const v = verdicts.get(it);
  if (v && v.covers === covers) return v.ok;
  const p = it.props as unknown as StrokeProps;
  const brush = brushOf(p);
  let ok = brush !== 'highlighter' && !((p.opacity ?? 1) < 1 && (brush === 'pencil' || brush === 'pastel'));
  if (ok && covers.list.length) {
    const b = itemBounds(it);
    ok = !covers.list.some((c) => c.z > it.z && rectsIntersect(itemBounds(c), b));
  }
  verdicts.set(it, { covers, ok });
  return ok;
}

/* ── Рисование штриха (локальные координаты объекта) ── */
const paths = new WeakMap<readonly SP[], Map<string, Path2D>>();
function path(pts: readonly SP[], key: string, make: () => string): Path2D {
  let m = paths.get(pts);
  if (!m) paths.set(pts, (m = new Map()));
  let p = m.get(key);
  if (!p) m.set(key, (p = new Path2D(make())));
  return p;
}

function drawStroke(ctx: CanvasRenderingContext2D, it: Item) {
  const p = it.props as unknown as StrokeProps;
  const pts = p.points;
  if (!pts.length) return;
  const brush = brushOf(p);
  const alpha = p.opacity ?? 1;
  ctx.save();
  ctx.translate(it.x, it.y);
  ctx.rotate((it.rotation * Math.PI) / 180);
  ctx.scale(it.flip ? -it.scale : it.scale, it.scale);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = p.color;
  ctx.fillStyle = p.color;
  ctx.setLineDash([]);
  if (pts.length === 2) {
    // Прямая (по линейке или распознанная): обычная линия
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineWidth = p.width;
    ctx.beginPath();
    ctx.moveTo(pts[0]![0], pts[0]![1]);
    ctx.lineTo(pts[1]![0], pts[1]![1]);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const line = () => path(pts, 'line', () => smoothPath(pts));
  if (p.fill) {
    ctx.globalAlpha = 0.35 * alpha;
    ctx.fillStyle = p.fill;
    ctx.fill(path(pts, 'area', () => smoothPath(pts) + 'Z'));
    ctx.fillStyle = p.color;
  }
  const w = p.width;
  switch (brush) {
    case 'pencil': {
      const lw = Math.max(1, w * 0.8);
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.62;
      ctx.lineWidth = lw;
      ctx.stroke(line());
      ctx.lineCap = 'butt';
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = lw * 0.6;
      ctx.setLineDash(GRAIN_PENCIL);
      ctx.stroke(line());
      break;
    }
    case 'pastel': {
      const lw = w * 3;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = lw;
      ctx.stroke(line());
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = lw * 0.55;
      ctx.setLineDash(GRAIN_PASTEL);
      ctx.stroke(line());
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = lw * 0.22;
      ctx.stroke(line());
      break;
    }
    case 'fountain':
      ctx.globalAlpha = alpha;
      ctx.fill(path(pts, `f${w}`, () => calligraphyOutline(pts, w * 1.4)));
      break;
    case 'ballpoint':
      ctx.globalAlpha = alpha;
      ctx.fill(path(pts, `b${w}`, () => ballpointOutline(pts, w)));
      break;
    default:
      ctx.globalAlpha = alpha;
      ctx.fill(path(pts, `g${w}`, () => pressureOutline(pts, w)));
  }
  ctx.restore();
}

/** Габариты штриха с запасом на толщину кисти (пастель втрое шире линии). */
function reach(it: Item, zoom: number): Rect {
  const b = itemBounds(it);
  const pad = (it.props as unknown as StrokeProps).width * 1.6 * it.scale + 2 / zoom;
  return { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
}

/** Самый верхний штрих под точкой (мировые координаты), tol — допуск в мировых единицах. */
export function strokeAt(items: readonly Item[], at: P2, tol: number, accept: (it: Item) => boolean): Item | null {
  let best: Item | null = null;
  for (const it of items) {
    if (it.type !== 'stroke' || (best && it.z < best.z)) continue;
    const b = itemBounds(it);
    if (at.x < b.x - tol || at.y < b.y - tol || at.x > b.x + b.w + tol || at.y > b.y + b.h + tol || !accept(it)) continue;
    const p = it.props as unknown as StrokeProps;
    const l = worldToLocal(it, at);
    const r = tol / it.scale + p.width * (brushOf(p) === 'pastel' ? 1.5 : 0.6);
    const pts = p.points;
    let hit = pts.length === 1 && Math.hypot(pts[0]![0] - l.x, pts[0]![1] - l.y) <= r;
    for (let k = 0; !hit && k + 1 < pts.length; k++) hit = distToSegment(l, { x: pts[k]![0], y: pts[k]![1] }, { x: pts[k + 1]![0], y: pts[k + 1]![1] }) <= r;
    if (!hit && p.fill && pts.length > 2) hit = pointInPolygon(l, pts.map(([x, y]) => ({ x, y }))) !== 'outside';
    if (hit) best = it;
  }
  return best;
}

interface Seen {
  items: readonly Item[];
  selection: readonly string[];
  vx: number;
  vy: number;
  zoom: number;
  w: number;
  h: number;
  all: boolean;
  dpr: number;
}

export class StrokeCache {
  private ctx: CanvasRenderingContext2D | null;
  /** Что сейчас нарисовано: id → объект. */
  private shown = new Map<string, Item>();
  private topZ = -Infinity;
  private seen: Seen | null = null;
  private sorted: { of: readonly Item[]; list: Item[] } | null = null;
  private sel: { of: readonly string[]; set: Set<string> } | null = null;

  constructor(
    private el: HTMLCanvasElement,
    private store: LabStore,
    private margin: (screen: { w: number; h: number }) => number,
  ) {
    this.ctx = el.getContext('2d');
  }

  /** Привести картинку в соответствие с доской. Вызывается на каждое изменение стора; если менять нечего — выходит сразу. */
  sync() {
    const { ctx, el } = this;
    if (!ctx) return;
    const s = this.store.getState();
    const items = s.board.items;
    const vp = s.board.viewport;
    const M = this.margin(s.screen);
    const cw = s.screen.w + 2 * M;
    const ch = s.screen.h + 2 * M;
    // Не больше ~16 Мп: на телефоне с плотностью 3 и большим запасом холст иначе съел бы память
    const dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(16e6 / Math.max(1, cw * ch)));
    const now: Seen = { items, selection: s.selection, vx: vp.x, vy: vp.y, zoom: vp.zoom, w: s.screen.w, h: s.screen.h, all: s.renderAll, dpr };
    const was = this.seen;
    if (was && was.items === items && was.selection === now.selection && was.vx === now.vx && was.vy === now.vy && was.zoom === now.zoom && was.w === now.w && was.h === now.h && was.all === now.all && was.dpr === dpr) return;
    const viewChanged = !was || was.vx !== now.vx || was.vy !== now.vy || was.zoom !== now.zoom || was.w !== now.w || was.h !== now.h || was.dpr !== dpr;
    this.seen = now;

    if (this.sorted?.of !== items) this.sorted = { of: items, list: sortByZ(items) };
    if (this.sel?.of !== s.selection) this.sel = { of: s.selection, set: new Set(s.selection) };
    const sel = this.sel.set;
    const covers = coversIndex(items);
    const view: Rect = { x: (-vp.x - M) / vp.zoom, y: (-vp.y - M) / vp.zoom, w: cw / vp.zoom, h: ch / vp.zoom };
    const next = new Map<string, Item>();
    if (!s.renderAll) for (const it of this.sorted.list) if (it.type === 'stroke' && !sel.has(it.id) && cacheable(it, covers) && rectsIntersect(view, reach(it, vp.zoom))) next.set(it.id, it);

    const pw = Math.round(cw * dpr);
    const ph = Math.round(ch * dpr);
    const k = dpr * vp.zoom;
    const ox = dpr * (vp.x + M);
    const oy = dpr * (vp.y + M);
    const world = () => ctx.setTransform(k, 0, 0, k, ox, oy);
    const all = () => {
      if (el.width !== pw || el.height !== ph) {
        el.width = pw;
        el.height = ph;
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, pw, ph);
      }
      world();
      for (const it of next.values()) drawStroke(ctx, it);
    };

    if (viewChanged) all();
    else {
      const dirty: Rect[] = [];
      const added: Item[] = [];
      let onlyAdded = true;
      for (const [id, it] of next) {
        const old = this.shown.get(id);
        if (old === it) continue;
        dirty.push(reach(it, vp.zoom));
        if (old) {
          dirty.push(reach(old, vp.zoom));
          onlyAdded = false;
        } else added.push(it);
      }
      for (const [id, old] of this.shown)
        if (!next.has(id)) {
          dirty.push(reach(old, vp.zoom));
          onlyAdded = false;
        }
      if (dirty.length) {
        if (onlyAdded && added.every((it) => it.z >= this.topZ)) {
          // Новые линии поверх всех прежних — просто дорисовать
          world();
          for (const it of added) drawStroke(ctx, it);
        } else if (dirty.length > 24) all();
        else {
          const list = [...next.values()];
          for (const r of dirty) {
            // Прямоугольник — по целым пикселям устройства, иначе на его границе остаётся шов
            const x0 = Math.max(0, Math.floor(r.x * k + ox) - 1);
            const y0 = Math.max(0, Math.floor(r.y * k + oy) - 1);
            const x1 = Math.min(pw, Math.ceil((r.x + r.w) * k + ox) + 1);
            const y1 = Math.min(ph, Math.ceil((r.y + r.h) * k + oy) + 1);
            if (x1 <= x0 || y1 <= y0) continue;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.beginPath();
            ctx.rect(x0, y0, x1 - x0, y1 - y0);
            ctx.clip();
            ctx.clearRect(x0, y0, x1 - x0, y1 - y0);
            world();
            const area: Rect = { x: (x0 - ox) / k, y: (y0 - oy) / k, w: (x1 - x0) / k, h: (y1 - y0) / k };
            for (const it of list) if (rectsIntersect(area, reach(it, vp.zoom))) drawStroke(ctx, it);
            ctx.restore();
          }
        }
      }
    }
    this.shown = next;
    let top = -Infinity;
    for (const it of next.values()) if (it.z > top) top = it.z;
    this.topZ = top;
  }
}
