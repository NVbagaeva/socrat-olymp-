import { LC } from './colors';
import type { P2 } from '../math/vec';
import type { Brush, StrokeDash } from '../ui/strokes';
import type { ShapeKind } from '../tools/shapes/shape';

export type GeoTool = 'point' | 'segment' | 'ray' | 'line' | 'circle' | 'midpoint' | 'angle' | 'perp' | 'par';
import { deriveItems, emptyBoard, maxZ, minZ, migrateItem } from './board';
import { applyStep, diffBoards, History } from './history';
import { newId } from './ids';
import { addPage, pageId, pageList, patchPage, removePage, showPage } from './pages';
import { getTool } from './registry';
import { itemBounds, rectsIntersect } from './transform';
import { track } from './analytics';
import type { Board, Item, ToolApi, Viewport } from './types';

/** Ластик: «точный» стирает часть штриха, «объектом» — штрих или рисунок целиком. */
export type EraserKind = 'precise' | 'object';
/** Край холста, к которому прилипла панель рисования. */
export type DockSide = 'bottom' | 'top' | 'left' | 'right';
export const ERASER_SIZES = [6, 10, 16, 26, 40];
type ToolPref = { width: number; opacity: number; dash?: StrokeDash };
const DASHES: readonly StrokeDash[] = ['solid', 'dashed', 'dotted', 'dashdot'];
const dashOf = (d: unknown): StrokeDash => (DASHES.includes(d as StrokeDash) ? (d as StrokeDash) : 'solid');

const PREFS_KEY = 'lab:prefs';
interface Prefs {
  tools?: Partial<Record<Brush, ToolPref>>;
  /** Цвет каждого инструмента (кисти — по виду, остальные — по режиму). */
  colors?: Record<string, string>;
  eraser?: EraserKind;
  eraserSize?: number;
  fingerDraw?: boolean;
  dock?: DockSide;
  dockMin?: boolean;
  zoomLock?: boolean;
}
function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Prefs;
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

export type Mode = 'select' | 'lasso' | 'fill' | 'geo' | 'pen' | 'marker' | 'eraser' | 'line' | 'arrow' | 'text' | 'formula' | 'pan' | 'laser' | 'shape' | 'compass';

/** Режимы со своим цветом; у пера — свой цвет у каждой кисти. Выделение, ластик, лазер своего цвета не хранят. */
const COLOR_MODES: ReadonlySet<Mode> = new Set(['line', 'arrow', 'text', 'formula', 'shape', 'fill', 'geo', 'compass']);
/** Чей цвет сейчас выбирают: кисть пера или режим. null — цвет ничей (выделение: перекрашивают объекты). */
function colorKey(s: { mode: Mode; brush: Brush }): string | null {
  if (s.mode === 'pen') return s.brush;
  if (s.mode === 'marker') return 'highlighter';
  return COLOR_MODES.has(s.mode) ? s.mode : null;
}
/** Цвета по умолчанию — как на iPad: перья и всё остальное чёрные, маркер жёлтый. */
const defaultColor = (key: string) => (key === 'highlighter' ? LC.yellow : LC.ink);
const isColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c);

export interface LabState {
  board: Board;
  selection: string[];
  mode: Mode;
  color: string;
  width: number;
  brush: Brush;
  /** Непрозрачность пера 0,1…1 (ползунок в окне толщины). */
  opacity: number;
  /** Вид линии пера: сплошная, пунктир, точки, штрихпунктир — свой у каждой кисти. */
  dash: StrokeDash;
  /** Толщина и прозрачность — свои у каждой кисти (width и opacity выше — у текущей). */
  tools: Partial<Record<Brush, ToolPref>>;
  eraser: EraserKind;
  /** Радиус ластика в px экрана. */
  eraserSize: number;
  /** Палец рисует (иначе — только двигает доску; выключается само при первом касании стилусом). */
  fingerDraw: boolean;
  dock: DockSide;
  /** Панель рисования свёрнута в кружок. */
  dockMin: boolean;
  /** Масштаб закреплён: щипок и колесо только двигают доску, масштаб — кнопками. */
  zoomLock: boolean;
  /** Масштаб закрепил учитель для всех в комнате (свой переключатель тогда не действует). */
  zoomLockHost: boolean;
  /** Где закончилась последняя своя запись (мир) и при каком масштабе — «Вернуться к записи». */
  lastInk: { x: number; y: number; zoom: number; page: string } | null;
  /** Есть куда вернуться кнопкой «Назад» (история вида). */
  canViewBack: boolean;
  /** Показать на холсте все объекты, в том числе за краем экрана (экспорт картинки). */
  renderAll: boolean;
  /** Инструмент построений (режим geo). */
  geo: GeoTool;
  /** Какую фигуру рисовать протяжкой (режим shape). */
  shapeKind: ShapeKind;
  /** Уже выбранные точки построения (отрезок — 2, угол — 3). */
  geoPts: string[];
  /** Последние выбранные цвета (палитра). */
  recent: string[];
  /** Свой цвет у каждого инструмента: ключ — кисть пера или режим. */
  colors: Record<string, string>;
  canUndo: boolean;
  canRedo: boolean;
  /** Режим урока: панели скрыты. */
  lesson: boolean;
  readOnly: boolean;
  /** Объект, у которого открыт редактор текста/формулы. */
  editing: string | null;
  /** Размер холста на экране. */
  screen: { w: number; h: number };
  toast: string | null;
  /** Время последнего автосохранения (для индикатора). */
  savedAt: number | null;
}

