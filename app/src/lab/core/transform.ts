import type { P2 } from '../math/vec';
import { getTool } from './registry';
import type { Item, Viewport } from './types';

export const screenToWorld = (v: Viewport, p: P2): P2 => ({ x: (p.x - v.x) / v.zoom, y: (p.y - v.y) / v.zoom });
export const worldToScreen = (v: Viewport, p: P2): P2 => ({ x: p.x * v.zoom + v.x, y: p.y * v.zoom + v.y });

/** То, что нужно для перевода координат: положение объекта. */
export type Placed = Pick<Item<unknown>, 'x' | 'y' | 'rotation' | 'scale' | 'flip'>;

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 8;

export function zoomAt(v: Viewport, screen: P2, factor: number): Viewport {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor));
  const k = zoom / v.zoom;
  return { zoom, x: screen.x - (screen.x - v.x) * k, y: screen.y - (screen.y - v.y) * k };
}

/** Мировая точка → локальная система объекта (центр, поворот, масштаб, отражение). */
export function worldToLocal(item: Placed, p: P2): P2 {
  const dx = p.x - item.x;
  const dy = p.y - item.y;
  const a = (-item.rotation * Math.PI) / 180;
  const x = (dx * Math.cos(a) - dy * Math.sin(a)) / item.scale;
  const y = (dx * Math.sin(a) + dy * Math.cos(a)) / item.scale;
  return { x: item.flip ? -x : x, y };
}

export function localToWorld(item: Placed, p: P2): P2 {
  const x0 = (item.flip ? -p.x : p.x) * item.scale;
  const y0 = p.y * item.scale;
  const a = (item.rotation * Math.PI) / 180;
  return { x: item.x + x0 * Math.cos(a) - y0 * Math.sin(a), y: item.y + x0 * Math.sin(a) + y0 * Math.cos(a) };
}

export function itemTransform(item: Placed): string {
  return `translate(${item.x} ${item.y}) rotate(${item.rotation}) scale(${item.flip ? -item.scale : item.scale} ${item.scale})`;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const boundsCache = new WeakMap<Item, Rect>();

/** Мировые габариты объекта (с учётом поворота). Объекты неизменяемы — считаем один раз на версию. */
export function itemBounds(item: Item): Rect {
  const hit = boundsCache.get(item);
  if (hit) return hit;
  const tool = getTool(item.type);
  const b = tool ? tool.bounds(item.props) : { x: -20, y: -20, w: 40, h: 40 };
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const c of [
    { x: b.x, y: b.y },
    { x: b.x + b.w, y: b.y },
    { x: b.x + b.w, y: b.y + b.h },
    { x: b.x, y: b.y + b.h },
  ]) {
    const w = localToWorld(item, c);
    x1 = Math.min(x1, w.x);
    y1 = Math.min(y1, w.y);
    x2 = Math.max(x2, w.x);
    y2 = Math.max(y2, w.y);
  }
  const r = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  boundsCache.set(item, r);
  return r;
}

export function unionRect(rs: Rect[]): Rect | null {
  if (!rs.length) return null;
  let x = Infinity;
  let y = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const r of rs) {
    x = Math.min(x, r.x);
    y = Math.min(y, r.y);
    x2 = Math.max(x2, r.x + r.w);
    y2 = Math.max(y2, r.y + r.h);
  }
  return { x, y, w: x2 - x, h: y2 - y };
}

export const rectsIntersect = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function fitViewport(r: Rect, screenW: number, screenH: number, pad = 60): Viewport {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.min((screenW - 2 * pad) / r.w, (screenH - 2 * pad) / r.h, 2)));
  return { zoom, x: screenW / 2 - (r.x + r.w / 2) * zoom, y: screenH / 2 - (r.y + r.h / 2) * zoom };
}
