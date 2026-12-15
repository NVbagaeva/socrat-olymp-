'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  worldToScreen,
  zoomAt,
  type Rect,
} from '../core/transform';
import { INK_OVER, type BoardSettings, type Item, type Viewport } from '../core/types';
import { useLab, useStore } from '../core/useLab';
import type { LabStore } from '../core/store';
import { dashArrayOf, settle, thin, type Brush, type SP, type StrokeDash } from './strokes';
import { straightWidth } from './inkWidth';
import { LiveInk } from './liveInk';
import { cacheable, coversIndex, StrokeCache, strokeAt } from './strokeCache';
import { StrokeArt } from './StrokeArt';
import { recognize, type Shape } from '../math/recognize';
import { PeersLayer } from './CollabUi';
import { LaserLayer } from './LaserLayer';
import { lasers, ME as LASER_ME } from '../core/laser';
import { LC } from '../core/colors';
import { shapeVertices, type ShapeKind } from '../tools/shapes/shape';
import { snapToAnchors } from '../tools/anchors';
import { nuzhnaPopravkaFo, oshibkaFoEst, sleditZaFo } from './webkitFo';

/** Ступень масштаба: объекты перерисовываются на смене ступени, а не на каждом кадре зума. */
const zoomStep = (z: number) => 2 ** (Math.round(Math.log2(z) * 4) / 4);

/** Положение объекта в начале жеста. rigid — построение по точкам: у него меняется только место. */
type Start = { x: number; y: number; scale: number; rotation: number; rigid: boolean };

/** Инструменты, которые двумя пальцами крутят и двигают в любом режиме (перо вдоль линейки). */
const TWIST = new Set(['ruler', 'setSquare', 'protractor']);

/**
 * Быстрый перенос: пока объекты тащат, двигаются сами их узлы на холсте
 * (и рамка выделения), а доска в сторе не меняется — тысячи остальных
 * объектов не сверяются на каждом кадре. В стор новое место пишется один
 * раз, когда объект отпустили.
 */
type FastMove = { nodes: [Element, Item][]; sel: Element | null };

const GEO_TYPES = new Set(['gpoint', 'gline', 'gcircle', 'gangle']);

/** Что двигать вместе с выделением: построение едет вместе со своими точками, само оно считается из них. */
function collect(store: LabStore, ids: readonly string[]): Map<string, Start> {
  const out = new Map<string, Start>();
  const add = (it: Item, rigid: boolean) => out.set(it.id, { x: it.x, y: it.y, scale: it.scale, rotation: it.rotation, rigid });
  for (const id of ids) {
    const it = store.itemById(id);
    if (!it || it.locked) continue;
    const deps = it.type === 'gline' ? [it.props.a, it.props.b] : it.type === 'gcircle' ? [it.props.c, it.props.p] : null;
    if (deps) {
      for (const d of deps as string[]) {
        const pt = store.itemById(d);
        if (pt && !pt.locked && !(pt.props as { of?: unknown }).of) add(pt, true);
      }
    } else add(it, GEO_TYPES.has(it.type));
  }
  return out;
}

/** Жесты письма: пока идёт такой, второе касание (ладонь, палец) его не рвёт и доску не масштабирует. */
const INK = new Set(['draw', 'erase', 'line', 'shapeDrag', 'compassSet', 'compassSweep']);
/** Второй палец позже этого (мс) или после такого хода первого (px) — уже не щипок, а ладонь. */
const PINCH_WINDOW = 150;
const PINCH_SLOP = 12;

type Gesture =
  | { kind: 'pan'; vp: Viewport; start: P2; world?: P2 }
  | { kind: 'pinch'; vp: Viewport; dist: number; mid: P2 }
  | { kind: 'twist'; id: string; a0: number; r0: number; mid: P2; pos: P2 }
  | { kind: 'move'; start: P2; starts: Map<string, Start>; moved: boolean; fast?: FastMove | null; pending?: Map<string, Partial<Item>>; guides?: Guides | null }
  | { kind: 'marquee'; start: P2; cur: P2 }
  | { kind: 'handle'; id: string; handle: string; startItem: Item; startLocal: P2; moved: boolean }
  | { kind: 'rotate'; id: string; center: P2; a0: number; r0: number }
  | { kind: 'scale'; id: string; center: P2; d0: number; s0: number }
  | { kind: 'stretch'; axis: 'x' | 'y'; c: P2; rot: number; d0: number; items: Item[] }
  | { kind: 'draw'; pts: SP[]; edge: [P2, P2] | null; edgeOwner?: string; brush: Brush; lineWidth?: number; shape: Shape | null; hold: number | null; still: P2; ptype: string }
  | { kind: 'xform'; ids: [number, number]; mid: P2; dist: number; prev: number; turn: number; items: Map<string, Start>; kMin: number; kMax: number; single: boolean; snapped: boolean }
  | { kind: 'line'; a: P2; b: P2; arrow: boolean }
  | { kind: 'erase'; last: P2 }
  | { kind: 'laser' }
  | { kind: 'shapeDrag'; a: P2; b: P2; square: boolean }
  | { kind: 'compassSet'; id: string; c: P2 }
  | { kind: 'compassSweep'; id: string; prev: number; sweep: number; from: number }
  | { kind: 'lasso'; pts: P2[] }
  | { kind: 'group'; op: 'scale' | 'rotate'; center: P2; start: P2; items: Map<string, { x: number; y: number; scale: number; rotation: number }> };

