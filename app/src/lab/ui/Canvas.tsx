'use client';

import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { P2 } from '../math/vec';
import { distToSegment, projectOnLine } from '../math/geometry2d';
import { getTool } from '../core/registry';
import { sortByZ } from '../core/board';
import {
  itemBounds,
  itemTransform,
  localToWorld,
  rectsIntersect,
  screenToWorld,
  worldToLocal,
  zoomAt,
  type Rect,
} from '../core/transform';
import type { BoardSettings, Item, Viewport } from '../core/types';
import { useLab, useStore } from '../core/useLab';
import type { LabStore } from '../core/store';
import { pressureOutline, smooth, smoothPath, thin, type SP } from './strokes';

/** Ступень масштаба: объекты перерисовываются на смене ступени, а не на каждом кадре зума. */
const zoomStep = (z: number) => 2 ** (Math.round(Math.log2(z) * 4) / 4);

type Gesture =
  | { kind: 'pan'; vp: Viewport; start: P2 }
  | { kind: 'pinch'; vp: Viewport; dist: number; mid: P2 }
  | { kind: 'move'; start: P2; starts: Map<string, P2>; moved: boolean }
  | { kind: 'marquee'; start: P2; cur: P2 }
  | { kind: 'handle'; id: string; handle: string; startItem: Item; startLocal: P2; moved: boolean }
  | { kind: 'rotate'; id: string; center: P2; a0: number; r0: number }
  | { kind: 'scale'; id: string; center: P2; d0: number; s0: number }
  | { kind: 'draw'; pts: SP[]; edge: [P2, P2] | null; marker: boolean }
  | { kind: 'line'; a: P2; b: P2; arrow: boolean }
  | { kind: 'erase' };

