'use client';

import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { P2 } from '../math/vec';
import { distToSegment, pointInPolygon, projectOnLine } from '../math/geometry2d';
import { getTool } from '../core/registry';
import { sortByZ } from '../core/board';
import {
  itemBounds,
  itemTransform,
  localToWorld,
  rectsIntersect,
  unionRect,
  screenToWorld,
  worldToLocal,
  zoomAt,
  type Rect,
} from '../core/transform';
import type { BoardSettings, Item, Viewport } from '../core/types';
import { useLab, useStore } from '../core/useLab';
import type { LabStore } from '../core/store';
import { smooth, thin, type Brush, type SP } from './strokes';
import { StrokeArt, BrushFilters } from './StrokeArt';
import { recognize, type Shape } from '../math/recognize';
import { PeersLayer } from './CollabUi';

/** Ступень масштаба: объекты перерисовываются на смене ступени, а не на каждом кадре зума. */
/** Инструменты, которые крутят двумя пальцами. */
const TWIST = new Set(['ruler', 'setSquare', 'protractor']);

const zoomStep = (z: number) => 2 ** (Math.round(Math.log2(z) * 4) / 4);

type Gesture =
  | { kind: 'pan'; vp: Viewport; start: P2 }
  | { kind: 'pinch'; vp: Viewport; dist: number; mid: P2 }
  | { kind: 'twist'; id: string; a0: number; r0: number; mid: P2; pos: P2 }
  | { kind: 'move'; start: P2; starts: Map<string, P2>; moved: boolean }
  | { kind: 'marquee'; start: P2; cur: P2 }
  | { kind: 'handle'; id: string; handle: string; startItem: Item; startLocal: P2; moved: boolean }
  | { kind: 'rotate'; id: string; center: P2; a0: number; r0: number }
  | { kind: 'scale'; id: string; center: P2; d0: number; s0: number }
  | { kind: 'draw'; pts: SP[]; edge: [P2, P2] | null; brush: Brush; shape: Shape | null; hold: number | null; still: P2 }
  | { kind: 'line'; a: P2; b: P2; arrow: boolean }
  | { kind: 'erase'; last: P2 }
  | { kind: 'lasso'; pts: P2[] }
  | { kind: 'group'; op: 'scale' | 'rotate'; center: P2; start: P2; items: Map<string, { x: number; y: number; scale: number; rotation: number }> };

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
  /** Инструмент (линейка, угольник, транспортир) под первым пальцем — для поворота двумя пальцами. */
  const firstInstr = useRef<string | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const space = useRef(false);
  const longPress = useRef<number | null>(null);
  /** Удержание на объекте: через 0,4 с — перемещение вместо рисования. */
  const grabArm = useRef<{ id: string; at: P2 } | null>(null);
  const lastWorld = useRef<P2 | null>(null);
  /** Был стилус — пальцы больше не рисуют, только двигают доску (ладонь на экране). */
  const penSeen = useRef(false);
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

    const instrAt = (el: Element) => {
      const id = el.closest('[data-item]')?.getAttribute('data-item');
      const it = id ? store.itemById(id) : null;
      return it && TWIST.has(it.type) && !it.locked ? it.id : null;
    };
    if (pointers.current.size === 1) firstInstr.current = instrAt(e.target as Element);
    // Второй палец — щипок (пан + зум), текущий жест отменяется.
    if (pointers.current.size === 2) {
      clearLong();
      if (gesture.current && gesture.current.kind !== 'pan') store.endGesture();
      setPreview(null);
      const [a, b] = [...pointers.current.values()] as [P2, P2];
      // Оба пальца (или хотя бы один) на линейке — крутим и двигаем её, а не доску
      const tid = firstInstr.current ?? instrAt(e.target as Element);
      const it = tid ? store.itemById(tid) : null;
      if (it && e.pointerType === 'touch') {
        store.beginGesture();
        gesture.current = { kind: 'twist', id: it.id, a0: Math.atan2(b.y - a.y, b.x - a.x), r0: it.rotation, mid: mid(a, b), pos: { x: it.x, y: it.y } };
        return;
      }
      gesture.current = { kind: 'pinch', vp: s.board.viewport, dist: Math.hypot(a.x - b.x, a.y - b.y), mid: mid(a, b) };
      return;
    }
    if (pointers.current.size > 2) return;

    if (e.pointerType === 'pen') penSeen.current = true;
    const drawMode = s.mode === 'geo' || s.mode === 'fill' || s.mode === 'pen' || s.mode === 'marker' || s.mode === 'eraser' || s.mode === 'line' || s.mode === 'arrow' || s.mode === 'lasso';
    const palm = e.pointerType === 'touch' && penSeen.current && drawMode;
    const panLike = space.current || e.button === 1 || s.mode === 'pan' || palm;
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

    // Ручки общей рамки нескольких объектов
    if (sel === 'gscale' || sel === 'grotate') {
      const sel2 = s.selection.map((id) => store.itemById(id)).filter((i): i is Item => !!i && !i.locked);
      const r = unionRect(sel2.map(itemBounds));
      if (r) {
        store.beginGesture();
        gesture.current = {
          kind: 'group',
          op: sel === 'gscale' ? 'scale' : 'rotate',
          center: { x: r.x + r.w / 2, y: r.y + r.h / 2 },
          start: world,
          items: new Map(sel2.map((i) => [i.id, { x: i.x, y: i.y, scale: i.scale, rotation: i.rotation }])),
        };
      }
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

    // Удержание на объекте в любом режиме рисования — объект «берётся» и двигается
    if (itemId && !handle && s.mode !== 'select' && s.mode !== 'pan') {
      const it = store.itemById(itemId);
      if (it && !it.locked) {
        const startW = world;
        grabArm.current = { id: itemId, at: startW };
        longPress.current = window.setTimeout(() => {
          const arm = grabArm.current;
          grabArm.current = null;
          if (!arm || !pointers.current.size) return;
          setPreview(null);
          store.select([arm.id]);
          store.beginGesture();
          const cur = lastWorld.current ?? arm.at;
          const now = store.itemById(arm.id);
          if (!now) return;
          gesture.current = { kind: 'move', start: cur, starts: new Map([[arm.id, { x: now.x, y: now.y }]]), moved: true };
          navigator.vibrate?.(12);
        }, 420);
      }
    }
    if (s.mode === 'eraser') {
      store.beginGesture();
      gesture.current = { kind: 'erase', last: world };
      if (s.eraseKind === 'object') eraseAt(store, target);
      else store.eraseCircle(world, world, eraserRadius(store));
      return;
    }
    if (s.mode === 'geo') {
      geoTap(store, world, itemId);
      return;
    }
    if (s.mode === 'fill') {
      // Заливка: фигуры и замкнутые штрихи — выбранным цветом; повторный тап тем же цветом снимает
      if (itemId) {
        const it = store.itemById(itemId);
        if (it && !it.locked && 'color' in it.props) {
          const same = it.props.fill === s.color;
          store.updateProps(itemId, { fill: same ? null : s.color });
        }
      }
      return;
    }
    if (s.mode === 'lasso') {
      gesture.current = { kind: 'lasso', pts: [world] };
      return;
    }
    if (s.mode === 'pen' || s.mode === 'marker') {
      if (itemId && handle) {
        startHandle(itemId, handle, world);
        return;
      }
      const edge = findEdge(store, world);
      const p0 = edge ? projectClamp(world, edge) : world;
      gesture.current = { kind: 'draw', pts: [[p0.x, p0.y, pressure(e)]], edge, brush: s.mode === 'marker' ? 'highlighter' : s.brush, shape: null, hold: null, still: p0 };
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
        if (!it || it.locked) continue;
        // Построение двигается вместе со своими точками, само оно считается из них
        const deps = it.type === 'gline' ? [it.props.a, it.props.b] : it.type === 'gcircle' ? [it.props.c, it.props.p] : null;
        if (deps) {
          for (const d of deps as string[]) {
            const pt = store.itemById(d);
            if (pt && !pt.locked && !(pt.props as { of?: unknown }).of) starts.set(pt.id, { x: pt.x, y: pt.y });
          }
        } else starts.set(id, { x: it.x, y: it.y });
      }
      store.beginGesture();
      gesture.current = { kind: 'move', start: world, starts, moved: false };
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
    if (store.live && e.pointerType !== 'touch') store.live({ cursor: toWorld(e) });
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, toScreen(e));
    lastWorld.current = toWorld(e);
    if (grabArm.current) {
      const z = store.getState().board.viewport.zoom;
      if (Math.hypot(lastWorld.current.x - grabArm.current.at.x, lastWorld.current.y - grabArm.current.at.y) * z > 6) {
        grabArm.current = null;
        clearLong();
      }
    }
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
      case 'twist': {
        const pts = [...pointers.current.values()];
        if (pts.length < 2) return;
        const [a, b] = pts as [P2, P2];
        const m = mid(a, b);
        const z = store.getState().board.viewport.zoom;
        let r = g.r0 + ((Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180) / Math.PI;
        // Прилипание к круглым углам (каждые 15°) в пределах 2°
        const near = Math.round(r / 15) * 15;
        if (Math.abs(r - near) < 2) r = near;
        store.updateItem(g.id, { rotation: ((r % 360) + 360) % 360, x: g.pos.x + (m.x - g.mid.x) / z, y: g.pos.y + (m.y - g.mid.y) / z }, false);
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
        if (g.shape?.kind === 'line') {
          // Выпрямленная линия: тянем её конец
          g.shape = { kind: 'line', a: g.shape.a, b: world };
          setPreview(<ShapePreview shape={g.shape} color={color} width={width} brush={g.brush} />);
          return;
        }
        if (g.shape) return;
        for (const ce of list) {
          let p = toWorld(ce);
          if (g.edge) p = projectClamp(p, g.edge);
          g.pts.push([p.x, p.y, pressure(ce)]);
        }
        // Перо задержали на месте — выпрямить / распознать фигуру
        const zoomNow = store.getState().board.viewport.zoom;
        if (!g.edge && Math.hypot(world.x - g.still.x, world.y - g.still.y) * zoomNow > 4) {
          g.still = world;
          if (g.hold !== null) window.clearTimeout(g.hold);
          g.hold = window.setTimeout(() => {
            const sh = recognize(g.pts.map(([x, y]) => ({ x, y })));
            if (sh && gesture.current === g) {
              g.shape = sh;
              setPreview(<ShapePreview shape={sh} color={color} width={width} brush={g.brush} />);
              navigator.vibrate?.(10);
            }
          }, 550);
        }
        setPreview(<StrokePreview pts={g.pts} color={color} width={width} brush={g.brush} straight={!!g.edge} />);
        store.live?.({ cursor: world, ink: { pts: g.pts.length > 400 ? g.pts.filter((_, i) => i % 2 === 0) : g.pts, color, width, marker: g.brush === 'highlighter' } });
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
        if (store.getState().eraseKind === 'object') {
          if (el) eraseAt(store, el);
        } else store.eraseCircle(g.last, world, eraserRadius(store));
        g.last = world;
        setPreview(<circle cx={world.x} cy={world.y} r={eraserRadius(store)} className="lab-eraser-ring" />);
        return;
      }
      case 'lasso':
        g.pts.push(world);
        setPreview(<polygon points={g.pts.map((q) => `${q.x},${q.y}`).join(' ')} className="lab-lasso" />);
        return;
      case 'group': {
        const c = g.center;
        const patches = new Map<string, Partial<Item>>();
        if (g.op === 'scale') {
          const f = Math.max(0.1, Math.hypot(world.x - c.x, world.y - c.y) / (Math.hypot(g.start.x - c.x, g.start.y - c.y) || 1));
          for (const [id, o] of g.items) patches.set(id, { x: c.x + (o.x - c.x) * f, y: c.y + (o.y - c.y) * f, scale: Math.max(0.05, o.scale * f) });
        } else {
          let d = Math.atan2(world.y - c.y, world.x - c.x) - Math.atan2(g.start.y - c.y, g.start.x - c.x);
          if (e.shiftKey) d = (Math.round((d * 180) / Math.PI / 15) * 15 * Math.PI) / 180;
          const cs = Math.cos(d);
          const sn = Math.sin(d);
          for (const [id, o] of g.items)
            patches.set(id, { x: c.x + (o.x - c.x) * cs - (o.y - c.y) * sn, y: c.y + (o.x - c.x) * sn + (o.y - c.y) * cs, rotation: (((o.rotation + (d * 180) / Math.PI) % 360) + 360) % 360 });
        }
        store.updateItems(patches, false);
        return;
      }
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    clearLong();
    grabArm.current = null;
    const g = gesture.current;
    if (g?.kind === 'twist') {
      store.endGesture();
      gesture.current = null;
      return;
    }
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
      case 'group':
        setPreview(null);
        store.endGesture();
        break;
      case 'lasso': {
        setPreview(null);
        if (g.pts.length > 4) store.select(store.getState().board.items.filter((i) => inLasso(i, g.pts)).map((i) => i.id));
        break;
      }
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
        if (g.hold !== null) window.clearTimeout(g.hold);
        finishStroke(store, g.shape ? shapePoints(g.shape) : g.edge ? [g.pts[0]!, g.pts[g.pts.length - 1]!] : g.pts, g.brush, !!g.edge || !!g.shape);
        store.live?.({ end: true });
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
          <PeersLayer />
          <GeoFirstMark />
          <RightAngles />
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

/** Ластик объектов: убирает рисунок, штрих или фигуру целиком. */
function eraseAt(store: LabStore, el: Element) {
  const id = el.closest('[data-item]')?.getAttribute('data-item');
  if (!id) return;
  const it = store.itemById(id);
  if (it && (it.type === 'stroke' || getTool(it.type)?.erasable) && !it.locked) store.removeItems([id]);
}

const eraserRadius = (store: LabStore) => Math.max(6, store.getState().width * 3) / store.getState().board.viewport.zoom;

/** Объект внутри лассо: для штриха — большая часть точек, для остального — центр. */
function inLasso(it: Item, poly: P2[]): boolean {
  if (it.type === 'stroke') {
    const ps = (it.props as { points: [number, number][] }).points;
    const step = Math.max(1, Math.floor(ps.length / 20));
    let inside = 0;
    let total = 0;
    for (let i = 0; i < ps.length; i += step) {
      total++;
      if (pointInPolygon(localToWorld(it, { x: ps[i]![0], y: ps[i]![1] }), poly) !== 'outside') inside++;
    }
    return total > 0 && inside / total > 0.6;
  }
  return pointInPolygon({ x: it.x, y: it.y }, poly) !== 'outside';
}

function finishStroke(store: LabStore, raw: SP[], brush: Brush, straight: boolean) {
  const s = store.getState();
  let pts = straight ? raw : smooth(thin(raw, 1.5 / s.board.viewport.zoom), 2);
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
      props: { points: pts, color: s.color, width: s.width, marker: false, brush, opacity: s.opacity },
    },
    { select: false },
  );
}
const round1 = (x: number) => Math.round(x * 10) / 10;