export function Canvas({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  const store = useStore();
  const vp = useLab((s) => s.board.viewport);
  const settings = useLab((s) => s.board.settings);
  const mode = useLab((s) => s.mode);
  const readOnly = useLab((s) => s.readOnly);
  const screen = useLab((s) => s.screen);
  const color = useLab((s) => s.color);
  const width = useLab((s) => s.width);
  const wrap = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, P2>());
  const gesture = useRef<Gesture | null>(null);
  const space = useRef(false);
  const longPress = useRef<number | null>(null);
  /** Был стилус — пальцы больше не рисуют, только двигают доску (ладонь на экране). */
  const penSeen = useRef(false);
  /** Стилус на экране: касания (ладонь) в это время не считаются. */
  const penId = useRef<number | null>(null);
  /** Положение холста на странице — на время жеста, чтобы не мерить на каждое событие. */
  const rect = useRef<{ left: number; top: number } | null>(null);
  /** Тап двумя/тремя пальцами: отмена/повтор. */
  const tap = useRef<{ t: number; n: number; moved: boolean; starts: Map<number, P2> } | null>(null);
  /** Инструмент (линейка, угольник, транспортир) под первым пальцем — для поворота двумя пальцами. */
  const firstInstr = useRef<string | null>(null);
  /** Первое касание жеста: когда и где — отличить щипок двумя пальцами от ладони посреди письма. */
  const down0 = useRef<{ t: number; at: P2 } | null>(null);
  /** Удержание на объекте в режиме рисования: через 0,4 с — перемещение вместо рисования. */
  const grabArm = useRef<{ id: string; at: P2 } | null>(null);
  const lastWorld = useRef<P2 | null>(null);
  const ink = useRef<LiveInk | null>(null);
  const inkEl = useRef<HTMLCanvasElement>(null);
  /** Растровый кэш линий (strokeCache.ts): едет и растягивается вместе с холстом. */
  const cacheEl = useRef<HTMLCanvasElement>(null);
  const ringEl = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<ReactNode>(null);

  /* Работа раз в кадр: сдвиг доски, перенос объектов, ластик — последнее состояние побеждает. */
  const job = useRef<(() => void) | null>(null);
  const raf = useRef<number | null>(null);
  const flush = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    const j = job.current;
    job.current = null;
    j?.();
  }, []);
  const frame = useCallback(
    (fn: () => void) => {
      job.current = fn;
      if (raf.current === null) raf.current = requestAnimationFrame(flush);
    },
    [flush],
  );
  useEffect(() => () => void (raf.current !== null && cancelAnimationFrame(raf.current)), []);
  /* Старые Safari: HTML-объекты в foreignObject без поправки рисуются мимо окон;
     новые рисуют верно, и поправка там сдвинула бы их второй раз (webkitFo.ts). */
  useEffect(() => {
    const svg = svgRef.current;
    return svg && nuzhnaPopravkaFo() && oshibkaFoEst() ? sleditZaFo(svg) : undefined;
  }, [svgRef]);

  /* Пока доска едет, дорогие эффекты (фактура кистей, размытие панелей) выключены: lab.css, [data-moving]. */
  const calm = useRef<number | null>(null);
  const moving = useCallback(() => {
    const root = wrap.current?.closest<HTMLElement>('.lab-main');
    if (!root) return;
    if (calm.current !== null) window.clearTimeout(calm.current);
    else root.dataset.moving = '1';
    calm.current = window.setTimeout(() => {
      calm.current = null;
      delete root.dataset.moving;
      // Движение остановилось — холст перерисовывается резким на новом месте
      if (live.current) {
        const v = live.current;
        const dpr = window.devicePixelRatio || 1;
        live.current = null;
        if (svgRef.current) svgRef.current.style.transform = '';
        if (cacheEl.current) cacheEl.current.style.transform = '';
        store.setViewport({ ...v, x: Math.round(v.x * dpr) / dpr, y: Math.round(v.y * dpr) / dpr });
      }
    }, 160);
  }, [store, svgRef]);
  /*
   * Сдвиг и масштаб доски без перерисовки. Холст нарисован с запасом за
   * краями экрана (viewMargin); пока доска едет, двигается и растягивается
   * уже готовая картинка — CSS-преобразованием, это делает видеокарта.
   * Перерисовка (запись вида в стор) — когда запас кончился, картинка
   * растянута больше чем в полтора раза или движение остановилось.
   */
  const live = useRef<Viewport | null>(null);
  const commit = useCallback(
    (v0: Viewport) => {
      // Сдвиг — по целым пикселям устройства (палец отдаёт дробные): тогда кэш линий переносит готовую
      // картинку, а не перерисовывает все линии; на глаз это меньше половины пикселя
      const dpr = window.devicePixelRatio || 1;
      const v = { ...v0, x: Math.round(v0.x * dpr) / dpr, y: Math.round(v0.y * dpr) / dpr };
      live.current = null;
      if (svgRef.current) svgRef.current.style.transform = '';
      if (cacheEl.current) cacheEl.current.style.transform = '';
      store.setViewport(v);
    },
    [store, svgRef],
  );
  const settleView = useCallback(() => {
    if (live.current) commit(live.current);
  }, [commit]);
  const curVp = useCallback(() => live.current ?? store.getState().board.viewport, [store]);
  const applyLive = useCallback(
    (v: Viewport) => {
      const s = store.getState();
      const c = s.board.viewport;
      const { w, h } = s.screen;
      const M = viewMargin(s.screen);
      const k = v.zoom / c.zoom;
      // Где на экране окажутся края нарисованного холста
      const x0 = k * (-M - c.x) + v.x;
      const y0 = k * (-M - c.y) + v.y;
      const x1 = k * (w + M - c.x) + v.x;
      const y1 = k * (h + M - c.y) + v.y;
      const svg = svgRef.current;
      if (!svg || k > 1.5 || k < 0.5 || x0 > 0 || y0 > 0 || x1 < w || y1 < h) {
        commit(v);
        return;
      }
      live.current = v;
      const tr = `translate(${M - k * (M + c.x) + v.x}px, ${M - k * (M + c.y) + v.y}px) scale(${k})`;
      svg.style.transform = tr;
      if (cacheEl.current) cacheEl.current.style.transform = tr;
    },
    [store, svgRef, commit],
  );
  const view = useCallback(
    (v: Viewport) => {
      moving();
      frame(() => applyLive(v));
    },
    [frame, moving, applyLive],
  );
  /** Закончить движение вида: выполнить отложенное и перерисовать холст на новом месте. */
  const settle = useCallback(() => {
    flush();
    settleView();
  }, [flush, settleView]);

  /* Растровый кэш линий: следит за стором сам, без React */
  useEffect(() => {
    if (!cacheEl.current) return;
    const cache = new StrokeCache(cacheEl.current, store, viewMargin);
    cache.sync();
    const off = store.subscribe(() => cache.sync());
    return () => void off();
  }, [store]);

  /* Размер холста */
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      rect.current = null;
      store.setScreen(el.clientWidth, el.clientHeight);
    });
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

  /* Apple Pencil в Safari: без отмены касаний пера iPadOS забирает часть штрихов себе —
     «Рукописный ввод» (Scribble) и двойное касание для зума. Тогда линии пишутся через раз,
     а следующая — только после паузы в пару секунд. Отменяем только касания стилуса и только
     на самой доске: кнопки, поля ввода и 3D-объекты получают перо как обычно (иначе нет click). Пальцы не трогаем —
     их щипок и прокрутку ведёт доска сама. */
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const own = (t: EventTarget | null) =>
      !(t instanceof Element && t.closest('input, textarea, select, button, a[href], label, [role="button"], [contenteditable="true"]')) &&
      // Живые объекты получают перо сами; 3D-тело (data-ink) — поверхность доски, его касания тоже наши
      !(t instanceof Element && t.closest('[data-html]') && !t.closest('[data-ink]'));
    const onTouch = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if ((t as Touch & { touchType?: string }).touchType === 'stylus' && own(e.target)) {
          if (e.cancelable) e.preventDefault();
          return;
        }
      }
    };
    const opts = { passive: false } as const;
    for (const type of ['touchstart', 'touchmove', 'touchend'] as const) el.addEventListener(type, onTouch, opts);
    return () => {
      for (const type of ['touchstart', 'touchmove', 'touchend'] as const) el.removeEventListener(type, onTouch);
    };
  }, []);

  /* Колесо: зум к курсору; трекпад с shift/без ctrl — пан по deltaX. Не пассивный — нужен preventDefault. */
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      flush();
      const v = curVp();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (e.shiftKey && !e.ctrlKey) {
        view({ ...v, x: v.x - e.deltaY, y: v.y });
        return;
      }
      // Масштаб закреплён: колесо прокручивает доску, щипок трекпада (ctrl) ничего не делает
      if (store.zoomLocked) {
        if (!e.ctrlKey) view({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY });
        return;
      }
      const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      view(zoomAt(v, p, k));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [view, flush, curVp, store]);

  const toScreen = useCallback((e: { clientX: number; clientY: number }): P2 => {
    const r = (rect.current ??= wrap.current!.getBoundingClientRect());
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }, []);
  const toWorld = useCallback(
    (e: { clientX: number; clientY: number }) => screenToWorld(curVp(), toScreen(e)),
    [curVp, toScreen],
  );

  const clearLong = () => {
    if (longPress.current !== null) window.clearTimeout(longPress.current);
    longPress.current = null;
  };

  const hideRing = () => {
    if (ringEl.current) ringEl.current.style.display = 'none';
  };
  const showRing = (p: P2, r: number) => {
    const el = ringEl.current;
    if (!el) return;
    el.style.display = 'block';
    el.style.width = el.style.height = `${2 * r}px`;
    el.style.transform = `translate(${p.x - r}px, ${p.y - r}px)`;
  };

  /** Бросить жест без следа: недорисованный штрих не сохраняется, объекты возвращаются на место. */
  const dropGesture = () => {
    const g = gesture.current;
    gesture.current = null;
    store.setInking(false);
    job.current = null;
    clearLong();
    grabArm.current = null;
    setPreview(null);
    ink.current?.clear();
    hideRing();
    if (!g) return;
    if (g.kind === 'move') moveEnd(g, false);
    if (g.kind === 'draw') {
      if (g.hold !== null) window.clearTimeout(g.hold);
      store.live?.({ end: true });
    } else if (g.kind === 'erase') {
      // Касание вторым пальцем сразу после первого — это жест, а не стирание
      if (tap.current && performance.now() - tap.current.t < 300) store.cancelGesture();
      else store.endGesture();
    } else if (g.kind !== 'pan' && g.kind !== 'pinch' && g.kind !== 'marquee' && g.kind !== 'lasso' && g.kind !== 'line' && g.kind !== 'laser') store.cancelGesture();
  };

  /** Узлы переносимых объектов — или null, если быстрый путь не годится (построения по точкам, совместная работа). */
  const fastNodes = (g: Extract<Gesture, { kind: 'move' }>): FastMove | null => {
    const root = wrap.current;
    if (!root || store.live) return null;
    const nodes: [Element, Item][] = [];
    for (const [id, st] of g.starts) {
      const it = store.itemById(id);
      const node = root.querySelector(`[data-layer="items"] > [data-item="${CSS.escape(id)}"]`);
      if (st.rigid || !it || !node) return null;
      nodes.push([node, it]);
    }
    const main = root.closest<HTMLElement>('.lab-main');
    if (main) main.dataset.drag = '1';
    return { nodes, sel: root.querySelector('[data-ui="selection"]') };
  };
  const moveFrame = (g: Extract<Gesture, { kind: 'move' }>, dx0: number, dy0: number) => {
    const patches = new Map<string, Partial<Item>>();
    const single = g.starts.size === 1;
    // Направляющие: края и середины рамки прилипают к краям и серединам соседних объектов
    let dx = dx0;
    let dy = dy0;
    const st = store.getState();
    if (!st.board.settings.snap) {
      if (g.guides === undefined) g.guides = collectGuides(st.board.items, g.starts, st.board.viewport, st.screen);
      if (g.guides) {
        const hit = snapToGuides(g.guides, dx0, dy0, 6 / st.board.viewport.zoom);
        dx = hit.dx;
        dy = hit.dy;
        setPreview(hit.lines.length ? <GuideLines lines={hit.lines} zoom={st.board.viewport.zoom} /> : null);
      }
    }
    for (const [id, p] of g.starts) {
      let np = { x: p.x + dx, y: p.y + dy };
      if (single) np = store.snap(np);
      patches.set(id, np);
    }
    if (g.fast === undefined) g.fast = fastNodes(g);
    if (!g.fast) {
      store.updateItems(patches, false);
      return;
    }
    g.pending = patches;
    let shift: P2 = { x: dx, y: dy };
    for (const [node, it] of g.fast.nodes) {
      const np = patches.get(it.id) as P2;
      node.setAttribute('transform', itemTransform({ ...it, x: np.x, y: np.y }));
      if (single) shift = { x: np.x - it.x, y: np.y - it.y };
    }
    g.fast.sel?.setAttribute('transform', `translate(${shift.x} ${shift.y})`);
  };
  /** Конец быстрого переноса: записать новое место в стор (keep) или вернуть узлы на место. */
  const moveEnd = (g: Extract<Gesture, { kind: 'move' }>, keep: boolean) => {
    const f = g.fast;
    if (!f) return;
    g.fast = null;
    f.sel?.removeAttribute('transform');
    const main = wrap.current?.closest<HTMLElement>('.lab-main');
    if (main) delete main.dataset.drag;
    if (keep && g.pending) store.updateItems(g.pending, false);
    else for (const [node, it] of f.nodes) node.setAttribute('transform', itemTransform(it));
    g.pending = undefined;
  };

  const instrAt = (el: Element) => {
    const id = el.closest('[data-item]')?.getAttribute('data-item');
    const it = id ? store.itemById(id) : null;
    return it && TWIST.has(it.type) && !it.locked ? it.id : null;
  };

  /** Ластик вдоль отрезка a→b: штрихи — по настройке (частями или целиком), остальные рисунки — целиком. */
  const eraseStep = (client: P2, a: P2, b: P2) => {
    const s = store.getState();
    // «Точный» трогает только линии пера; «объектом» — ещё и отрезки, фигуры, картинки под ластиком
    if (s.eraser === 'object') {
      const el = document.elementFromPoint(client.x, client.y);
      if (el) eraseAt(store, el);
    }
    store.eraseCircle(a, b, s.eraserSize / s.board.viewport.zoom, s.eraser === 'object');
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) return;
    const target = e.target as Element;
    // Внутри HTML-объекта (3D, поля ввода) — только выделение, события — его.
    const htmlRoot = target.closest('[data-html]');
    const itemEl = target.closest('[data-item]');
    let itemId = itemEl?.getAttribute('data-item') ?? null;
    // Поверх 3D-тела (data-ink) перо и маркер пишут: касание — доске, как поверх картинки.
    // Палец по телу его крутит (tools/solid/Solid3D.tsx): на телефоне иначе фигуру не повернуть.
    if (htmlRoot && !(target.closest('[data-ink]') && INK_OVER.has(store.getState().mode) && e.pointerType !== 'touch')) {
      if (itemId && store.getState().mode === 'select' && !store.getState().selection.includes(itemId)) store.select([itemId]);
      return;
    }
    // Линии из растрового кэша в SVG нет — ищем под пальцем сами (ручки рамки и инструментов главнее)
    if (!target.closest('[data-sel], [data-handle]')) {
      const st = store.getState();
      const covers = coversIndex(st.board.items);
      const vpNow = curVp();
      const hit = strokeAt(st.board.items, screenToWorld(vpNow, toScreen(e)), 11 / vpNow.zoom, (it) => !st.selection.includes(it.id) && cacheable(it, covers));
      const under = itemId ? store.itemById(itemId) : undefined;
      if (hit && (!under || under.z < hit.z)) itemId = hit.id;
    }
    // Стилус главнее пальцев: ладонь, уже лежащая на экране, жест пера не ломает.
    if (e.pointerType === 'pen') {
      if (!penSeen.current) {
        penSeen.current = true;
        if (store.getState().fingerDraw) store.setFingerDraw(false);
      }
      if (pointers.current.size) {
        settle();
        dropGesture();
        pointers.current.clear();
      }
      tap.current = null;
      penId.current = e.pointerId;
    } else if (e.pointerType === 'touch' && penId.current !== null) return;

    // Второе касание посреди письма — ладонь или опора, а не щипок: штрих продолжается, вид не меняется.
    // Щипок — только если оба пальца легли почти вместе (первый ещё не успел повести линию).
    if (pointers.current.size === 1 && gesture.current && INK.has(gesture.current.kind)) {
      const d0 = down0.current;
      const first = [...pointers.current.values()][0]!;
      const late = !d0 || performance.now() - d0.t > PINCH_WINDOW || Math.hypot(first.x - d0.at.x, first.y - d0.at.y) > PINCH_SLOP;
      if (late) return;
    }

    settle();
    // Второй палец во время переноса: новое место объектов — в стор, дальше жест считает от него
    if (gesture.current?.kind === 'move') moveEnd(gesture.current, true);
    const s = store.getState();
    rect.current = null;
    try {
      wrap.current!.setPointerCapture(e.pointerId);
    } catch {
      /* указатель уже отпущен */
    }
    const scr = toScreen(e);
    pointers.current.set(e.pointerId, scr);
    const world = toWorld(e);

    if (e.pointerType === 'touch') {
      if (pointers.current.size === 1) tap.current = { t: performance.now(), n: 1, moved: false, starts: new Map([[e.pointerId, scr]]) };
      else if (tap.current) {
        tap.current.n = Math.max(tap.current.n, pointers.current.size);
        tap.current.starts.set(e.pointerId, scr);
      }
    } else tap.current = null;

    if (pointers.current.size === 1) {
      firstInstr.current = instrAt(target);
      down0.current = { t: performance.now(), at: scr };
    }
    if (pointers.current.size === 2) {
      clearLong();
      grabArm.current = null;
      const g0 = gesture.current;
      const ids = [...pointers.current.keys()] as [number, number];
      const a = pointers.current.get(ids[0])!;
      const b = pointers.current.get(ids[1])!;
      // Оба пальца на выделенном — двигаем, вращаем и масштабируем его, а не доску.
      if (g0?.kind === 'move' && !s.readOnly && s.mode === 'select') {
        const sel = s.selection.map((id) => store.itemById(id)).filter((i): i is Item => !!i && !i.locked);
        const r = unionRect(sel.map(itemBounds));
        const pad = 32 / s.board.viewport.zoom;
        const items = collect(store, s.selection);
        if (r && items.size && world.x > r.x - pad && world.x < r.x + r.w + pad && world.y > r.y - pad && world.y < r.y + r.h + pad) {
          const wa = screenToWorld(s.board.viewport, a);
          const wb = screenToWorld(s.board.viewport, b);
          const ang = Math.atan2(wb.y - wa.y, wb.x - wa.x);
          let kMin = 0;
          let kMax = Infinity;
          let free = 0;
          for (const o of items.values()) {
            if (o.rigid) continue;
            free++;
            kMin = Math.max(kMin, 0.1 / o.scale);
            kMax = Math.min(kMax, 12 / o.scale);
          }
          gesture.current = { kind: 'xform', ids, mid: mid(wa, wb), dist: Math.hypot(wb.x - wa.x, wb.y - wa.y) || 1, prev: ang, turn: 0, items, kMin, kMax, single: free === 1, snapped: false };
          return;
        }
      }
      dropGesture();
      // Палец на линейке, угольнике или транспортире — крутим и двигаем инструмент, а не доску
      const tid = firstInstr.current ?? instrAt(target);
      const tool = tid ? store.itemById(tid) : null;
      if (tool && e.pointerType === 'touch' && !s.readOnly) {
        store.beginGesture();
        gesture.current = { kind: 'twist', id: tool.id, a0: Math.atan2(b.y - a.y, b.x - a.x), r0: tool.rotation, mid: mid(a, b), pos: { x: tool.x, y: tool.y } };
        return;
      }
      // «Назад» вернёт вид, каким он был до щипка
      store.pushView(s.board.viewport);
      gesture.current = { kind: 'pinch', vp: s.board.viewport, dist: Math.hypot(a.x - b.x, a.y - b.y), mid: mid(a, b) };
      return;
    }
    if (pointers.current.size > 2) return;

    const drawMode = s.mode === 'geo' || s.mode === 'fill' || s.mode === 'pen' || s.mode === 'marker' || s.mode === 'eraser' || s.mode === 'line' || s.mode === 'arrow' || s.mode === 'lasso' || s.mode === 'shape' || s.mode === 'compass';
    const palm = e.pointerType === 'touch' && !s.fingerDraw && drawMode;
    const panLike = space.current || e.button === 1 || s.mode === 'pan' || palm;
    if (panLike) {
      gesture.current = { kind: 'pan', vp: s.board.viewport, start: scr };
      return;
    }

    const handle = target.closest('[data-handle]')?.getAttribute('data-handle') ?? null;
    const sel = target.closest('[data-sel]')?.getAttribute('data-sel') ?? null;

    // Указка доску не меняет — работает и в режиме «только смотреть»
    if (s.mode === 'laser') {
      gesture.current = { kind: 'laser' };
      lasers.add(LASER_ME, world.x, world.y, LASER_COLOR);
      store.live?.({ cursor: world, laser: world });
      return;
    }

    if (s.readOnly) {
      if (itemId && handle) startHandle(itemId, handle, world);
      else gesture.current = { kind: 'pan', vp: s.board.viewport, start: scr };
      return;
    }

    // Боковые ручки: растяжение по одной оси — одного объекта (в его осях) или всего выделенного (по осям доски)
    if (sel === 'sx' || sel === 'sy' || sel === 'gsx' || sel === 'gsy') {
      const picked = s.selection.map((id) => store.itemById(id)).filter((i): i is Item => !!i && !i.locked);
      const group = sel.startsWith('g');
      const r = unionRect(picked.map(itemBounds));
      const one = picked[0];
      if (r && one) {
        const axis = sel.endsWith('x') ? 'x' : 'y';
        const tool = getTool(one.type);
        const b = tool?.bounds(one.props);
        // Центр рамки: у одного объекта — середина его габаритов в его же осях
        const c = group || !b ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : localToWorld(one, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
        const rot = group ? 0 : one.rotation;
        const u = alongAxis(world, c, rot, axis);
        if (Math.abs(u) > 1e-6) {
          store.beginGesture();
          gesture.current = { kind: 'stretch', axis, c, rot, d0: u, items: picked };
        }
      }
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

    // Удержание в режиме рисования «берёт» и двигает только чертёжный инструмент (линейку, угольник,
    // транспортир, циркуль): его поправляют, не бросая перо. Всё остальное — стрелки, надписи, фигуры,
    // картинки, написанное — под пером стоит на месте: поверх него пишут, и медленное начало штриха
    // не должно его сдвигать. Двигать объекты — режим «Выделение».
    if (itemId && !handle && s.mode !== 'select' && s.mode !== 'pan') {
      const held = store.itemById(itemId);
      if (held && !held.locked && held.type !== 'arc' && getTool(held.type)?.category === 'instruments') {
        grabArm.current = { id: itemId, at: world };
        lastWorld.current = world;
        longPress.current = window.setTimeout(() => {
          longPress.current = null;
          const arm = grabArm.current;
          grabArm.current = null;
          if (!arm || !pointers.current.size) return;
          // Начатый штрих или стирание бросаем: объект остаётся целым
          dropGesture();
          const now = store.itemById(arm.id);
          if (!now) return;
          store.select([arm.id]);
          store.beginGesture();
          gesture.current = { kind: 'move', start: lastWorld.current ?? arm.at, starts: collect(store, [arm.id]), moved: true };
          navigator.vibrate?.(12);
        }, 420);
      }
    }
    if (s.mode === 'eraser') {
      store.beginGesture();
      gesture.current = { kind: 'erase', last: world };
      eraseStep({ x: e.clientX, y: e.clientY }, world, world);
      showRing(scr, s.eraserSize);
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
      const found = findEdge(store, world);
      const edge = found?.edge ?? null;
      const p0 = edge ? projectClamp(world, edge) : world;
      const brush: Brush = s.mode === 'marker' ? 'highlighter' : s.brush;
      gesture.current = { kind: 'draw', pts: [[p0.x, p0.y, pressure(e)]], edge, edgeOwner: found?.owner, brush, shape: null, hold: null, still: p0, ptype: e.pointerType };
      if (inkEl.current) {
        ink.current ??= new LiveInk(inkEl.current);
        ink.current.begin({ brush, color: s.color, width: s.width, opacity: s.opacity, zoom: s.board.viewport.zoom, dash: s.dash });
        if (!edge) ink.current.add(scr, pressure(e));
      }
      return;
    }
    if (s.mode === 'compass') {
      // Циркуль: касание у окружности — вести дугу; в стороне — новая игла и раствор протяжкой
      const zoom = s.board.viewport.zoom;
      const tol = 14 / zoom;
      const c = s.board.items.find((i) => i.type === 'compass');
      if (c) {
        const r = Number(c.props.r) * c.scale;
        const d = Math.hypot(world.x - c.x, world.y - c.y);
        if (Math.abs(d - r) * zoom < 36) {
          const a = Math.atan2(world.y - c.y, world.x - c.x);
          store.beginGesture();
          store.updateItem(c.id, { props: { ...c.props, angle: a, sweep: 0, sweepFrom: a } }, false);
          gesture.current = { kind: 'compassSweep', id: c.id, prev: a, sweep: 0, from: a };
          return;
        }
      }
      const at = snapToAnchors(store.api, world, tol, c?.id);
      store.beginGesture();
      let id = c?.id;
      if (c) store.updateItem(c.id, { x: at.x, y: at.y, rotation: 0, scale: 1, props: { ...c.props, r: 1, angle: 0, sweep: 0 } }, false);
      else id = store.addItem({ type: 'compass', x: at.x, y: at.y, props: { r: 1, angle: 0, sweep: 0, sweepFrom: 0, spinOff: 0 } }, { select: false });
      gesture.current = { kind: 'compassSet', id: id!, c: at };
      return;
    }
    if (s.mode === 'shape') {
      const a = store.snap(world);
      gesture.current = { kind: 'shapeDrag', a, b: a, square: e.shiftKey };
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
      store.editNew(id);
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
        // Снять выделение с объекта из группы — значит снять со всей группы
        const grp = store.itemById(itemId)?.group;
        selection = selection.includes(itemId) ? selection.filter((x) => x !== itemId && (!grp || store.itemById(x)?.group !== grp)) : [...selection, itemId];
      } else if (!selection.includes(itemId)) selection = [itemId];
      store.select(selection);
      store.beginGesture();
      gesture.current = { kind: 'move', start: world, starts: collect(store, store.getState().selection), moved: false };
      return;
    }
    // Пустое место: мышь — рамка выделения; палец — сдвиг доски, а если задержать — рамка.
    store.select([]);
    store.setEditing(null);
    if (e.pointerType === 'touch') {
      gesture.current = { kind: 'pan', vp: s.board.viewport, start: scr };
      longPress.current = window.setTimeout(() => {
        longPress.current = null;
        if (gesture.current?.kind !== 'pan' || pointers.current.size !== 1 || tap.current?.moved) return;
        settle();
        gesture.current = { kind: 'marquee', start: world, cur: world };
        navigator.vibrate?.(10);
        setPreview(<circle cx={world.x} cy={world.y} r={16 / store.getState().board.viewport.zoom} className="lab-marquee" />);
      }, 450);
    } else gesture.current = { kind: 'marquee', start: world, cur: world };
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

  /** Два пальца на выделенном: перенос, поворот и масштаб вокруг точки между пальцами. */
  function applyXform(g: Extract<Gesture, { kind: 'xform' }>, a: P2, b: P2) {
    const vp = store.getState().board.viewport;
    const wa = screenToWorld(vp, a);
    const wb = screenToWorld(vp, b);
    const m = mid(wa, wb);
    const k = Math.max(g.kMin, Math.min(g.kMax, Math.hypot(wb.x - wa.x, wb.y - wa.y) / g.dist));
    // Поворот «прилипает» к 45°: у одного объекта — его итоговый угол, у группы — сам поворот
    let deg = (g.turn * 180) / Math.PI;
    const base = g.single ? [...g.items.values()].find((o) => !o.rigid)!.rotation : 0;
    const near = Math.round((base + deg) / 45) * 45;
    const snap = Math.abs(base + deg - near) < 5;
    if (snap) deg = near - base;
    if (snap && !g.snapped && Math.abs(deg) > 1) navigator.vibrate?.(8);
    g.snapped = snap;
    const th = (deg * Math.PI) / 180;
    const cs = Math.cos(th) * k;
    const sn = Math.sin(th) * k;
    const patches = new Map<string, Partial<Item>>();
    for (const [id, o] of g.items) {
      const dx = o.x - g.mid.x;
      const dy = o.y - g.mid.y;
      const pos = { x: m.x + dx * cs - dy * sn, y: m.y + dx * sn + dy * cs };
      patches.set(id, o.rigid ? pos : { ...pos, scale: o.scale * k, rotation: (((o.rotation + deg) % 360) + 360) % 360 });
    }
    store.updateItems(patches, false);
    const shown = Math.round((((base + deg) % 360) + 360) % 360);
    setPreview(
      Math.abs(deg) > 0.5 ? (
        <text x={m.x} y={m.y - 44 / vp.zoom} fontSize={15 / vp.zoom} textAnchor="middle" className="lab-angle-tip">
          {g.single ? `${shown}°` : `${deg > 0 ? '+' : ''}${Math.round(deg)}°`}
        </text>
      ) : null,
    );
  }

  const onPointerMove = (e: React.PointerEvent) => {
    // Курсор — отдельным событием, только если жест не шлёт его сам: иначе это событие съедало бы
    // окно рассылки (не чаще раза в 33 мс), и недорисованный штрих и указка до других не доходили
    const gk = gesture.current?.kind;
    if (store.live && e.pointerType !== 'touch' && gk !== 'draw' && gk !== 'laser') store.live({ cursor: toWorld(e) });
    if (!pointers.current.has(e.pointerId)) return;
    const scr = toScreen(e);
    pointers.current.set(e.pointerId, scr);
    const tp = tap.current;
    if (tp && !tp.moved) {
      const s0 = tp.starts.get(e.pointerId);
      if (s0 && Math.hypot(scr.x - s0.x, scr.y - s0.y) > 10) {
        tp.moved = true;
        clearLong();
      }
    }
    const world = toWorld(e);
    lastWorld.current = world;
    if (grabArm.current && Math.hypot(world.x - grabArm.current.at.x, world.y - grabArm.current.at.y) * store.getState().board.viewport.zoom > 6) {
      grabArm.current = null;
      clearLong();
    }
    const g = gesture.current;
    if (!g) return;
    if (!store.inking && INK.has(g.kind)) store.setInking(true);
    const shift = e.shiftKey;
    switch (g.kind) {
      case 'pinch': {
        const pts = [...pointers.current.values()];
        if (pts.length < 2) return;
        const [a, b] = pts as [P2, P2];
        const m = mid(a, b);
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        // Масштаб закреплён — двумя пальцами доска только едет
        const k = store.zoomLocked ? 1 : d / (g.dist || 1);
        view(zoomAt({ ...g.vp, x: g.vp.x + (m.x - g.mid.x), y: g.vp.y + (m.y - g.mid.y) }, m, k));
        return;
      }
      case 'pan':
        view({ ...g.vp, x: g.vp.x + scr.x - g.start.x, y: g.vp.y + scr.y - g.start.y });
        return;
      case 'twist': {
        const pts = [...pointers.current.values()];
        if (pts.length < 2) return;
        const [a, b] = pts as [P2, P2];
        frame(() => {
          const m = mid(a, b);
          const z = store.getState().board.viewport.zoom;
          let r = g.r0 + ((Math.atan2(b.y - a.y, b.x - a.x) - g.a0) * 180) / Math.PI;
          // Прилипание к круглым углам (каждые 15°) в пределах 2°
          const near = Math.round(r / 15) * 15;
          if (Math.abs(r - near) < 2) r = near;
          store.updateItem(g.id, { rotation: ((r % 360) + 360) % 360, x: g.pos.x + (m.x - g.mid.x) / z, y: g.pos.y + (m.y - g.mid.y) / z }, false);
        });
        return;
      }
      case 'xform': {
        const a = pointers.current.get(g.ids[0]);
        const b = pointers.current.get(g.ids[1]);
        if (!a || !b) return;
        // Угол копится по шагам — поворот больше пол-оборота не «перескакивает»
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        let d = ang - g.prev;
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        g.turn += d;
        g.prev = ang;
        frame(() => applyXform(g, a, b));
        return;
      }
      case 'move': {
        const dx = world.x - g.start.x;
        const dy = world.y - g.start.y;
        if (!g.moved && Math.hypot(dx, dy) * store.getState().board.viewport.zoom < 3) return;
        g.moved = true;
        frame(() => moveFrame(g, dx, dy));
        return;
      }
      case 'marquee':
        g.cur = world;
        frame(() => setPreview(<Marquee a={g.start} b={world} />));
        return;
      case 'handle':
        g.moved = true;
        frame(() => runHandle(g, 'move', world, shift));
        return;
      case 'rotate':
        frame(() => {
          const a = Math.atan2(world.y - g.center.y, world.x - g.center.x);
          let r = g.r0 + ((a - g.a0) * 180) / Math.PI;
          if (shift || store.getState().board.settings.snap) r = Math.round(r / 15) * 15;
          else {
            // Без привязки угол всё равно «прилипает» к 0°, 45°, 90°…
            const near = Math.round(r / 45) * 45;
            if (Math.abs(r - near) < 3) r = near;
          }
          store.updateItem(g.id, { rotation: ((r % 360) + 360) % 360 }, false);
        });
        return;
      case 'stretch':
        frame(() => {
          const k = Math.max(0.1, Math.min(10, Math.abs(alongAxis(world, g.c, g.rot, g.axis) / g.d0)));
          const a = (g.rot * Math.PI) / 180;
          const cs = Math.cos(a);
          const sn = Math.sin(a);
          const patches = new Map<string, Partial<Item>>();
          for (const it of g.items) {
            // Место объекта: его смещение от центра рамки вдоль оси растёт в k раз
            const dx = it.x - g.c.x;
            const dy = it.y - g.c.y;
            let lx = dx * cs + dy * sn;
            let ly = -dx * sn + dy * cs;
            if (g.axis === 'x') lx *= k;
            else ly *= k;
            const patch: Partial<Item> = { x: g.c.x + lx * cs - ly * sn, y: g.c.y + lx * sn + ly * cs };
            // Сам объект тянется, если его оси совпадают с осями рамки (повёрнут на 0°, 90°, 180°…)
            const turn = ((((it.rotation - g.rot) % 180) + 180) % 180);
            const own = turn < 1 || turn > 179 ? g.axis : Math.abs(turn - 90) < 1 ? (g.axis === 'x' ? 'y' : 'x') : null;
            const tool = getTool(it.type);
            if (own && tool?.stretch) patch.props = tool.stretch(it.props, own, k) as Record<string, unknown>;
            patches.set(it.id, patch);
          }
          // От начального состояния, а не от прошлого кадра: множитель не накапливается
          store.updateItems(new Map(g.items.map((it) => [it.id, { ...it, ...patches.get(it.id), props: { ...it.props, ...(patches.get(it.id)?.props ?? {}) } }])), false);
        });
        return;
      case 'scale':
        frame(() => {
          const d = Math.hypot(world.x - g.center.x, world.y - g.center.y);
          const sc = Math.max(0.1, Math.min(12, (g.s0 * d) / (g.d0 || 1)));
          store.updateItem(g.id, { scale: sc }, false);
        });
        return;
      case 'draw': {
        const evs = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
        const list = evs.length ? evs : [e.nativeEvent];
        if (g.shape?.kind === 'line') {
          // Выпрямленная линия: тянем её конец
          const sh: Shape = { kind: 'line', a: g.shape.a, b: world };
          g.shape = sh;
          frame(() => setPreview(<ShapePreview shape={sh} color={color} opacity={store.getState().opacity} width={g.lineWidth ?? width} brush={g.brush} dash={store.getState().dash} />));
          return;
        }
        if (g.shape) return;
        const vp = store.getState().board.viewport;
        for (const ce of list) {
          let p = toWorld(ce);
          if (g.edge) p = projectClamp(p, g.edge);
          const l = g.pts[g.pts.length - 1]!;
          // Точки ближе полупикселя экрана ничего не добавляют к линии
          if (Math.hypot(p.x - l[0], p.y - l[1]) * vp.zoom < 0.5) continue;
          const pr = pressure(ce);
          g.pts.push([p.x, p.y, pr]);
          if (!g.edge) ink.current?.add(toScreen(ce), pr);
        }
        if (g.edge) {
          const a = g.pts[0]!;
          const b = g.pts[g.pts.length - 1]!;
          ink.current?.line(worldToScreen(vp, { x: a[0], y: a[1] }), worldToScreen(vp, { x: b[0], y: b[1] }));
        }
        // Перо задержали на месте — выпрямить / распознать фигуру
        if (!g.edge && Math.hypot(world.x - g.still.x, world.y - g.still.y) * vp.zoom > 4) {
          g.still = world;
          if (g.hold !== null) window.clearTimeout(g.hold);
          g.hold = window.setTimeout(() => {
            // Пороги — в пикселях экрана и с допуском на дрожание мыши / пера / пальца
            const sh = recognize(g.pts.map(([x, y]) => ({ x, y })), { px: 1 / store.getState().board.viewport.zoom, pointerType: g.ptype });
            if (sh && gesture.current === g) {
              if (sh.kind === 'line') g.lineWidth = straightWidth(g.pts, g.brush, width, store.getState().dash);
              g.shape = sh;
              ink.current?.clear();
              setPreview(<ShapePreview shape={sh} color={color} opacity={store.getState().opacity} width={g.lineWidth ?? width} brush={g.brush} dash={store.getState().dash} />);
              navigator.vibrate?.(10);
            }
          }, 550);
        }
        if (store.live) {
          // Другим участникам — не больше ~160 точек, сколько бы ни было в штрихе
          const step = Math.ceil(g.pts.length / 160);
          store.live({ cursor: world, ink: { pts: step > 1 ? g.pts.filter((_, i) => i % step === 0) : g.pts, color, width, marker: g.brush === 'highlighter' } });
        }
        return;
      }
      case 'compassSet': {
        const zoom = store.getState().board.viewport.zoom;
        const p = snapToAnchors(store.api, world, 14 / zoom, g.id);
        const r = Math.hypot(p.x - g.c.x, p.y - g.c.y);
        const it = store.itemById(g.id);
        if (it) frame(() => store.updateItem(g.id, { props: { ...it.props, r: Math.max(1, r), angle: Math.atan2(p.y - g.c.y, p.x - g.c.x) } }, false));
        return;
      }
      case 'compassSweep': {
        const it = store.itemById(g.id);
        if (!it) return;
        const a = Math.atan2(world.y - it.y, world.x - it.x);
        let d = a - g.prev;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        g.prev = a;
        g.sweep = Math.max(-2 * Math.PI, Math.min(2 * Math.PI, g.sweep + d));
        const sweep = g.sweep;
        frame(() => store.updateItem(g.id, { props: { ...it.props, angle: a, sweep, sweepFrom: g.from } }, false));
        return;
      }
      case 'shapeDrag': {
        g.b = store.snap(world);
        g.square = e.shiftKey;
        const box = dragBox(g);
        const kind = store.getState().shapeKind;
        frame(() => setPreview(<ShapeDragPreview kind={kind} box={box} color={color} />));
        return;
      }
      case 'laser': {
        const evs = typeof e.nativeEvent.getCoalescedEvents === 'function' ? e.nativeEvent.getCoalescedEvents() : [];
        for (const ce of evs.length ? evs : [e.nativeEvent]) {
          const p = toWorld(ce);
          lasers.add(LASER_ME, p.x, p.y, LASER_COLOR);
        }
        store.live?.({ cursor: world, laser: world });
        return;
      }
      case 'line': {
        const b = (g.b = store.snap(world));
        frame(() => setPreview(<line x1={g.a.x} y1={g.a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" />));
        return;
      }
      case 'erase': {
        const client = { x: e.clientX, y: e.clientY };
        showRing(scr, store.getState().eraserSize);
        frame(() => {
          eraseStep(client, g.last, world);
          g.last = world;
        });
        return;
      }
      case 'lasso':
        g.pts.push(world);
        frame(() => setPreview(<polygon points={g.pts.map((q) => `${q.x},${q.y}`).join(' ')} className="lab-lasso" />));
        return;
      case 'group':
        frame(() => {
          const c = g.center;
          const patches = new Map<string, Partial<Item>>();
          if (g.op === 'scale') {
            const f = Math.max(0.1, Math.hypot(world.x - c.x, world.y - c.y) / (Math.hypot(g.start.x - c.x, g.start.y - c.y) || 1));
            for (const [id, o] of g.items) patches.set(id, { x: c.x + (o.x - c.x) * f, y: c.y + (o.y - c.y) * f, scale: Math.max(0.05, o.scale * f) });
          } else {
            let d = Math.atan2(world.y - c.y, world.x - c.x) - Math.atan2(g.start.y - c.y, g.start.x - c.x);
            if (shift) d = (Math.round((d * 180) / Math.PI / 15) * 15 * Math.PI) / 180;
            const cs = Math.cos(d);
            const sn = Math.sin(d);
            for (const [id, o] of g.items)
              patches.set(id, { x: c.x + (o.x - c.x) * cs - (o.y - c.y) * sn, y: c.y + (o.x - c.x) * sn + (o.y - c.y) * cs, rotation: (((o.rotation + (d * 180) / Math.PI) % 360) + 360) % 360 });
          }
          store.updateItems(patches, false);
        });
        return;
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    settle();
    pointers.current.delete(e.pointerId);
    if (penId.current === e.pointerId) penId.current = null;
    clearLong();
    grabArm.current = null;
    const g = gesture.current;
    if (g?.kind === 'pinch') {
      // Отпустили один палец — оставшийся продолжает сдвиг.
      const rest = [...pointers.current.values()][0];
      if (rest) {
        gesture.current = { kind: 'pan', vp: store.getState().board.viewport, start: rest };
        return;
      }
    }
    if (g?.kind === 'xform' || g?.kind === 'twist') {
      setPreview(null);
      store.endGesture();
      gesture.current = null;
      return;
    }
    if (pointers.current.size) return;
    gesture.current = null;
    // Конец записи: запомнить место («Вернуться к записи»), отложенный вид учителя — теперь
    if (g && INK.has(g.kind) && g.kind !== 'erase' && !store.getState().readOnly) store.markInk(toWorld(e));
    store.setInking(false);
    // Тап двумя пальцами — отменить, тремя — повторить
    const tp = tap.current;
    tap.current = null;
    if (tp && tp.n >= 2 && !tp.moved && performance.now() - tp.t < 350 && !store.getState().readOnly) {
      if (tp.n === 2) store.undo();
      else store.redo();
      return;
    }
    if (!g) return;
    const world = toWorld(e);
    switch (g.kind) {
      case 'move':
        moveEnd(g, true);
        setPreview(null);
        store.endGesture();
        break;
      case 'rotate':
      case 'scale':
      case 'stretch':
      case 'group':
        setPreview(null);
        store.endGesture();
        break;
      case 'erase':
        hideRing();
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
        // Линия вдоль линейки — и линейка убирается сама (одним шагом отмены вместе с линией)
        const ruler = g.edge && g.edgeOwner && store.itemById(g.edgeOwner)?.type === 'ruler' && g.pts.length > 1 ? g.edgeOwner : null;
        if (ruler) store.beginGesture();
        finishStroke(store, g.shape ? shapePoints(g.shape) : g.edge ? [g.pts[0]!, g.pts[g.pts.length - 1]!] : g.pts, g.brush, !!g.edge || !!g.shape, g.lineWidth);
        if (ruler) {
          store.removeItems([ruler]);
          store.endGesture();
        }
        ink.current?.clear();
        store.live?.({ end: true });
        break;
      }
      case 'compassSet': {
        const it = store.itemById(g.id);
        // Касание без протяжки — раствор не задан: циркуль не нужен
        if (it && Number(it.props.r) * store.getState().board.viewport.zoom < 6) store.removeItems([g.id]);
        store.endGesture();
        break;
      }
      case 'compassSweep': {
        const it = store.itemById(g.id);
        if (it && Math.abs(g.sweep) > 0.02) {
          const full = Math.abs(g.sweep) >= 2 * Math.PI - 0.05;
          const a0 = Math.min(g.from, g.from + g.sweep);
          const st = store.getState();
          store.addItem(
            { type: 'arc', x: it.x, y: it.y, z: it.z - 0.5, props: { r: Number(it.props.r) * it.scale, a0: full ? 0 : a0, a1: full ? 2 * Math.PI : a0 + Math.abs(g.sweep), color: st.color, width: st.width } },
            { select: false },
          );
        }
        if (it) store.updateItem(g.id, { props: { ...it.props, sweep: 0 } }, false);
        store.endGesture();
        break;
      }
      case 'shapeDrag': {
        setPreview(null);
        const st = store.getState();
        const zoom = st.board.viewport.zoom;
        const box = dragBox(g);
        // Тап без протяжки — фигура обычного размера там, где коснулись
        const tiny = box.w * zoom < 8 && box.h * zoom < 8;
        const tool = getTool(`shape:${st.shapeKind}`);
        if (tiny && tool?.create) tool.create(g.a, store.api);
        else {
          // Тонкая протяжка по одной оси — не «плоская» фигура, а хотя бы видимая
          const w = Math.max(box.w, 12 / zoom);
          const h = Math.max(box.h, 12 / zoom);
          store.addItem({ type: 'shape', x: box.x + box.w / 2, y: box.y + box.h / 2, props: { kind: st.shapeKind, w, h, color: st.color } }, { select: false });
        }
        // Нарисовали — сразу можно подвинуть, растянуть, залить
        const last = store.getState().board.items.at(-1);
        store.setMode('select');
        if (last) store.select([last.id]);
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

  /** Жест оборвала система (звонок, жест браузера): ничего недоделанного на доске не остаётся. */
  const onPointerCancel = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    dropGesture();
    pointers.current.clear();
    tap.current = null;
    penId.current = null;
    down0.current = null;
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
  // Холст шире экрана на запас с каждой стороны: при сдвиге доски края не пустеют
  const M = viewMargin(screen);
  return (
    <div
      ref={wrap}
      className="lab-canvas"
      data-mode={mode}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg
        ref={svgRef}
        className="lab-svg"
        role="img"
        aria-label="Холст лаборатории"
        data-readonly={readOnly || undefined}
        style={{ left: -M, top: -M, width: `calc(100% + ${2 * M}px)`, height: `calc(100% + ${2 * M}px)` }}
      >
        <Background kind={settings.background} size={bgSize} vp={{ ...vp, x: vp.x + M, y: vp.y + M }} />
        <g transform={`translate(${vp.x + M} ${vp.y + M}) scale(${vp.zoom})`}>
          <ItemsLayer />
          <SelectionLayer />
          <Peers />
          <GeoFirstMark />
          <RightAngles />
          <g pointerEvents="none">{preview}</g>
        </g>
      </svg>
      <canvas ref={cacheEl} className="lab-cache" aria-hidden="true" style={{ left: -M, top: -M, width: `calc(100% + ${2 * M}px)`, height: `calc(100% + ${2 * M}px)` }} />
      <canvas ref={inkEl} className="lab-ink" aria-hidden="true" />
      <LaserLayer />
      <div ref={ringEl} className="lab-eraser-cursor" aria-hidden="true" />
    </div>
  );
}

/** Рамка протяжки фигуры; с Shift — квадрат (круг, равносторонний вид). */
function dragBox(g: { a: P2; b: P2; square: boolean }) {
  let dx = g.b.x - g.a.x;
  let dy = g.b.y - g.a.y;
  if (g.square) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  return { x: Math.min(g.a.x, g.a.x + dx), y: Math.min(g.a.y, g.a.y + dy), w: Math.abs(dx), h: Math.abs(dy) };
}

function ShapeDragPreview({ kind, box, color }: { kind: ShapeKind; box: { x: number; y: number; w: number; h: number }; color: string }) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const pts = shapeVertices({ kind, w: box.w, h: box.h, k: kind === 'trapezoid' ? 0.45 : kind === 'kite' ? 0.3 : 0.4 });
  return <polygon points={pts.map((p) => `${cx + p.x},${cy + p.y}`).join(' ')} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeDasharray="6 4" />;
}

/** Своя указка — красная; у участников — цвет их курсора. */
const LASER_COLOR = LC.red;

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}
export { isTyping };

const Peers = memo(PeersLayer);

/** Координата точки вдоль оси рамки, повёрнутой на rot градусов вокруг c. */
function alongAxis(p: P2, c: P2, rot: number, axis: 'x' | 'y'): number {
  const a = (rot * Math.PI) / 180;
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return axis === 'x' ? dx * Math.cos(a) + dy * Math.sin(a) : -dx * Math.sin(a) + dy * Math.cos(a);
}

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
function findEdge(store: LabStore, p: P2): { edge: [P2, P2]; owner: string } | null {
  const zoom = store.getState().board.viewport.zoom;
  const tol = 14 / zoom;
  let best: { edge: [P2, P2]; owner: string } | null = null;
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
        best = { edge: [wa, wb], owner: it.id };
      }
    }
  }
  return best;
}

/** Ластик объектов: рисунок, отрезок или картинка под ластиком убираются целиком (штрихи — в store.eraseCircle). */
function eraseAt(store: LabStore, el: Element) {
  const id = el.closest('[data-item]')?.getAttribute('data-item');
  if (!id) return;
  const it = store.itemById(id);
  if (it && it.type !== 'stroke' && getTool(it.type)?.erasable && !it.locked) store.removeItems([id]);
}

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

function finishStroke(store: LabStore, raw: SP[], brush: Brush, straight: boolean, lineWidth?: number) {
  const s = store.getState();
  const unit = 1 / s.board.viewport.zoom;
  let pts = straight ? raw : settle(thin(raw, 1.5 * unit), unit);
  if (!pts.length) return;
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const p of pts) {
    x1 = Math.min(x1, p[0]);
    y1 = Math.min(y1, p[1]);
    x2 = Math.max(x2, p[0]);
    y2 = Math.max(y2, p[1]);
  }
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  pts = pts.map((p) => [round1(p[0] - cx), round1(p[1] - cy), Math.round(p[2] * 100) / 100]);
  store.addItem(
    {
      type: 'stroke',
      x: cx,
      y: cy,
      props: { points: pts, color: s.color, width: lineWidth ?? s.width, marker: false, brush, opacity: s.opacity, ...(s.dash !== 'solid' ? { dash: s.dash } : {}) },
    },
    { select: false },
  );
}
const round1 = (x: number) => Math.round(x * 10) / 10;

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