type Listener = () => void;

export class LabStore {
  private state: LabState;
  private listeners = new Set<Listener>();
  private history = new History(200);
  /** История отмены — своя у каждой страницы (id страницы → история). */
  private histories = new Map<string, History>();
  private clipboard: Item[] = [];
  /** Начало жеста: снимок для одного шага истории. */
  private gesture: Board | null = null;

  constructor(board: Board = emptyBoard(), readOnly = false) {
    const prefs = readPrefs();
    const tools = prefs.tools ?? {};
    this.state = {
      board,
      selection: [],
      mode: 'select',
      color: LC.ink,
      colors: prefs.colors && typeof prefs.colors === 'object' ? Object.fromEntries(Object.entries(prefs.colors).filter(([, c]) => isColor(c))) : {},
      width: tools.gel?.width ?? 3,
      brush: 'gel',
      opacity: tools.gel?.opacity ?? 1,
      dash: dashOf(tools.gel?.dash),
      tools,
      eraser: prefs.eraser === 'object' ? 'object' : 'precise',
      eraserSize: typeof prefs.eraserSize === 'number' ? prefs.eraserSize : 10,
      fingerDraw: prefs.fingerDraw !== false,
      dock: prefs.dock ?? 'bottom',
      dockMin: prefs.dockMin === true,
      zoomLock: prefs.zoomLock === true,
      zoomLockHost: false,
      lastInk: null,
      canViewBack: false,
      renderAll: false,
      geo: 'segment',
      shapeKind: 'rect',
      geoPts: [],
      recent: [],
      canUndo: false,
      canRedo: false,
      lesson: false,
      readOnly,
      editing: null,
      screen: { w: 800, h: 600 },
      toast: null,
      savedAt: null,
    };
  }

  getState = (): LabState => this.state;
  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  private set(patch: Partial<LabState>) {
    // Сменили инструмент — у него свой цвет: перо, маркер, линия и текст не красят друг друга
    if (('mode' in patch || 'brush' in patch) && !('color' in patch)) {
      const key = colorKey({ mode: patch.mode ?? this.state.mode, brush: patch.brush ?? this.state.brush });
      if (key) patch = { ...patch, color: this.colorOf(key) };
    }
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((l) => l());
  }

  private setBoard(board0: Board, record: boolean) {
    const items = deriveItems(board0.items);
    const board = items === board0.items ? board0 : { ...board0, items };
    if (record && !this.gesture) {
      const step = diffBoards(this.state.board, board);
      if (step) this.history.push(step);
    }
    this.set({ board, canUndo: this.history.canUndo, canRedo: this.history.canRedo });
  }