function StrokePreview({ pts, color, width, brush, straight }: { pts: SP[]; color: string; width: number; brush: Brush; straight: boolean }) {
  if (straight) {
    const a = pts[0]!;
    const b = pts[pts.length - 1]!;
    return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={width} strokeLinecap="round" />;
  }
  return <StrokeArt pts={pts} color={color} width={width} brush={brush} />;
}

/** Точки штриха для распознанной фигуры (рисуется той же кистью). */
function shapePoints(sh: Shape): SP[] {
  if (sh.kind === 'line') return [[sh.a.x, sh.a.y, 0.5], [sh.b.x, sh.b.y, 0.5]];
  if (sh.kind === 'circle')
    return Array.from({ length: 73 }, (_, i) => {
      const a = (i / 72) * 2 * Math.PI;
      return [sh.c.x + sh.r * Math.cos(a), sh.c.y + sh.r * Math.sin(a), 0.5] as SP;
    });
  // Многоугольник: стороны прямые, но кисть та же — уплотняем точки на сторонах
  const out: SP[] = [];
  const v = [...sh.pts, sh.pts[0]!];
  for (let k = 0; k + 1 < v.length; k++)
    for (let t = 0; t < 8; t++) out.push([v[k]!.x + ((v[k + 1]!.x - v[k]!.x) * t) / 8, v[k]!.y + ((v[k + 1]!.y - v[k]!.y) * t) / 8, 0.5]);
  out.push([v[0]!.x, v[0]!.y, 0.5]);
  return out;
}