function ShapePreview({ shape, color, width, brush, dash, opacity }: { shape: Shape; opacity: number; color: string; width: number; brush: Brush; dash?: StrokeDash }) {
  const pts = shapePoints(shape);
  return <g opacity={opacity}>{pts.length === 2 && brush !== 'highlighter' ? (
    <line x1={pts[0]![0]} y1={pts[0]![1]} x2={pts[1]![0]} y2={pts[1]![1]} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashArrayOf(dash, width)} />
  ) : (
    <StrokeArt pts={pts} color={color} width={width} brush={brush} dash={dash} />
  )}</g>;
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

/** Запас холста за каждым краем экрана, px: четверть большей стороны. */
export const viewMargin = (screen: { w: number; h: number }) => Math.round(Math.max(screen.w, screen.h) / 4);

/**
 * Видимая область в мировых координатах с запасом, округлённая до
 * четверти экрана: штрихи за её пределами на холст не выводятся, а
 * список пересобирается только при переходе через границу четверти.
 */
function viewCell(s: { board: { viewport: Viewport }; screen: { w: number; h: number } }): string {
  const v = s.board.viewport;
  const step = Math.max(s.screen.w, s.screen.h) / zoomStep(v.zoom) / 4 || 1;
  // Вместе с запасом холста за краями экрана (viewMargin)
  const M = viewMargin(s.screen);
  const x0 = Math.floor((-v.x - M) / v.zoom / step);
  const y0 = Math.floor((-v.y - M) / v.zoom / step);
  const x1 = Math.ceil((s.screen.w + M - v.x) / v.zoom / step);
  const y1 = Math.ceil((s.screen.h + M - v.y) / v.zoom / step);
  return `${x0 * step} ${y0 * step} ${(x1 - x0) * step} ${(y1 - y0) * step}`;
}

