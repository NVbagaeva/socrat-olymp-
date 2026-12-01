import { newId } from './ids.ts';
import type { Board, Item, Page } from './types.ts';

/**
 * Страницы доски. Текущая страница — это board.items и board.viewport:
 * весь холст, ластик, экспорт, проверка задач работают с ней, ничего не
 * зная о страницах. Остальные лежат в board.pages; переход — обмен.
 */
export const FIRST_PAGE = 'p1';
export const pageId = (b: Board) => b.page ?? FIRST_PAGE;

/** Все страницы по порядку, у текущей — живые объекты и вид. */
export function pageList(b: Board): Page[] {
  const cur = pageId(b);
  if (!b.pages?.length) return [{ id: cur, items: b.items, viewport: b.viewport }];
  return b.pages.map((p) => (p.id === cur ? { id: cur, items: b.items, viewport: b.viewport } : p));
}

export const pageCount = (b: Board) => b.pages?.length || 1;
export const pageIndex = (b: Board) => Math.max(0, b.pages?.findIndex((p) => p.id === pageId(b)) ?? 0);
/** Объектов на всех страницах. */
export const totalItems = (b: Board) => pageList(b).reduce((n, p) => n + p.items.length, 0);
/** Объекты всех страниц (картинки для выгрузки, счётчики). */
export const allItems = (b: Board): Item[] => pageList(b).flatMap((p) => p.items);

/** Доска с другой текущей страницей. */
export function showPage(b: Board, id: string): Board {
  if (id === pageId(b)) return b;
  const list = pageList(b);
  const next = list.find((p) => p.id === id);
  if (!next) return b;
  return { ...b, page: id, items: next.items, viewport: next.viewport, pages: stash(list, id) };
}

/** Список для хранения: у текущей страницы запись пустая (её объекты — в board.items). */
function stash(list: Page[], current: string): Page[] {
  return list.map((p) => (p.id === current ? { id: p.id, items: [], viewport: p.viewport } : p));
}

/** Новая пустая страница после указанной (или текущей) — и переход на неё. */
export function addPage(b: Board, id = 'p' + newId().slice(-8), after = pageId(b)): Board {
  const list = pageList(b);
  if (list.some((p) => p.id === id)) return showPage(b, id);
  const at = list.findIndex((p) => p.id === after);
  const fresh: Page = { id, items: [], viewport: { ...b.viewport } };
  const next = [...list.slice(0, at + 1), fresh, ...list.slice(at + 1)];
  return showPage({ ...b, pages: stash(next, pageId(b)) }, id);
}

/** Убрать страницу; текущую — с переходом на соседнюю. Последнюю не убрать. */
export function removePage(b: Board, id: string): Board {
  const list = pageList(b);
  if (list.length < 2) return b;
  const at = list.findIndex((p) => p.id === id);
  if (at < 0) return b;
  const rest = list.filter((p) => p.id !== id);
  const cur = pageId(b) === id ? rest[Math.min(at, rest.length - 1)]! : list.find((p) => p.id === pageId(b))!;
  return { ...b, page: cur.id, items: cur.items, viewport: cur.viewport, pages: rest.length > 1 ? stash(rest, cur.id) : undefined };
}

/** Применить объекты к странице, которая сейчас не открыта (совместная работа). */
export function patchPage(b: Board, id: string, fn: (items: Item[]) => Item[]): Board {
  if (id === pageId(b)) return { ...b, items: fn(b.items) };
  const list = b.pages ?? [];
  if (!list.some((p) => p.id === id)) return b;
  return { ...b, pages: list.map((p) => (p.id === id ? { ...p, items: fn(p.items) } : p)) };
}
