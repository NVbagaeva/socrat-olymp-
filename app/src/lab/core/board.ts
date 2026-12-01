import { ensureImages, imageUnsaved, inlineImage, isImageRef } from './images';
import { getTool } from './registry';
import { allItems } from './pages';
import { CM, SCHEMA_VERSION, type Board, type Item, type Page, type Viewport } from './types';

export function emptyBoard(): Board {
  return {
    schemaVersion: SCHEMA_VERSION,
    title: 'Новая доска',
    items: [],
    viewport: { x: 0, y: 0, zoom: 1 },
    settings: { background: 'grid', snap: false, grid: CM / 2 },
  };
}

type Migration = (b: Record<string, unknown>) => Record<string, unknown>;

/**
 * Миграции схемы: ключ — версия, С которой поднимаем. Старые ссылки
 * открываются: доска проходит цепочку до SCHEMA_VERSION.
 */
const MIGRATIONS: Record<number, Migration> = {
  // 0 → 1: черновой формат без settings и с полем `objects`.
  0: (b) => ({
    ...b,
    items: (b.items ?? b.objects ?? []) as unknown[],
    settings: b.settings ?? { background: 'grid', snap: false, grid: CM / 2 },
    schemaVersion: 1,
  }),
};

export class BoardError extends Error {}

/** Привести любой JSON к текущей доске; мусор отбрасывается, а не роняет холст. */
export function migrateBoard(raw: unknown): Board {
  if (!raw || typeof raw !== 'object') throw new BoardError('Это не доска лаборатории');
  let b = raw as Record<string, unknown>;
  let v = typeof b.schemaVersion === 'number' ? b.schemaVersion : 0;
  if (v > SCHEMA_VERSION) throw new BoardError('Доска сделана в более новой версии лаборатории — обновите страницу');
  while (v < SCHEMA_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new BoardError(`Нет миграции со схемы ${v}`);
    b = m(b);
    v = b.schemaVersion as number;
  }
  const base = emptyBoard();
  const items = Array.isArray(b.items) ? b.items : [];
  const board: Board = {
    schemaVersion: SCHEMA_VERSION,
    title: typeof b.title === 'string' ? b.title.slice(0, 120) : base.title,
    viewport: viewportOf(b.viewport, base.viewport),
    settings: { ...base.settings, ...(b.settings as object) },
    items: items.map(migrateItem).filter((i): i is Item => i !== null),
  };
  // Страницы: берём только целые записи; текущая должна быть среди них
  const page = typeof b.page === 'string' && b.page ? b.page.slice(0, 40) : undefined;
  if (Array.isArray(b.pages) && b.pages.length > 1 && page) {
    const seen = new Set<string>();
    const pages: Page[] = [];
    for (const raw of b.pages.slice(0, 200) as Record<string, unknown>[]) {
      if (!raw || typeof raw.id !== 'string' || !raw.id || seen.has(raw.id)) continue;
      seen.add(raw.id);
      pages.push({
        id: raw.id.slice(0, 40),
        items: raw.id === page ? [] : (Array.isArray(raw.items) ? raw.items : []).map(migrateItem).filter((i): i is Item => i !== null),
        viewport: viewportOf(raw.viewport, base.viewport),
      });
    }
    if (pages.length > 1 && seen.has(page)) return { ...board, page, pages, ...(typeof b.thumb === 'string' && b.thumb.startsWith('data:image/jpeg;base64,') && b.thumb.length < 80_000 ? { thumb: b.thumb } : {}) };
  }
  if (typeof b.thumb === 'string' && b.thumb.startsWith('data:image/jpeg;base64,') && b.thumb.length < 80_000) board.thumb = b.thumb;
  if (page) board.page = page;
  return board;
}

function viewportOf(raw: unknown, base: Viewport): Viewport {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { x: num(v.x, base.x), y: num(v.y, base.y), zoom: num(v.zoom, base.zoom) || base.zoom };
}

function num(x: unknown, d: number): number {
  return typeof x === 'number' && Number.isFinite(x) ? x : d;
}

export function migrateItem(raw: unknown): Item | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const type = typeof r.type === 'string' ? r.type : '';
  const tool = getTool(type);
  if (!tool) return null;
  const v = num(r.v, 1);
  const defaults = tool.defaultProps() as Record<string, unknown>;
  let props: Record<string, unknown>;
  if (tool.deserialize) props = tool.deserialize(r.props, v) as Record<string, unknown>;
  else props = { ...defaults, ...((r.props as object) ?? {}) };
  return {
    id: typeof r.id === 'string' ? r.id : Math.random().toString(36).slice(2),
    type,
    x: num(r.x, 0),
    y: num(r.y, 0),
    rotation: num(r.rotation, 0),
    scale: num(r.scale, 1),
    flip: r.flip === true,
    z: num(r.z, 0),
    locked: r.locked === true,
    ...(typeof r.group === 'string' && r.group ? { group: r.group.slice(0, 40) } : {}),
    v: tool.version,
    props,
  };
}

/**
 * Доска для записи. Картинки в объектах — ссылки на хранилище (images.ts):
 * наружу (ссылка «Поделиться», файл, совместная работа) они уезжают
 * байтами — inline; в хранилище браузера остаются ссылками, кроме тех,
 * чьи байты ещё не сохранены отдельно.
 */
export function serializeBoard(b: Board, inline = true): Board {
  const out = (items: Item[]) =>
    items.map((i0) => {
      const tool = getTool(i0.type);
      const i = tool?.serialize ? { ...i0, props: tool.serialize(i0.props) as Record<string, unknown> } : i0;
      const src = i.type === 'image' ? i.props.src : null;
      if (!isImageRef(src) || (!inline && !imageUnsaved(src))) return i;
      return { ...i, props: { ...i.props, src: inlineImage(src) } };
    });
  return { ...b, items: out(b.items), ...(b.pages ? { pages: b.pages.map((p) => ({ ...p, items: out(p.items) })) } : {}) };
}

/** Все картинки доски (всех страниц) — в память: после этого serializeBoard вывезет их целиком. */
export const ensureBoardImages = (b: Board) => ensureImages(allItems(b).filter((i) => i.type === 'image').map((i) => i.props.src));

export const sortByZ = (items: readonly Item[]): Item[] => [...items].sort((a, b) => a.z - b.z);
export const maxZ = (items: readonly Item[]): number => items.reduce((m, i) => Math.max(m, i.z), 0);
export const minZ = (items: readonly Item[]): number => items.reduce((m, i) => Math.min(m, i.z), 0);

/** Пересчитать зависимые объекты (построения по точкам). Возвращает тот же массив, если ничего не поменялось. */
export function deriveItems(items: Item[]): Item[] {
  let byId: Map<string, Item> | null = null;
  let out: Item[] | null = null;
  for (let k = 0; k < items.length; k++) {
    const it = items[k]!;
    const tool = getTool(it.type);
    if (!tool?.derive) continue;
    byId ??= new Map(items.map((i) => [i.id, i]));
    const patch = tool.derive(it, byId);
    out ??= [...items];
    if (patch === null) {
      out[k] = null as unknown as Item;
      continue;
    }
    const next = { ...it, ...patch, props: patch.props ? { ...it.props, ...patch.props } : it.props } as Item;
    if (JSON.stringify(next) !== JSON.stringify(it)) out[k] = next;
  }
  if (!out) return items;
  const res = out.filter(Boolean);
  return res.length === items.length && res.every((i, k) => i === items[k]) ? items : res;
}