const ItemsLayer = memo(function ItemsLayer() {
  const items = useLab((s) => s.board.items);
  const selection = useLab((s) => s.selection);
  const zoom = useLab((s) => zoomStep(s.board.viewport.zoom));
  const settings = useLab((s) => s.board.settings);
  const all = useLab((s) => s.renderAll);
  const cell = useLab(viewCell);
  const sorted = useMemo(() => sortByZ(items), [items]);
  const sel = useMemo(() => new Set(selection), [selection]);
  const covers = coversIndex(items);
  const box = useMemo<Rect>(() => {
    const [x, y, w, h] = cell.split(' ').map(Number) as [number, number, number, number];
    return { x, y, w, h };
  }, [cell]);
  return (
    <g data-layer="items">
      {sorted.map((it) =>
        // Штрих в SVG — только если его нет в растровом кэше (выделен, под фигурой, текстовыделитель, экспорт) и он у экрана
        it.type !== 'stroke' || all || sel.has(it.id) || (!cacheable(it, covers) && rectsIntersect(box, itemBounds(it))) ? (
          <ItemView key={it.id} item={it} selected={sel.has(it.id)} zoom={zoom} settings={settings} />
        ) : null,
      )}
    </g>
  );
});

type ItemViewProps = { item: Item; selected: boolean; zoom: number; settings: BoardSettings };