export function Canvas({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const store = useStore();
  const vp = useLab((s) => s.board.viewport);
  const settings = useLab((s) => s.board.settings);
  const mode = useLab((s) => s.mode);
  const readOnly = useLab((s) => s.readOnly);
  const color = useLab((s) => s.color);
  const width = useLab((s) => s.width);
  const wrap = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, P2>());
  const gesture = useRef<Gesture | null>(null);
  const space = useRef(false);
  const longPress = useRef<number | null>(null);
  const [preview, setPreview] = useState<ReactNode>(null);

  /* Размер холста */
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => store.setScreen(el.clientWidth, el.clientHeight));
    ro.observe(el);
    store.setScreen(el.clientWidth, el.clientHeight);
    return () => ro.disconnect();
  }, [store]);

  /* Пробел — временная «рука» */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTyping(e.target)) {
        space.current = true;
        if (wrap.current) wrap.current.dataset.pan = '1';
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        space.current = false;
        if (wrap.current) delete wrap.current.dataset.pan;
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* Колесо: зум к курсору; трекпад с shift/без ctrl — пан по deltaX. Не пассивный — нужен preventDefault. */
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const v = store.getState().board.viewport;
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (e.shiftKey && !e.ctrlKey) {
        store.setViewport({ ...v, x: v.x - e.deltaY, y: v.y });
        return;
      }
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      store.setViewport(zoomAt(v, p, k));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [store]);

  const toScreen = useCallback((e: { clientX: number; clientY: number }): P2 => {
    const r = wrap.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }, []);
  const toWorld = useCallback(
    (e: { clientX: number; clientY: number }) => screenToWorld(store.getState().board.viewport, toScreen(e)),
    [store, toScreen],
  );

  const clearLong = () => {
    if (longPress.current !== null) window.clearTimeout(longPress.current);
    longPress.current = null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) return;
    const target = e.target as Element;
    // Внутри HTML-объекта (3D, поля ввода) — только выделение, события — его.
    const htmlRoot = target.closest('[data-html]');
    const itemEl = target.closest('[data-item]');
    const itemId = itemEl?.getAttribute('data-item') ?? null;
    if (htmlRoot) {
      if (itemId && store.getState().mode === 'select' && !store.getState().selection.includes(itemId)) store.select([itemId]);
      return;
    }
    const s = store.getState();
    wrap.current!.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, toScreen(e));
    const world = toWorld(e);

    // Второй палец — щипок (пан + зум), текущий жест отменяется.
    if (pointers.current.size === 2) {
      clearLong();
      if (gesture.current && gesture.current.kind !== 'pan') store.endGesture();
      setPreview(null);
      const [a, b] = [...pointers.current.values()] as [P2, P2];
      gesture.current = { kind: 'pinch', vp: s.board.viewport, dist: Math.hypot(a.x - b.x, a.y - b.y), mid: mid(a, b) };
      return;
    }
    if (pointers.current.size > 2) return;

    const panLike = space.current || e.button === 1 || s.mode === 'pan';
    if (panLike) {
      gesture.current = { kind: 'pan', vp: s.board.viewport, start: toScreen(e) };
      return;
    }

    const handle = target.closest('[data-handle]')?.getAttribute('data-handle') ?? null;
    const sel = target.closest('[data-sel]')?.getAttribute('data-sel') ?? null;

    if (s.readOnly) {
      if (itemId && handle) startHandle(itemId, handle, world);
      else gesture.current = { kind: 'pan', vp: s.board.viewport, start: toScreen(e) };
      return;
    }

    // Ручки рамки выделения
    if (sel && s.selection.length === 1) {
      const it = store.itemById(s.selection[0]!)!;
      store.beginGesture();
      if (sel === 'rotate') {
        gesture.current = { kind: 'rotate', id: it.id, center: { x: it.x, y: it.y }, a0: Math.atan2(world.y - it.y, world.x - it.x), r0: it.rotation };
      } else {
        gesture.current = { kind: 'scale', id: it.id, center: { x: it.x, y: it.y }, d0: Math.hypot(world.x - it.x, world.y - it.y), s0: it.scale };
      }
      return;
    }

    if (s.mode === 'eraser') {
      store.beginGesture();
      gesture.current = { kind: 'erase' };
      eraseAt(store, target);
      return;
    }
    if (s.mode === 'pen' || s.mode === 'marker') {
      if (itemId && handle) {
        startHandle(itemId, handle, world);
        return;
      }
      const edge = findEdge(store, world);
      const p0 = edge ? projectClamp(world, edge) : world;
      gesture.current = { kind: 'draw', pts: [[p0.x, p0.y, pressure(e)]], edge, marker: s.mode === 'marker' };
      return;
    }
    if (s.mode === 'line' || s.mode === 'arrow') {
      const a = store.snap(world);
      gesture.current = { kind: 'line', a, b: a, arrow: s.mode === 'arrow' };
      return;
    }
    if (s.mode === 'text' || s.mode === 'formula') {
      if (itemId) {
        const it = store.itemById(itemId);
        if (it && (it.type === 'text' || it.type === 'formula')) {
          store.select([itemId]);
          store.setEditing(itemId);
          return;
        }
      }
      const p = store.snap(world);
      const id = store.addItem({ type: s.mode, x: p.x, y: p.y, props: { color: s.color } });
      store.setEditing(id);
      store.setMode('select');
      store.select([id]);
      return;
    }

    // Выделение
    if (itemId) {
      if (handle) {
        if (!s.selection.includes(itemId)) store.select([itemId]);
        startHandle(itemId, handle, world);
        return;
      }
      let selection = s.selection;
      if (e.shiftKey) {
        selection = selection.includes(itemId) ? selection.filter((x) => x !== itemId) : [...selection, itemId];
      } else if (!selection.includes(itemId)) selection = [itemId];
      store.select(selection);
      const starts = new Map<string, P2>();
      for (const id of selection) {
        const it = store.itemById(id);
        if (it && !it.locked) starts.set(id, { x: it.x, y: it.y });
      }
      store.beginGesture();
      gesture.current = { kind: 'move', start: world, starts, moved: false };
      if (e.pointerType === 'touch') {
        longPress.current = window.setTimeout(() => {
          // Долгий тап: выделить и показать контекстное меню (оно у выделенного всегда).
          store.select([itemId]);
          store.toast('Действия — на панели над объектом');
        }, 550);
      }
      return;
    }
    // Пустое место: мышь — рамка выделения, палец — пан.
    store.select([]);
    store.setEditing(null);
    if (e.pointerType === 'touch') gesture.current = { kind: 'pan', vp: s.board.viewport, start: toScreen(e) };
    else gesture.current = { kind: 'marquee', start: world, cur: world };
  };

  function startHandle(id: string, handle: string, world: P2) {
    const it = store.itemById(id);
    const tool = it && getTool(it.type);
    if (!it || !tool?.onHandle) return;
    store.beginGesture();
    const local = worldToLocal(it, world);
    const g: Gesture = { kind: 'handle', id, handle, startItem: it, startLocal: local, moved: false };
    gesture.current = g;
    runHandle(g, 'start', world, false);
  }

  function runHandle(g: Extract<Gesture, { kind: 'handle' }>, phase: 'start' | 'move' | 'end', world: P2, shift: boolean) {
    const it = store.itemById(g.id);
    const tool = it && getTool(it.type);
    if (!it || !tool?.onHandle) return;
    const patch = tool.onHandle({
      item: it,
      handle: g.handle,
      phase,
      local: worldToLocal(it, world),
      world,
      start: g.startItem,
      startLocal: g.startLocal,
      api: store.api,
      shift,
    });
    if (patch && Object.keys(patch).length) store.updateProps(g.id, patch as Record<string, unknown>, false);
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, toScreen(e));
    const g = gesture.current;
    if (!g) return;
    const world = toWorld(e);
    switch (g.kind) {
      case 'pinch': {
        const pts = [...pointers.current.values()];
        if (pts.length < 2) return;
        const [a, b] = pts as [P2, P2];
        const m = mid(a, b);
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const k = d / (g.dist || 1);
        const z = zoomAt({ ...g.vp, x: g.vp.x + (m.x - g.mid.x), y: g.vp.y + (m.y - g.mid.y) }, m, k);
        store.setViewport(z);
        return;
      }
      case 'pan': {
        const p = toScreen(e);
        store.setViewport({ ...g.vp, x: g.vp.x + p.x - g.start.x, y: g.vp.y + p.y - g.start.y });
        return;
      }
      case 'move': {
        const dx = world.x - g.start.x;
        const dy = world.y - g.start.y;
        if (!g.moved && Math.hypot(dx, dy) * store.getState().board.viewport.zoom < 3) return;
        g.moved = true;
        clearLong();
        const patches = new Map<string, Partial<Item>>();
        const single = g.starts.size === 1;
        for (const [id, p] of g.starts) {
          let np = { x: p.x + dx, y: p.y + dy };
          if (single) np = store.snap(np);
          patches.set(id, np);
        }
        store.updateItems(patches, false);
        return;
      }
      case 'marquee':
        g.cur = world;
        setPreview(<Marquee a={g.start} b={world} />);
        return;
      case 'handle':
        g.moved = true;
        runHandle(g, 'move', world, e.shiftKey);
        return;
      case 'rotate': {
        const a = Math.atan2(world.y - g.center.y, world.x - g.center.x);
        let r = g.r0 + ((a - g.a0) * 180) / Math.PI;
        if (e.shiftKey || store.getState().board.settings.snap) r = Math.round(r / 15) * 15;
        store.updateItem(g.id, { rotation: ((r % 360) + 360) % 360 }, false);
        return;
      }
      case 'scale': {
        const d = Math.hypot(world.x - g.center.x, world.y - g.center.y);
        const sc = Math.max(0.2, Math.min(6, (g.s0 * d) / (g.d0 || 1)));
        store.updateItem(g.id, { scale: sc }, false);
        return;
      }
      case 'draw': {
        const evs = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
        const list = evs.length ? evs : [e.nativeEvent];
        for (const ce of list) {
          let p = toWorld(ce);
          if (g.edge) p = projectClamp(p, g.edge);
          g.pts.push([p.x, p.y, pressure(ce)]);
        }
        setPreview(<StrokePreview pts={g.pts} color={color} width={width} marker={g.marker} straight={!!g.edge} />);
        return;
      }
      case 'line':
        g.b = store.snap(world);
        setPreview(
          <line x1={g.a.x} y1={g.a.y} x2={g.b.x} y2={g.b.y} stroke={color} strokeWidth={width} strokeLinecap="round" />,
        );
        return;
      case 'erase': {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el) eraseAt(store, el);
        return;
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    clearLong();
    const g = gesture.current;
    if (g?.kind === 'pinch') {
      // Отпустили один палец — оставшийся продолжает пан.
      const rest = [...pointers.current.values()][0];
      gesture.current = rest ? { kind: 'pan', vp: store.getState().board.viewport, start: rest } : null;
      return;
    }
    if (pointers.current.size) return;
    gesture.current = null;
    if (!g) return;
    const world = toWorld(e);
    switch (g.kind) {
      case 'move':
      case 'rotate':
      case 'scale':
      case 'erase':
        store.endGesture();
        break;
      case 'handle':
        runHandle(g, 'end', world, e.shiftKey);
        store.endGesture();
        break;
      case 'marquee': {
        setPreview(null);
        const r = rectOf(g.start, g.cur);
        if (r.w * r.h > 4) {
          const ids = store
            .getState()
            .board.items.filter((i) => rectsIntersect(r, itemBounds(i)))
            .map((i) => i.id);
          store.select(ids);
        }
        break;
      }
      case 'draw': {
        setPreview(null);
        finishStroke(store, g.pts, g.marker, !!g.edge);
        break;
      }
      case 'line': {
        setPreview(null);
        if (Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) > 4) {
          const c = mid(g.a, g.b);
          store.addItem(
            {
              type: 'line',
              x: c.x,
              y: c.y,
              props: {
                x1: g.a.x - c.x,
                y1: g.a.y - c.y,
                x2: g.b.x - c.x,
                y2: g.b.y - c.y,
                kind: g.arrow ? 'arrow' : 'segment',
                color: store.getState().color,
                width: store.getState().width,
              },
            },
            { select: false },
          );
        }
        break;
      }
    }
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const id = (e.target as Element).closest('[data-item]')?.getAttribute('data-item');
    const it = id ? store.itemById(id) : undefined;
    if (it && (it.type === 'text' || it.type === 'formula') && !store.getState().readOnly) {
      store.select([it.id]);
      store.setEditing(it.id);
    }
  };

  const bgSize = settings.grid * vp.zoom;
  return (
    <div
      ref={wrap}
      className="lab-canvas"
      data-mode={mode}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg ref={svgRef} className="lab-svg" role="img" aria-label="Холст лаборатории" data-readonly={readOnly || undefined}>
        <Background kind={settings.background} size={bgSize} vp={vp} />
        <g transform={`translate(${vp.x} ${vp.y}) scale(${vp.zoom})`}>
          <ItemsLayer />
          <SelectionLayer />
          <g pointerEvents="none">{preview}</g>
        </g>
      </svg>
    </div>
  );
}

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}
export { isTyping };