  private savePrefs() {
    const { tools, colors, eraser, eraserSize, fingerDraw, dock, dockMin, zoomLock } = this.state;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ tools, colors, eraser, eraserSize, fingerDraw, dock, dockMin, zoomLock } satisfies Prefs));
    } catch {
      /* нет хранилища — настройки живут до закрытия вкладки */
    }
  }

  /* ── Жесты: всё, что меняется за одно перетаскивание, — один шаг истории ── */
  beginGesture() {
    this.gesture = this.state.board;
  }
  endGesture() {
    const g = this.gesture;
    this.gesture = null;
    const step = g && g !== this.state.board ? diffBoards(g, this.state.board) : null;
    if (step) {
      this.history.push(step);
      this.set({ canUndo: true, canRedo: false });
    }
  }

  /** Жест оборвался (системный жест, второй палец): вернуть доску к началу жеста. */
  cancelGesture() {
    const g = this.gesture;
    this.gesture = null;
    if (g && g !== this.state.board) this.set({ board: { ...g, viewport: this.state.board.viewport } });
  }

  /** Отменить своё последнее действие. Чужие изменения (совместная работа) остаются на месте. */
  undo = () => {
    if (this.gesture) return;
    const step = this.history.undo();
    if (step) this.timeTravel(applyStep(this.state.board, step, true));
  };
  redo = () => {
    if (this.gesture) return;
    const step = this.history.redo();
    if (step) this.timeTravel(applyStep(this.state.board, step, false));
  };
  private timeTravel(b0: Board) {
    const items = deriveItems(b0.items);
    const b = items === b0.items ? b0 : { ...b0, items };
    this.set({ board: b, canUndo: this.history.canUndo, canRedo: this.history.canRedo, selection: this.alive(b) });
  }
  private alive(b: Board) {
    const ids = new Set(b.items.map((i) => i.id));
    return this.state.selection.filter((id) => ids.has(id));
  }

  /** Заменить доску целиком (открытие файла/ссылки) — история начинается заново. */
  loadBoard(board: Board) {
    this.history.clear();
    this.histories.clear();
    this.viewStack = [];
    this.set({ board, selection: [], canUndo: false, canRedo: false, editing: null, lastInk: null, canViewBack: false });
  }

  /* ── История между перезагрузками (только своя доска в браузере) ── */
  /** Строка JSON { page, title, data } — data склеена из готовых кусков (history.ts). */
  exportHistory(): string {
    return `{"page":${JSON.stringify(pageId(this.state.board))},"title":${JSON.stringify(this.state.board.title)},"data":${this.history.toJSONString()}}`;
  }
  importHistory(raw: unknown) {
    const r = raw as { page?: string; title?: string; data?: unknown } | null;
    // Другая страница или другая доска (сменили название, открыли файл) — не наша история
    if (!r || r.page !== pageId(this.state.board) || r.title !== this.state.board.title) return;
    const h = History.fromJSON(r.data);
    if (!h) return;
    this.history = h;
    this.set({ canUndo: h.canUndo, canRedo: h.canRedo });
  }

  /* ── Страницы ── */

  /** Перейти на страницу: у каждой своя история отмены. */
  goPage(id: string) {
    const b = this.state.board;
    if (this.gesture || id === pageId(b) || !pageList(b).some((p) => p.id === id)) return;
    this.swapHistory(pageId(b), id);
    // У страницы свой вид — «Назад» по виду с другой страницы не возвращает
    this.viewStack = [];
    this.set({ board: showPage(b, id), selection: [], editing: null, geoPts: [], canUndo: this.history.canUndo, canRedo: this.history.canRedo, canViewBack: false });
  }
  /** Новая страница после текущей — и переход на неё. */
  newPage(id?: string) {
    if (this.gesture) return;
    const b = this.state.board;
    const next = addPage(b, id);
    this.swapHistory(pageId(b), pageId(next));
    this.set({ board: next, selection: [], editing: null, geoPts: [], canUndo: this.history.canUndo, canRedo: this.history.canRedo });
    this.pageOp?.({ add: pageId(next), after: pageId(b) });
  }
  /** Убрать страницу (последнюю не убрать). */
  dropPage(id: string, remote = false) {
    if (this.gesture) return;
    const b = this.state.board;
    const next = removePage(b, id);
    if (next === b) return;
    this.histories.delete(id);
    if (pageId(next) !== pageId(b)) {
      if (id !== pageId(b)) this.swapHistory(pageId(b), pageId(next));
      else this.history = this.histories.get(pageId(next)) ?? new History(200);
    }
    this.set({ board: next, selection: pageId(next) === pageId(b) ? this.state.selection : [], editing: null, canUndo: this.history.canUndo, canRedo: this.history.canRedo });
    if (!remote) this.pageOp?.({ remove: id });
  }
  /** Доска от старожила (совместная работа): все страницы целиком; остаюсь на своей, если она есть. */
  loadRemote(title: string, pages: { id: string; items: Item[] }[]) {
    const b = this.state.board;
    const here = pages.find((p) => p.id === pageId(b)) ?? pages[0];
    if (!here) return;
    const list = pages.map((p) => ({ id: p.id, items: p.id === here.id ? [] : p.items, viewport: pageList(b).find((q) => q.id === p.id)?.viewport ?? b.viewport }));
    const board: Board = { ...b, title, page: here.id, items: here.items, pages: list.length > 1 ? list : undefined };
    if (here.id !== pageId(b)) this.swapHistory(pageId(b), here.id);
    this.set({ board, selection: this.alive(board), canUndo: this.history.canUndo, canRedo: this.history.canRedo });
  }
  /** Чужая новая страница (совместная работа): добавить, не уходя со своей. */
  remotePage(id: string, after: string) {
    const b = this.state.board;
    if (pageList(b).some((p) => p.id === id)) return;
    const added = addPage(b, id, after);
    // addPage переходит на новую — возвращаемся на свою
    this.set({ board: { ...showPage(added, pageId(b)), viewport: b.viewport } });
  }
  private swapHistory(from: string, to: string) {
    this.histories.set(from, this.history);
    this.history = this.histories.get(to) ?? new History(200);
  }
  /** Совместная работа: страницу добавили или убрали — разослать. */
  pageOp: ((op: { add?: string; after?: string; remove?: string }) => void) | null = null;

  /** Изменения от других участников: без шага истории, выделение у удалённых снимается. */
  applyRemote(upsert: Item[], remove: string[], title?: string, page?: string) {
    const b0 = this.state.board;
    if (page && page !== pageId(b0)) {
      // Страница, которая у меня сейчас не открыта: правим её запись; нет такой — заводим
      const b1 = pageList(b0).some((p) => p.id === page) ? b0 : { ...showPage(addPage(b0, page), pageId(b0)), viewport: b0.viewport };
      const del = new Set(remove);
      const byId = new Map(upsert.map((i) => [i.id, i]));
      this.set({
        board: {
          ...patchPage(b1, page, (list) => {
            const items = list.filter((i) => !del.has(i.id)).map((i) => byId.get(i.id) ?? i);
            const have = new Set(items.map((i) => i.id));
            for (const i of upsert) if (!have.has(i.id)) items.push(i);
            return items;
          }),
          ...(title !== undefined ? { title } : {}),
        },
      });
      return;
    }
    const del = new Set(remove);
    const byId = new Map(upsert.map((i) => [i.id, i]));
    const items = this.state.board.items.filter((i) => !del.has(i.id)).map((i) => byId.get(i.id) ?? i);
    const have = new Set(items.map((i) => i.id));
    for (const i of upsert) if (!have.has(i.id)) items.push(i);
    // Идёт свой жест (тащим объект, стираем): чужое изменение кладём и в его начало — иначе оно
    // попало бы в шаг истории как своё, и «Отменить» стёрла бы чужую линию
    if (this.gesture) {
      const base = this.gesture.items.filter((i) => !del.has(i.id)).map((i) => byId.get(i.id) ?? i);
      const there = new Set(base.map((i) => i.id));
      for (const i of upsert) if (!there.has(i.id)) base.push(i);
      this.gesture = { ...this.gesture, items: base };
    }
    this.set({
      board: { ...this.state.board, items, ...(title !== undefined ? { title } : {}) },
      selection: this.state.selection.filter((id) => !del.has(id)),
    });
  }

  /** Совместная работа: живые события (штрих в процессе, курсор) рассылает Collab. */
  live: ((m: { cursor?: P2; ink?: { pts: [number, number, number][]; color: string; width: number; marker: boolean }; laser?: P2; end?: boolean }) => void) | null = null;

  setLive(fn: LabStore['live']) {
    this.live = fn;
  }

  /** Очистить доску одним шагом истории — «Отменить» вернёт всё. */
  clearBoard() {
    if (!this.state.board.items.length) return;
    this.setBoard({ ...this.state.board, items: [] }, true);
    this.set({ selection: [], editing: null });
  }

  /** Миниатюра для «Моих досок»: не шаг истории. */
  setThumb(thumb: string | undefined) {
    this.set({ board: { ...this.state.board, thumb } });
  }
  setTitle(title: string) {
    this.setBoard({ ...this.state.board, title }, true);
  }
  setViewport(viewport: Viewport) {
    this.set({ board: { ...this.state.board, viewport } });
  }

  /* ── Масштаб и место письма ── */

  /** Масштаб закреплён — своим переключателем или учителем. */
  get zoomLocked() {
    return this.state.zoomLock || this.state.zoomLockHost;
  }
  setZoomLock(zoomLock: boolean) {
    this.set({ zoomLock });
    this.savePrefs();
  }
  setZoomLockHost(zoomLockHost: boolean) {
    if (zoomLockHost !== this.state.zoomLockHost) this.set({ zoomLockHost });
  }

  /**
   * Идёт штрих (перо, маркер, ластик, линия, фигура, циркуль). Пока он идёт,
   * вид доски снаружи (учитель ведёт) не меняется — ждёт конца штриха.
   */
  inking = false;
  private inkEnd = new Set<() => void>();
  setInking(v: boolean) {
    if (v === this.inking) return;
    this.inking = v;
    if (!v) this.inkEnd.forEach((f) => f());
  }
  onInkEnd(f: () => void) {
    this.inkEnd.add(f);
    return () => void this.inkEnd.delete(f);
  }
  /** Запомнить место последней своей записи. */
  markInk(at: P2) {
    const b = this.state.board;
    this.set({ lastInk: { x: at.x, y: at.y, zoom: b.viewport.zoom, page: pageId(b) } });
  }

  /** История вида: резкие перемены (щипок, «Показать всё», переход к записи) — «Назад» возвращает прежний. */
  private viewStack: Viewport[] = [];
  pushView(v: Viewport = this.state.board.viewport) {
    const top = this.viewStack[this.viewStack.length - 1];
    if (top && Math.abs(top.x - v.x) < 2 && Math.abs(top.y - v.y) < 2 && Math.abs(top.zoom / v.zoom - 1) < 0.02) return;
    this.viewStack.push(v);
    if (this.viewStack.length > 30) this.viewStack.shift();
    if (!this.state.canViewBack) this.set({ canViewBack: true });
  }
  /** Стрелкой: передаётся в onClick как есть. */
  viewBack = () => {
    const v = this.viewStack.pop();
    this.set({ canViewBack: this.viewStack.length > 0 });
    if (v) this.flyTo(v, false);
  };

  /** Плавно перевести вид (≈200 мс); без анимации при «уменьшить движение». */
  private flight: number | null = null;
  flyTo(to: Viewport, remember = true) {
    if (remember) this.pushView();
    if (this.flight !== null) cancelAnimationFrame(this.flight);
    this.flight = null;
    const from = this.state.board.viewport;
    let still = typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined';
    try {
      still ||= window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      /* нет matchMedia — без анимации не хуже */
    }
    if (still) {
      this.setViewport(to);
      return;
    }
    const t0 = performance.now();
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / 200);
      const e = 1 - (1 - t) ** 3;
      // Масштаб — по логарифму: приближение и отдаление выглядят одинаково ровно
      const zoom = from.zoom * (to.zoom / from.zoom) ** e;
      // Точка, которая должна оказаться в центре, движется прямо
      const { w, h } = this.state.screen;
      const c0 = { x: (w / 2 - from.x) / from.zoom, y: (h / 2 - from.y) / from.zoom };
      const c1 = { x: (w / 2 - to.x) / to.zoom, y: (h / 2 - to.y) / to.zoom };
      const cx = c0.x + (c1.x - c0.x) * e;
      const cy = c0.y + (c1.y - c0.y) * e;
      this.setViewport(t < 1 ? { zoom, x: w / 2 - cx * zoom, y: h / 2 - cy * zoom } : to);
      this.flight = t < 1 ? requestAnimationFrame(step) : null;
    };
    this.flight = requestAnimationFrame(step);
  }
  /** Вид, в котором место последней записи — в центре и с тем масштабом, что был при письме. */
  inkView(): Viewport | null {
    const l = this.state.lastInk;
    if (!l) return null;
    const { w, h } = this.state.screen;
    return { zoom: l.zoom, x: w / 2 - l.x * l.zoom, y: h / 2 - l.y * l.zoom };
  }
  goToInk() {
    const l = this.state.lastInk;
    const v = this.inkView();
    if (!l || !v) return;
    if (l.page !== pageId(this.state.board)) this.goPage(l.page);
    this.flyTo(v);
  }
  setSettings(patch: Partial<Board['settings']>) {
    this.setBoard({ ...this.state.board, settings: { ...this.state.board.settings, ...patch } }, true);
  }
  setMode(mode: Mode) {
    const was = this.state.mode;
    // «Текст» и «Формула» — разовые: запоминаем, чем рисовали до них
    if (mode === 'text' || mode === 'formula') this.drawBefore = was === 'pen' || was === 'marker' || was === 'eraser' || was === 'line' || was === 'arrow' ? { mode: was, brush: this.state.brush } : null;
    else this.drawBefore = null;
    this.backTo = null;
    this.set({ mode, editing: null, selection: mode === 'select' ? this.state.selection : [] });
  }
  private colorOf(key: string): string {
    const c = this.state.colors[key];
    return isColor(c) ? c : defaultColor(key);
  }
  /** Цвет — только текущему инструменту (и запоминается за ним); в «Выделении» — ничей. */
  setColor(color: string) {
    const key = colorKey(this.state);
    this.set({
      color,
      recent: [color, ...this.state.recent.filter((c) => c !== color)].slice(0, 8),
      ...(key ? { colors: { ...this.state.colors, [key]: color } } : {}),
    });
    if (key) this.savePrefs();
  }
  /** Фигура протяжкой: выбрать вид — и тянуть по холсту от угла до угла. */
  setShapeKind(shapeKind: ShapeKind) {
    this.set({ shapeKind, mode: 'shape', selection: [], editing: null });
  }
  setGeo(geo: GeoTool) {
    this.set({ geo, mode: 'geo', geoPts: [], selection: [] });
  }
  setGeoPts(geoPts: string[]) {
    this.set({ geoPts });
  }
  setBrush(brush: Brush) {
    const pref = this.state.tools[brush];
    this.set({ brush, mode: brush === 'highlighter' ? 'marker' : 'pen', selection: [], width: pref?.width ?? 3, opacity: pref?.opacity ?? 1, dash: dashOf(pref?.dash) });
  }
  /** Толщина и прозрачность запоминаются за текущей кистью. */
  private keepTool(patch: Partial<ToolPref>) {
    const { mode, brush, width, opacity, dash } = this.state;
    if (mode !== 'pen' && mode !== 'marker') return;
    const key: Brush = mode === 'marker' ? 'highlighter' : brush;
    this.set({ tools: { ...this.state.tools, [key]: { width, opacity, ...(dash !== 'solid' ? { dash } : {}), ...patch } } });
    this.savePrefs();
  }
  /** Пунктирное перо: вид линии запоминается за текущей кистью. */
  setDash(dash: StrokeDash) {
    this.set({ dash });
    this.keepTool({ dash });
  }
  setOpacity(opacity: number) {
    this.set({ opacity });
    this.keepTool({ opacity });
  }
  setWidth(width: number) {
    this.set({ width });
    this.keepTool({ width });
  }
  setEraser(eraser: EraserKind) {
    this.set({ eraser });
    this.savePrefs();
  }
  setEraserSize(eraserSize: number) {
    this.set({ eraserSize });
    this.savePrefs();
  }
  setFingerDraw(fingerDraw: boolean) {
    this.set({ fingerDraw });
    this.savePrefs();
  }
  setDock(dock: DockSide) {
    this.set({ dock });
    this.savePrefs();
  }
  setDockMin(dockMin: boolean) {
    this.set({ dockMin });
    this.savePrefs();
  }
  setRenderAll(renderAll: boolean) {
    this.set({ renderAll });
  }
  setReadOnly(readOnly: boolean) {
    this.set({ readOnly, selection: [], editing: null });
  }
  setLesson(lesson: boolean) {
    this.set({ lesson });
  }
  setScreen(w: number, h: number) {
    if (w !== this.state.screen.w || h !== this.state.screen.h) this.set({ screen: { w, h } });
  }
  /** Чем рисовали до «Текста» или «Формулы»: к этому инструменту доска вернётся, когда надпись дописана. */
  private drawBefore: { mode: Mode; brush: Brush } | null = null;
  private backTo: { mode: Mode; brush: Brush } | null = null;

  setEditing(id: string | null) {
    const back = id === null ? this.backTo : null;
    if (id === null) this.backTo = null;
    if (back) {
      // Надпись готова: снова тот же инструмент, что был до неё, и выделение снято — следующее
      // касание пишет поверх, а не двигает только что поставленную надпись
      this.set({ editing: null, selection: [] });
      if (back.mode === 'pen' || back.mode === 'marker') this.setBrush(back.mode === 'marker' ? 'highlighter' : back.brush);
      else this.setMode(back.mode);
      return;
    }
    this.set({ editing: id });
  }
  /** Новая надпись или формула: открыть её редактор. */
  editNew(id: string) {
    this.backTo = this.drawBefore;
    this.drawBefore = null;
    this.set({ mode: 'select', selection: [id], editing: id });
  }
  markSaved() {
    this.set({ savedAt: Date.now() });
  }
  toast(msg: string | null) {
    this.set({ toast: msg });
  }

  /** Выделить объекты; объект из группы тянет за собой всю группу. */
  select(ids: string[]) {
    this.set({ selection: this.withGroups(ids) });
  }
  private withGroups(ids: string[]): string[] {
    const groups = new Set<string>();
    for (const id of ids) {
      const g = this.itemById(id)?.group;
      if (g) groups.add(g);
    }
    if (!groups.size) return ids;
    const out = new Set(ids);
    for (const i of this.state.board.items) if (i.group && groups.has(i.group)) out.add(i.id);
    return [...out];
  }
  /** Сгруппировать выделенное (одним шагом отмены). */
  groupSelection() {
    const sel = this.selected();
    if (sel.length < 2) return;
    const group = 'g' + newId();
    this.updateItems(new Map(sel.map((i) => [i.id, { group }])));
    this.toast('Сгруппировано: двигается и выделяется вместе');
  }
  /** Разгруппировать выделенное. */
  ungroupSelection() {
    const sel = this.selected().filter((i) => i.group);
    if (!sel.length) return;
    this.updateItems(new Map(sel.map((i) => [i.id, { group: undefined }])));
  }

  /* ── Объекты ── */
  /** Указатель «id → объект» строится один раз на версию списка объектов. */
  private index: { of: Item[]; map: Map<string, Item> } | null = null;
  itemById(id: string): Item | undefined {
    const items = this.state.board.items;
    if (this.index?.of !== items) this.index = { of: items, map: new Map(items.map((i) => [i.id, i])) };
    return this.index.map.get(id);
  }

  /** Центр видимой области в мировых координатах. */
  viewCenter(): P2 {
    const { viewport: v } = this.state.board;
    const { w, h } = this.state.screen;
    return { x: (w / 2 - v.x) / v.zoom, y: (h / 2 - v.y) / v.zoom };
  }

  addItem(partial: Partial<Item> & { type: string }, opts: { select?: boolean } = {}): string {
    const tool = getTool(partial.type);
    if (!tool) return '';
    const c = this.viewCenter();
    const item: Item = {
      id: newId(),
      x: c.x,
      y: c.y,
      rotation: 0,
      scale: 1,
      z: maxZ(this.state.board.items) + 1,
      locked: false,
      v: tool.version,
      ...partial,
      props: { ...(tool.defaultProps() as object), ...(partial.props ?? {}) },
    } as Item;
    this.setBoard({ ...this.state.board, items: [...this.state.board.items, item] }, true);
    if (opts.select !== false) this.set({ selection: [item.id] });
    return item.id;
  }

  /** Циркуль-переключатель: включить режим циркуля; ещё раз — выключить и убрать циркуль со страницы. */
  toggleCompass() {
    if (this.state.mode === 'compass') {
      const have = this.state.board.items.filter((i) => i.type === 'compass').map((i) => i.id);
      if (have.length) this.removeItems(have);
      this.setMode('select');
      return;
    }
    this.setMode('compass');
  }

  /** Инструмент-переключатель (линейка): есть на странице — убрать, нет — поставить. Режим рисования не меняется. */
  toggleTool(type: string) {
    const have = this.state.board.items.filter((i) => i.type === type).map((i) => i.id);
    if (have.length) {
      this.removeItems(have);
      return;
    }
    const mode = this.state.mode;
    this.addTool(type);
    // Поставили линейку — перо остаётся в руке: сразу чертим вдоль неё
    if (mode !== 'select') this.set({ mode, selection: [] });
  }

  /** Добавить инструмент из панели (тап или перетаскивание). */
  addTool(type: string, at?: P2) {
    const tool = getTool(type);
    if (!tool) return;
    let p = at ?? this.viewCenter();
    if (!at) {
      // Тап по плитке: следующий объект — со сдвигом, а не стопкой в одной точке.
      const near = (q: P2) => this.state.board.items.some((i) => Math.abs(i.x - q.x) < 8 && Math.abs(i.y - q.y) < 8);
      for (let k = 0; k < 20 && near(p); k++) p = { x: p.x + 32, y: p.y + 32 };
    }
    const snapped = this.snap(p);
    if (tool.create) {
      this.beginGesture();
      tool.create(snapped, this.api);
      this.endGesture();
    } else this.addItem({ type, x: snapped.x, y: snapped.y });
    if (this.state.mode !== 'select') this.set({ mode: 'select' });
    track(`add_${tool.category}`);
  }

  updateItems(patches: Map<string, Partial<Item>>, record = true) {
    if (!patches.size) return;
    const items = this.state.board.items.map((i) => {
      const p = patches.get(i.id);
      return p ? { ...i, ...p, props: p.props ? { ...i.props, ...p.props } : i.props } : i;
    });
    this.setBoard({ ...this.state.board, items }, record);
  }
  updateItem(id: string, patch: Partial<Item>, record = true) {
    this.updateItems(new Map([[id, patch]]), record);
  }
  updateProps(id: string, props: Record<string, unknown>, record = true) {
    this.updateItem(id, { props } as Partial<Item>, record);
  }

  removeItems(ids: string[]) {
    const set = new Set(ids);
    const items = this.state.board.items.filter((i) => !set.has(i.id) || i.locked);
    if (items.length === this.state.board.items.length) return;
    this.setBoard({ ...this.state.board, items }, true);
    this.set({ selection: this.state.selection.filter((s) => !set.has(s)) });
  }

  deleteSelection = () => this.removeItems(this.state.selection);

  private selected(): Item[] {
    const set = new Set(this.state.selection);
    return this.state.board.items.filter((i) => set.has(i.id));
  }

  duplicate = () => {
    const src = this.selected();
    if (!src.length) return;
    this.pasteItems(src, 20);
  };
  copy = () => {
    this.clipboard = this.selected().map((i) => structuredClone(i));
    if (this.clipboard.length) {
      try {
        void navigator.clipboard?.writeText(JSON.stringify({ lab: 1, items: this.clipboard }));
      } catch {
        /* буфер ОС недоступен — хватит внутреннего */
      }
    }
  };
  paste = () => {
    if (this.clipboard.length) this.pasteItems(this.clipboard, 20);
  };
  pasteItems(src: readonly Item[], offset: number) {
    let z = maxZ(this.state.board.items);
    const copies = src
      .map((i) => migrateItem(structuredClone(i)))
      .filter((i): i is Item => i !== null)
      .map((i) => ({ ...i, id: newId(), x: i.x + offset, y: i.y + offset, z: ++z, locked: false }));
    // У копии — свои группы: иначе копия и оригинал выделялись бы вместе
    const regroup = new Map<string, string>();
    for (const c of copies) if (c.group) c.group = regroup.get(c.group) ?? (regroup.set(c.group, 'g' + newId()), regroup.get(c.group)!);
    this.setBoard({ ...this.state.board, items: [...this.state.board.items, ...copies] }, true);
    this.set({ selection: copies.map((c) => c.id) });
    this.clipboard = copies.map((c) => structuredClone(c));
  }

  nudge(dx: number, dy: number) {
    const m = new Map<string, Partial<Item>>();
    for (const i of this.selected()) if (!i.locked) m.set(i.id, { x: i.x + dx, y: i.y + dy });
    this.updateItems(m);
  }
  rotateSelection(deg: number) {
    const m = new Map<string, Partial<Item>>();
    for (const i of this.selected()) if (!i.locked) m.set(i.id, { rotation: (i.rotation + deg + 360) % 360 });
    this.updateItems(m);
  }
  /** Отразить: по горизонтали или (vertical) по вертикали — в осях самого объекта. */
  flipSelection(vertical = false) {
    const m = new Map<string, Partial<Item>>();
    for (const i of this.selected()) if (!i.locked) m.set(i.id, vertical ? { flip: !i.flip, rotation: (i.rotation + 180) % 360 } : { flip: !i.flip });
    this.updateItems(m);
  }
  toFront() {
    let z = maxZ(this.state.board.items);
    const m = new Map<string, Partial<Item>>();
    for (const i of this.selected()) m.set(i.id, { z: ++z });
    this.updateItems(m);
  }
  toBack() {
    let z = minZ(this.state.board.items);
    const m = new Map<string, Partial<Item>>();
    for (const i of this.selected()) m.set(i.id, { z: --z });
    this.updateItems(m);
  }
  toggleLock() {
    const sel = this.selected();
    const lock = !sel.every((i) => i.locked);
    const m = new Map<string, Partial<Item>>();
    for (const i of sel) m.set(i.id, { locked: lock });
    this.updateItems(m);
  }

  /**
   * Ластик: полоса радиуса r вдоль пути a→b. «Точный» убирает из
   * штрихов пера точки внутри полосы (штрих распадается на куски),
   * «объектом» (whole) — убирает задетый штрих целиком. Штрихи, чьи
   * габариты полосу не задевают, не перебираются по точкам.
   */
  eraseCircle(a: P2, b: P2, r: number, whole = false) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    const hit = (q: P2) => {
      const t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
      return Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y) <= r;
    };
    const band = { x: Math.min(a.x, b.x) - r, y: Math.min(a.y, b.y) - r, w: Math.abs(dx) + 2 * r, h: Math.abs(dy) + 2 * r };
    const items = this.state.board.items;
    let out: Item[] | null = null;
    for (let k = 0; k < items.length; k++) {
      const it = items[k]!;
      if (it.type !== 'stroke' || it.locked || !rectsIntersect(band, itemBounds(it))) {
        out?.push(it);
        continue;
      }
      const pts = (it.props as { points: [number, number, number][] }).points;
      const rad = (it.rotation * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const world = (p: [number, number, number]): P2 => {
        const x = (it.flip ? -p[0] : p[0]) * it.scale;
        const y = p[1] * it.scale;
        return { x: it.x + x * cos - y * sin, y: it.y + x * sin + y * cos };
      };
      const keep = pts.map((p) => !hit(world(p)));
      if (keep.every(Boolean)) {
        out?.push(it);
        continue;
      }
      out ??= items.slice(0, k);
      if (whole) continue;
      let run: [number, number, number][] = [];
      let first = true;
      const flush = () => {
        // Первый кусок сохраняет id штриха: меньше перестроек на холсте и в совместной работе
        if (run.length >= 2) out!.push({ ...it, id: first ? it.id : newId(), props: { ...it.props, points: run } });
        if (run.length >= 2) first = false;
        run = [];
      };
      pts.forEach((p, i) => (keep[i] ? run.push(p) : flush()));
      flush();
    }
    if (out) this.setBoard({ ...this.state.board, items: out }, true);
  }

  snap(p: P2): P2 {
    const s = this.state.board.settings;
    if (!s.snap) return p;
    return { x: Math.round(p.x / s.grid) * s.grid, y: Math.round(p.y / s.grid) * s.grid };
  }

  /** API для инструментов: им не нужен весь магазин. */
  readonly api: ToolApi = {
    addItem: (item) => this.addItem(item, { select: false }),
    updateItem: (id, patch) => this.updateItem(id, patch, !this.gesture),
    updateProps: (id, patch) => this.updateProps(id, patch, !this.gesture),
    removeItem: (id) => this.removeItems([id]),
    getItems: () => this.state.board.items,
    settings: () => this.state.board.settings,
    snap: (p) => this.snap(p),
    color: () => this.state.color,
    width: () => this.state.width,
    track,
    beginGesture: () => this.beginGesture(),
    endGesture: () => this.endGesture(),
    mode: () => this.state.mode,
  };
}