const ItemView = memo(
  function ItemView({ item, selected, zoom, settings }: ItemViewProps) {
    const store = useStore();
    const tool = getTool(item.type);
    if (!tool) return null;
    const update = (patch: Record<string, unknown>, commit = true) => store.updateProps(item.id, patch, commit);
    return (
      <g data-item={item.id} transform={itemTransform(item)} className={tool.erasable ? 'lab-item lab-item--draw' : 'lab-item'}>
        {tool.render({ item, props: item.props, selected, zoom, settings, update, api: store.api })}
      </g>
    );
  },
  // Штрих не зависит ни от масштаба, ни от настроек доски: при смене ступени зума тысячи штрихов не перерисовываются
  (a, b) => a.item === b.item && a.selected === b.selected && (a.item.type === 'stroke' || (a.zoom === b.zoom && a.settings === b.settings)),
);

/** Ручка рамки: видимая часть маленькая, зона касания — до 44 px. */
function SelHandle({ kind, x, y, k, hit, shape, title }: { kind: string; x: number; y: number; k: number; hit: number; shape: 'round' | 'square' | 'bar'; title: string }) {
  return (
    <g data-sel={kind} className={shape === 'square' ? 'lab-sel-h lab-sel-h--scale' : shape === 'bar' ? `lab-sel-h lab-sel-h--${kind.endsWith('x') ? 'ew' : 'ns'}` : 'lab-sel-h'}>
      <circle cx={x} cy={y} r={hit * k} fill="transparent" stroke="none" />
      {shape === 'round' ? (
        <circle className="lab-sel-handle" cx={x} cy={y} r={8 * k} strokeWidth={1.5 * k} />
      ) : shape === 'bar' ? (
        // Боковая ручка — «таблетка» вдоль стороны: тянет только по одной оси
        <rect
          className="lab-sel-handle"
          x={x - (kind.endsWith('x') ? 3.5 : 9) * k}
          y={y - (kind.endsWith('x') ? 9 : 3.5) * k}
          width={(kind.endsWith('x') ? 7 : 18) * k}
          height={(kind.endsWith('x') ? 18 : 7) * k}
          rx={3.5 * k}
          strokeWidth={1.5 * k}
        />
      ) : (
        <rect className="lab-sel-handle" x={x - 6.5 * k} y={y - 6.5 * k} width={13 * k} height={13 * k} rx={3 * k} strokeWidth={1.5 * k} />
      )}
      <title>{title}</title>
    </g>
  );
}