const mid = (a: P2, b: P2): P2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const rectOf = (a: P2, b: P2): Rect => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
/** Нажим: у мыши его нет (0 или 0,5) — ровная линия. */
const pressure = (e: { pointerType?: string; pressure: number }) =>
  e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.5;

function projectClamp(p: P2, [a, b]: [P2, P2]): P2 {
  const q = projectOnLine(p, a, b);
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const t = ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (l * l);
  const c = Math.max(0, Math.min(1, t));
  return { x: a.x + (b.x - a.x) * c, y: a.y + (b.y - a.y) * c };
}

/** Ребро линейки/угольника рядом с точкой (перо «прилипает»). */
function findEdge(store: LabStore, p: P2): [P2, P2] | null {
  const zoom = store.getState().board.viewport.zoom;
  const tol = 14 / zoom;
  let best: [P2, P2] | null = null;
  let bestD = tol;
  for (const it of store.getState().board.items) {
    const tool = getTool(it.type);
    if (!tool?.edges) continue;
    for (const [a, b] of tool.edges(it.props)) {
      const wa = localToWorld(it, a);
      const wb = localToWorld(it, b);
      const d = distToSegment(p, wa, wb);
      if (d < bestD) {
        bestD = d;
        best = [wa, wb];
      }
    }
  }
  return best;
}

