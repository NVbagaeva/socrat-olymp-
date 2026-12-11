import type { ReactNode } from 'react';
import type { P2 } from '../math/vec';

export const SCHEMA_VERSION = 1;

/** 1 см на холсте (D8): клетка сетки — 0,5 см. */
export const CM = 40;

export type Background = 'plain' | 'grid' | 'dots' | 'iso';

export interface Viewport {
  /** Сдвиг: мировая точка (0,0) на экране в (x, y). */
  x: number;
  y: number;
  zoom: number;
}

export interface BoardSettings {
  background: Background;
  snap: boolean;
  /** Шаг сетки в px холста. */
  grid: number;
}

export interface Item<P = Record<string, unknown>> {
  id: string;
  type: string;
  x: number;
  y: number;
  /** Градусы, по часовой (экранные). */
  rotation: number;
  scale: number;
  /** Отражение по горизонтали. */
  flip?: boolean;
  z: number;
  locked: boolean;
  /** Группа: объекты с одним id группы выделяются и двигаются вместе. */
  group?: string;
  /** Версия props инструмента. */
  v: number;
  props: P;
}

export interface Board {
  schemaVersion: number;
  title: string;
  /** Объекты ТЕКУЩЕЙ страницы. */
  items: Item[];
  /** Вид ТЕКУЩЕЙ страницы. */
  viewport: Viewport;
  settings: BoardSettings;
  /** id текущей страницы (у доски в одну страницу — «p1»). */
  page?: string;
  /**
   * Все страницы по порядку (core/pages.ts); нет — страница одна. У текущей
   * объекты и вид живут в items и viewport самой доски, а её запись здесь
   * не обновляется (в ней пусто).
   */
  pages?: Page[];
  /** Миниатюра для «Моих досок» (JPEG, data-URL, несколько КБ): делается при сохранении. */
  thumb?: string;
}

export interface Page {
  id: string;
  items: Item[];
  viewport: Viewport;
}

export type CategoryId =
  | 'draw'
  | 'shapes'
  | 'instruments'
  | 'plane'
  | 'solid'
  | 'numbers'
  | 'fractions'
  | 'functions'
  | 'algebra'
  | 'probability'
  | 'stickers';

export interface Category {
  id: CategoryId;
  title: string;
  color: string;
  /** Категория ещё не готова — в панели помечена «Скоро». */
  soon?: boolean;
}

/** Действие в контекстной панели — декларативно, UI рисует сам. */
export type ContextAction<P> =
  | { kind: 'button'; label: string; icon?: string; run: (item: Item<P>, api: ToolApi) => Partial<P> | void }
  | { kind: 'toggle'; label: string; key: keyof P & string }
  | { kind: 'slider'; label: string; key: keyof P & string; min: number; max: number; step: number; format?: (v: number) => string }
  | { kind: 'number'; label: string; key: keyof P & string; min?: number; max?: number; step?: number }
  | {
      kind: 'select';
      label: string;
      key: keyof P & string;
      options: { value: string | number; label: string }[];
      /** Что меняет выбор, если мало поменять одно поле (по умолчанию — { [key]: value }). */
      pick?: (value: string | number, item: Item<P>) => Partial<P>;
    }
  | { kind: 'text'; label: string; key: keyof P & string; placeholder?: string; wide?: boolean }
  | { kind: 'info'; text: (item: Item<P>) => string };

/**
 * Режимы, в которых перо пишет поверх живых объектов с пометкой data-ink
 * (3D-тело): касание идёт доске, а не объекту. Вращают тело в «Выделении».
 */
export const INK_OVER: ReadonlySet<string> = new Set(['pen', 'marker', 'eraser', 'line', 'arrow', 'lasso', 'shape', 'compass']);

export interface ToolApi {
  addItem(item: Partial<Item> & { type: string }): string;
  updateItem(id: string, patch: Partial<Item>): void;
  updateProps(id: string, patch: Record<string, unknown>): void;
  removeItem(id: string): void;
  getItems(): readonly Item[];
  settings(): BoardSettings;
  /** Привязка мировой точки к сетке, если привязка включена. */
  snap(p: P2): P2;
  color(): string;
  width(): number;
  track(goal: string): void;
  /** Начать/закончить жест: всё между ними — один шаг истории. */
  beginGesture(): void;
  endGesture(): void;
  /** Текущий режим доски: 'select', 'pen', 'marker'… */
  mode(): string;
}

export interface RenderCtx<P> {
  item: Item<P>;
  props: P;
  selected: boolean;
  zoom: number;
  settings: BoardSettings;
  /** Изменить props без шага истории (для живых контролов внутри объекта). */
  update(patch: Partial<P>, commit?: boolean): void;
  api: ToolApi;
}

export interface HandleEvent<P> {
  item: Item<P>;
  handle: string;
  phase: 'start' | 'move' | 'end';
  /** Точка указателя в локальных координатах объекта. */
  local: P2;
  world: P2;
  /** Состояние объекта в начале перетаскивания. */
  start: Item<P>;
  startLocal: P2;
  api: ToolApi;
  shift: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- реестр хранит инструменты с разными props
export interface ToolDef<P = any> {
  type: string;
  category: CategoryId;
  title: string;
  /** SVG-разметка значка 24×24 (внутренности <svg>). */
  icon: ReactNode;
  keywords?: string[];
  version: number;
  defaultProps(): P;
  /** Габариты в локальных координатах (центр — 0,0). */
  bounds(props: P): { x: number; y: number; w: number; h: number };
  /**
   * Растяжение по одной оси объекта в k раз (боковые ручки рамки
   * выделения). Возвращает изменённые props. Нет метода — объект по
   * одной оси не тянется (у фигур для этого свои ручки ширины и высоты).
   */
  stretch?(props: P, axis: 'x' | 'y', k: number): Partial<P>;
  render(ctx: RenderCtx<P>): ReactNode;
  /** Перетаскивание ручек `data-handle` внутри объекта. */
  onHandle?(e: HandleEvent<P>): Partial<P> | void;
  contextActions?(item: Item<P>): ContextAction<P>[];
  /** Рёбра (локально), к которым «прилипает» перо. */
  edges?(props: P): [P2, P2][];
  serialize?(props: P): unknown;
  deserialize?(raw: unknown, version: number): P;
  /** Объект — рисунок (ластик стирает его). */
  erasable?: boolean;
  /**
   * Изменение объекта от участника комнаты, который не ведущий: вернуть
   * то, что примем (например, оставить поля, которые меняет только
   * учитель). svoy — наш объект до изменения (нет — новый объект).
   */
  fromGuest?(chuzhoy: Item<P>, svoy: Item<P> | undefined): Item<P>;
  /** Внутри HTML (foreignObject): перетаскивание объекта — только за рамку. */
  html?: boolean;
  /** Не показывать в панели инструментов (перо, текст — внизу). */
  hidden?: boolean;
  /** Своё добавление на холст (например, набор из нескольких объектов). */
  create?(at: P2, api: ToolApi): void;
  /** Ключевые точки (локально), к которым липнут игла и грифель циркуля. */
  anchors?(props: P): P2[];
  /**
   * Зависимый объект (построения): положение и props считаются из
   * других объектов при каждом изменении доски. null — опора пропала,
   * объект удаляется.
   */
  derive?(item: Item<P>, byId: ReadonlyMap<string, Item>): Partial<Item<P>> | null;
  /** Пояснение в плитке и подсказке. */
  hint?: string;
}