const SelectionLayer = memo(function SelectionLayer() {
  const selection = useLab((s) => s.selection);
  const items = useLab((s) => s.board.items);
  const zoom = useLab((s) => s.board.viewport.zoom);
  const readOnly = useLab((s) => s.readOnly);
  const store = useStore();
  if (readOnly || !selection.length) return null;
  const k = 1 / zoom;
  // items — подписка: рамка едет вместе с объектами; сами объекты берём по указателю
  void items;
  const picked = selection.map((id) => store.itemById(id)).filter((i): i is Item => !!i);
  const many = picked.length > 1 ? unionRect(picked.filter((i) => !i.locked).map(itemBounds)) : null;
  return (
    <g data-ui="selection">
      {many && (
        <g>
          <rect x={many.x - 8 * k} y={many.y - 8 * k} width={many.w + 16 * k} height={many.h + 16 * k} className="lab-sel" strokeWidth={1.5 * k} strokeDasharray={`${6 * k} ${4 * k}`} pointerEvents="none" />
          <line x1={many.x + many.w / 2} y1={many.y - 8 * k} x2={many.x + many.w / 2} y2={many.y - 34 * k} className="lab-sel" strokeWidth={1.5 * k} pointerEvents="none" />
          <SelHandle kind="grotate" shape="round" x={many.x + many.w / 2} y={many.y - 34 * k} k={k} hit={22} title="Повернуть всё выделенное" />
          {(
            [
              [many.x - 8 * k, many.y - 8 * k],
              [many.x + many.w + 8 * k, many.y - 8 * k],
              [many.x - 8 * k, many.y + many.h + 8 * k],
              [many.x + many.w + 8 * k, many.y + many.h + 8 * k],
            ] as const
          ).map(([x, y], i) => (
            <SelHandle key={i} kind="gscale" shape="square" x={x} y={y} k={k} hit={Math.max(12, Math.min(22, (Math.min(many.w, many.h) * zoom) / 3))} title="Масштаб всего выделенного" />
          ))}
          {picked.some((i) => !i.locked && getTool(i.type)?.stretch) && (
            <>
              <SelHandle kind="gsx" shape="bar" x={many.x + many.w + 8 * k} y={many.y + many.h / 2} k={k} hit={Math.max(12, Math.min(22, (many.h * zoom) / 4))} title="Растянуть по ширине" />
              <SelHandle kind="gsy" shape="bar" x={many.x + many.w / 2} y={many.y + many.h + 8 * k} k={k} hit={Math.max(12, Math.min(22, (many.w * zoom) / 4))} title="Растянуть по высоте" />
            </>
          )}
        </g>
      )}
      {picked.map((it) => {
        const tool = getTool(it.type);
        if (!tool) return null;
        const b = tool.bounds(it.props);
        const pad = 6 / it.scale / zoom;
        const single = picked.length === 1 && !it.locked;
        const sk = k / it.scale;
        // Маленький объект: зоны ручек не должны закрывать его самого
        const hit = Math.max(12, Math.min(22, (Math.min(b.w, b.h) * it.scale * zoom) / 3));
        return (
          <g key={it.id} transform={itemTransform(it)}>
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
                <line x1={0} y1={b.y - pad} x2={0} y2={b.y - pad - 28 * sk} className="lab-sel" strokeWidth={1.5 * sk} pointerEvents="none" />
                <SelHandle kind="rotate" shape="round" x={0} y={b.y - pad - 28 * sk} k={sk} hit={22} title="Повернуть" />
                {(
                  [
                    [b.x - pad, b.y - pad],
                    [b.x + b.w + pad, b.y - pad],
                    [b.x - pad, b.y + b.h + pad],
                    [b.x + b.w + pad, b.y + b.h + pad],
                  ] as const
                ).map(([x, y], i) => (
                  <SelHandle key={i} kind="scale" shape="square" x={x} y={y} k={sk} hit={hit} title="Масштаб" />
                ))}
                {tool.stretch && (
                  <>
                    <SelHandle kind="sx" shape="bar" x={b.x + b.w + pad} y={b.y + b.h / 2} k={sk} hit={Math.max(12, Math.min(22, (b.h * it.scale * zoom) / 4))} title="Растянуть по ширине" />
                    <SelHandle kind="sy" shape="bar" x={b.x + b.w / 2} y={b.y + b.h + pad} k={sk} hit={Math.max(12, Math.min(22, (b.w * it.scale * zoom) / 4))} title="Растянуть по высоте" />
                  </>
                )}
              </>
            )}
          </g>
        );
      })}
    </g>
  );
});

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