function ShapePreview({ shape, color, width, brush }: { shape: Shape; color: string; width: number; brush: Brush }) {
  const pts = shapePoints(shape);
  return pts.length === 2 ? (
    <line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[1]![0]} y2={pts[1]![1]} stroke={color} strokeWidth={width} strokeLinecap="round" />
  ) : (
    <StrokeArt pts={pts} color={color} width={width} brush={brush} />
  );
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
      <BrushFilters />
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
  const many = selection.length > 1 ? unionRect(items.filter((i) => selection.includes(i.id) && !i.locked).map(itemBounds)) : null;
  return (
    <g data-ui="selection">
      {many && (
        <g>
          <rect x={many.x - 8 * k} y={many.y - 8 * k} width={many.w + 16 * k} height={many.h + 16 * k} className="lab-sel" strokeWidth={1.5 * k} strokeDasharray={`${6 * k} ${4 * k}`} pointerEvents="none" />
          <circle data-sel="grotate" className="lab-sel-handle" cx={many.x + many.w / 2} cy={many.y - 30 * k} r={9 * k} strokeWidth={1.5 * k}>
            <title>Повернуть всё выделенное</title>
          </circle>
          <rect data-sel="gscale" className="lab-sel-handle lab-sel-handle--scale" x={many.x + many.w + 2 * k} y={many.y + many.h + 2 * k} width={14 * k} height={14 * k} strokeWidth={1.5 * k}>
            <title>Масштаб всего выделенного</title>
          </rect>
        </g>
      )}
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

/* ── Построения: тап ставит или берёт точку, второй тап строит объект ── */
const LETTERS = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';
function nextLabel(store: LabStore): string {
  const used = new Set(store.getState().board.items.filter((i) => i.type === 'gpoint').map((i) => String(i.props.label)));
  for (let round = 0; round < 9; round++)
    for (const l of LETTERS) {
      const name = round ? `${l}${'₀₁₂₃₄₅₆₇₈₉'[round]}` : l;
      if (!used.has(name)) return name;
    }
  return '';
}

function pointAt(store: LabStore, w: P2): string {
  const s = store.getState();
  const tol = 14 / s.board.viewport.zoom;
  let best: Item | null = null;
  let bd = tol;
  for (const it of s.board.items) {
    if (it.type !== 'gpoint') continue;
    const d = Math.hypot(it.x - w.x, it.y - w.y);
    if (d < bd) {
      bd = d;
      best = it;
    }
  }
  if (best) return best.id;
  // Новая точка: липнет к вершинам фигур и концам отрезков, иначе к сетке
  let at = store.snap(w);
  for (const it of s.board.items) {
    const tool = getTool(it.type);
    if (!tool?.anchors || it.type === 'gpoint') continue;
    for (const a of tool.anchors(it.props)) {
      const q = localToWorld(it, a);
      if (Math.hypot(q.x - w.x, q.y - w.y) < tol) at = q;
    }
  }
  return store.addItem({ type: 'gpoint', x: at.x, y: at.y, props: { label: nextLabel(store), color: s.color } }, { select: false });
}

function geoTap(store: LabStore, w: P2, hitId: string | null) {
  const s = store.getState();
  const tool = s.geo;
  if (tool === 'perp' || tool === 'par') {
    // Сначала прямая (тап по ней), потом точка, через которую провести
    const prev = s.geoPts.filter((id) => store.itemById(id));
    const hit = hitId ? store.itemById(hitId) : undefined;
    if (!prev.length) {
      if (hit?.type === 'gline') store.setGeoPts([hit.id]);
      else store.toast('Сначала коснитесь прямой или отрезка, построенных по точкам');
      return;
    }
    const through = pointAt(store, w);
    store.setGeoPts([]);
    const P = store.itemById(through)!;
    store.addItem({ type: 'gline', x: P.x, y: P.y, z: P.z - 1, props: { a: through, b: through, kind: 'line', mode: tool, base: prev[0], color: s.color, width: Math.max(2, s.width * 0.8) } }, { select: false });
    return;
  }
  if (tool === 'point') {
    pointAt(store, w);
    return;
  }
  const need = tool === 'angle' ? 3 : 2;
  const prev = s.geoPts.filter((id) => store.itemById(id));
  const id = pointAt(store, w);
  if (prev[prev.length - 1] === id) return;
  const pts = [...prev, id];
  if (pts.length < need) {
    store.setGeoPts(pts);
    return;
  }
  store.setGeoPts([]);
  const [first, second, third] = pts as [string, string, string?];
  const A = store.itemById(first)!;
  const B = store.itemById(second)!;
  const z = Math.min(A.z, B.z) - 1;
  if (tool === 'angle') store.addItem({ type: 'gangle', x: B.x, y: B.y, z, props: { a: first, o: second, b: third!, color: s.color } }, { select: false });
  else if (tool === 'circle') store.addItem({ type: 'gcircle', x: A.x, y: A.y, z, props: { c: first, p: second, color: s.color } }, { select: false });
  else if (tool === 'midpoint')
    store.addItem({ type: 'gpoint', x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, props: { label: nextLabel(store), color: s.color, of: [first, second] } }, { select: false });
  else store.addItem({ type: 'gline', x: A.x, y: A.y, z, props: { a: first, b: second, kind: tool, color: s.color, width: Math.max(2, s.width * 0.8) } }, { select: false });
}

function GeoFirstMark() {
  const ids = useLab((s) => (s.mode === 'geo' ? s.geoPts : null));
  const items = useLab((s) => s.board.items);
  const zoom = useLab((s) => s.board.viewport.zoom);
  if (!ids?.length) return null;
  return (
    <g pointerEvents="none">
      {ids.map((id) => {
        const it = items.find((i) => i.id === id);
        return it ? <circle key={id} cx={it.x} cy={it.y} r={11 / zoom} className="lab-geo-first" /> : null;
      })}
    </g>
  );
}

/**
 * Прямой угол квадратиком — сам: два построения по точкам с общей
 * точкой, перпендикулярные (радиус в точку касания и касательная,
 * высота и основание…).
 */
function RightAngles() {
  const items = useLab((s) => s.board.items);
  const zoom = useLab((s) => s.board.viewport.zoom);
  const lines = items.filter((i) => i.type === 'gline' && i.props.autoRight !== false);
  const pts = new Map(items.filter((i) => i.type === 'gpoint').map((i) => [i.id, i]));
  const marks: React.ReactNode[] = [];
  const seen = new Set<string>();
  const ends = (l: Item) => (l.props.mode ? [String(l.props.a)] : [String(l.props.a), String(l.props.b)]);
  for (let i = 0; i < lines.length; i++)
    for (let j = i + 1; j < lines.length; j++) {
      const L1 = lines[i]!;
      const L2 = lines[j]!;
      const common = ends(L1).find((e) => ends(L2).includes(e));
      if (!common) continue;
      const O = pts.get(common);
      if (!O) continue;
      // Направление от общей точки вдоль линии (у перпендикуляра второй точки нет)
      const dir = (l: Item) => {
        const sgn = String(l.props.a) === common ? 1 : -1;
        return { x: Number(l.props.dx) * sgn, y: Number(l.props.dy) * sgn };
      };
      const u = dir(L1);
      const v = dir(L2);
      const lu = Math.hypot(u.x, u.y);
      const lv = Math.hypot(v.x, v.y);
      if (!lu || !lv) continue;
      const cos = (u.x * v.x + u.y * v.y) / (lu * lv);
      // Прямые и лучи продолжаются за точку: у них угол 90° и с обратной стороны
      if (Math.abs(cos) > Math.sin((0.6 * Math.PI) / 180)) continue;
      const key = [common, ...[L1.id, L2.id].sort()].join();
      if (seen.has(key)) continue;
      seen.add(key);
      const k = Math.min(16 / zoom, lu / 3, lv / 3);
      const a = { x: O.x + (u.x / lu) * k, y: O.y + (u.y / lu) * k };
      const b = { x: O.x + (v.x / lv) * k, y: O.y + (v.y / lv) * k };
      const c = { x: a.x + (b.x - O.x), y: a.y + (b.y - O.y) };
      marks.push(<path key={key} d={`M${a.x} ${a.y}L${c.x} ${c.y}L${b.x} ${b.y}`} className="lab-right-angle" style={{ stroke: String(L1.props.color) }} />);
    }
  return <g pointerEvents="none">{marks}</g>;
}