function eraseAt(store: LabStore, el: Element) {
  const id = el.closest('[data-item]')?.getAttribute('data-item');
  if (!id) return;
  const it = store.itemById(id);
  if (it && getTool(it.type)?.erasable && !it.locked) store.removeItems([id]);
}

function finishStroke(store: LabStore, raw: SP[], marker: boolean, straight: boolean) {
  const s = store.getState();
  let pts = straight ? [raw[0]!, raw[raw.length - 1]!] : smooth(thin(raw, 1.5 / s.board.viewport.zoom), 2);
  if (!pts.length) return;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  pts = pts.map((p) => [round1(p[0] - cx), round1(p[1] - cy), Math.round(p[2] * 100) / 100]);
  store.addItem(
    {
      type: 'stroke',
      x: cx,
      y: cy,
      props: { points: pts, color: s.color, width: marker ? s.width * 4 : s.width, marker },
    },
    { select: false },
  );
}
const round1 = (x: number) => Math.round(x * 10) / 10;

function StrokePreview({ pts, color, width, marker, straight }: { pts: SP[]; color: string; width: number; marker: boolean; straight: boolean }) {
  if (straight) {
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={width} strokeLinecap="round" />;
  }
  if (marker) return <path d={smoothPath(pts)} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={width * 4} strokeLinecap="round" strokeLinejoin="round" />;
  return <path d={pressureOutline(pts, width)} fill={color} />;
}

function Marquee({ a, b }: { a: P2; b: P2 }) {
  const r = rectOf(a, b);
  return <rect className="lab-marquee" x={r.x} y={r.y} width={r.w} height={r.h} />;
}