const GeoFirstMark = memo(function GeoFirstMark() {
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
});

/**
 * Прямой угол квадратиком — сам: два построения по точкам с общей
 * точкой, перпендикулярные (радиус в точку касания и касательная,
 * высота и основание…).
 */
const RightAngles = memo(function RightAngles() {
  const items = useLab((s) => s.board.items);
  const zoom = useLab((s) => zoomStep(s.board.viewport.zoom));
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
});

/* ── Направляющие при переносе ─────────────────────────────────────── */

interface Guides {
  /** Рамка переносимого в начале жеста. */
  box: { x: number; y: number; w: number; h: number };
  /** Края и середины соседних объектов (видимых на экране). */
  xs: number[];
  ys: number[];
  /** Видимая часть доски — по ней тянутся линии. */
  view: { x: number; y: number; w: number; h: number };
}

function collectGuides(items: readonly Item[], moving: Map<string, unknown>, vp: { x: number; y: number; zoom: number }, screen: { w: number; h: number }): Guides | null {
  const box = unionRect([...moving.keys()].map((id) => items.find((i) => i.id === id)).filter((i): i is Item => !!i).map(itemBounds));
  if (!box) return null;
  const view = { x: -vp.x / vp.zoom, y: -vp.y / vp.zoom, w: screen.w / vp.zoom, h: screen.h / vp.zoom };
  const xs: number[] = [];
  const ys: number[] = [];
  let n = 0;
  for (const it of items) {
    // Линии пера — не опора для выравнивания: их слишком много и края у них случайные
    if (moving.has(it.id) || it.type === 'stroke') continue;
    const r = itemBounds(it);
    if (!rectsIntersect(r, view)) continue;
    xs.push(r.x, r.x + r.w / 2, r.x + r.w);
    ys.push(r.y, r.y + r.h / 2, r.y + r.h);
    if (++n > 400) break;
  }
  return xs.length ? { box, xs, ys, view } : null;
}