function Background({ kind, size, vp }: { kind: string; size: number; vp: Viewport }) {
  if (kind === 'plain') return <rect className="lab-bg" width="100%" height="100%" />;
  // Мелкая сетка при сильном отдалении сливается — шаг удваиваем.
  let s = size;
  while (s < 10) s *= 2;
  const ox = ((vp.x % s) + s) % s;
  const oy = ((vp.y % s) + s) % s;
  const ih = s * Math.sqrt(3);
  return (
    <>
      <defs>
        <pattern id="lab-grid" width={kind === 'iso' ? s : s} height={kind === 'iso' ? ih : s} patternUnits="userSpaceOnUse" x={ox} y={oy}>
          {kind === 'grid' && <path d={`M${s} 0V${s}H0`} className="lab-grid-line" />}
          {kind === 'dots' && <circle cx={s} cy={s} r={1.4} className="lab-grid-dot" />}
          {kind === 'iso' && (
            <path
              d={`M0 0L${s} ${ih}M${s} 0L0 ${ih}M0 ${ih / 2}H${s}`}
              className="lab-grid-line"
              transform={`scale(1 1)`}
            />
          )}
        </pattern>
      </defs>
      <rect className="lab-bg" width="100%" height="100%" />
      <rect width="100%" height="100%" fill="url(#lab-grid)" pointerEvents="none" />
    </>
  );
}

const ItemsLayer = memo(function ItemsLayer() {
  const items = useLab((s) => s.board.items);
  const selection = useLab((s) => s.selection);
  const zoom = useLab((s) => zoomStep(s.board.viewport.zoom));
  const settings = useLab((s) => s.board.settings);
  const sel = new Set(selection);
  return (
    <g data-layer="items">
      {sortByZ(items).map((it) => (
        <ItemView key={it.id} item={it} selected={sel.has(it.id)} zoom={zoom} settings={settings} />
      ))}
    </g>
  );
});

const ItemView = memo(function ItemView({ item, selected, zoom, settings }: { item: Item; selected: boolean; zoom: number; settings: BoardSettings }) {
  const store = useStore();
  const tool = getTool(item.type);
  if (!tool) return null;
  const update = (patch: Record<string, unknown>, commit = true) => store.updateProps(item.id, patch, commit);
  return (
    <g data-item={item.id} transform={itemTransform(item)} className={tool.erasable ? 'lab-item lab-item--draw' : 'lab-item'}>
      {tool.render({ item, props: item.props, selected, zoom, settings, update, api: store.api })}
    </g>
  );
});

function SelectionLayer() {
  const selection = useLab((s) => s.selection);
  const items = useLab((s) => s.board.items);
  const zoom = useLab((s) => s.board.viewport.zoom);
  const readOnly = useLab((s) => s.readOnly);
  if (readOnly || !selection.length) return null;
  const k = 1 / zoom;
  return (
    <g data-ui="selection">
      {selection.map((id) => {
        const it = items.find((i) => i.id === id);
        const tool = it && getTool(it.type);
        if (!it || !tool) return null;
        const b = tool.bounds(it.props);
        const pad = 6 / it.scale / zoom;
        const single = selection.length === 1 && !it.locked;
        const sk = k / it.scale;
        return (
          <g key={id} transform={itemTransform(it)}>
            <rect
              className={it.locked ? 'lab-sel lab-sel--locked' : 'lab-sel'}
              x={b.x - pad}
              y={b.y - pad}
              width={b.w + 2 * pad}
              height={b.h + 2 * pad}
              strokeWidth={1.5 * sk}
              strokeDasharray={it.locked ? `${4 * sk} ${3 * sk}` : undefined}
              pointerEvents="none"
            />
            {single && (
              <>
                <line x1={0} y1={b.y - pad} x2={0} y2={b.y - pad - 22 * sk} className="lab-sel" strokeWidth={1.5 * sk} pointerEvents="none" />
                <circle data-sel="rotate" className="lab-sel-handle" cx={0} cy={b.y - pad - 22 * sk} r={7 * sk} strokeWidth={1.5 * sk}>
                  <title>Повернуть</title>
                </circle>
                <rect
                  data-sel="scale"
                  className="lab-sel-handle lab-sel-handle--scale"
                  x={b.x + b.w + pad - 6 * sk}
                  y={b.y + b.h + pad - 6 * sk}
                  width={12 * sk}
                  height={12 * sk}
                  strokeWidth={1.5 * sk}
                >
                  <title>Масштаб</title>
                </rect>
              </>
            )}
          </g>
        );
      })}
    </g>
  );
}