type GuideLine = { axis: 'x' | 'y'; at: number; from: number; to: number };

/** Сдвиг с прилипанием: по каждой оси — ближайшая опора в пределах tol. */
function snapToGuides(g: Guides, dx: number, dy: number, tol: number): { dx: number; dy: number; lines: GuideLine[] } {
  const b = { x: g.box.x + dx, y: g.box.y + dy, w: g.box.w, h: g.box.h };
  const best = (mine: number[], all: number[]) => {
    let d = Infinity;
    let at = 0;
    for (const m of mine)
      for (const a of all) {
        const k = a - m;
        if (Math.abs(k) < Math.abs(d) && Math.abs(k) <= tol) {
          d = k;
          at = a;
        }
      }
    return Number.isFinite(d) ? { d, at } : null;
  };
  const sx = best([b.x, b.x + b.w / 2, b.x + b.w], g.xs);
  const sy = best([b.y, b.y + b.h / 2, b.y + b.h], g.ys);
  const lines: GuideLine[] = [];
  if (sx) lines.push({ axis: 'x', at: sx.at, from: g.view.y, to: g.view.y + g.view.h });
  if (sy) lines.push({ axis: 'y', at: sy.at, from: g.view.x, to: g.view.x + g.view.w });
  return { dx: dx + (sx?.d ?? 0), dy: dy + (sy?.d ?? 0), lines };
}

function GuideLines({ lines, zoom }: { lines: GuideLine[]; zoom: number }) {
  return (
    <g data-ui="guides" className="lab-guides">
      {lines.map((l, k) =>
        l.axis === 'x' ? (
          <line key={k} x1={l.at} x2={l.at} y1={l.from} y2={l.to} strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`} />
        ) : (
          <line key={k} y1={l.at} y2={l.at} x1={l.from} x2={l.to} strokeWidth={1 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`} />
        ),
      )}
    </g>
  );
}
