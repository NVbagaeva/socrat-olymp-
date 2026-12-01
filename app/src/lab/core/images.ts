/**
 * Хранилище картинок доски. Сама картинка (dataURL на сотни килобайт)
 * не лежит в объекте доски: там — короткая ссылка «lab-img:…», а байты
 * — здесь, в памяти вкладки и в IndexedDB браузера (база lab-images).
 * Так доска остаётся лёгкой: автосохранение, история отмены и рассылка
 * изменений в совместной работе не таскают за собой мегабайты при
 * каждом движении объекта.
 *
 * Наружу картинка уезжает целиком: в ссылку «Поделиться», в файл доски
 * и участникам совместной работы ссылки заменяются байтами
 * (board.ts → serializeBoard). Внутрь — наоборот: любая доска с
 * картинкой-dataURL (старое автосохранение, файл, ссылка, чужое
 * изменение) при разборе кладёт байты сюда и получает ссылку
 * (tools/draw/image.tsx → deserialize).
 */
const PREFIX = 'lab-img:';
const DB = 'lab-images';
const STORE = 'images';

const mem = new Map<string, string>();
/** Ссылки, чьи байты ещё не легли в IndexedDB (или не лягут: её нет). Такие доска при сохранении держит при себе. */
const unsaved = new Set<string>();
const asked = new Set<string>();
const listeners = new Set<() => void>();
let version = 0;

export const isImageRef = (src: unknown): src is string => typeof src === 'string' && src.startsWith(PREFIX);

function emit() {
  version++;
  listeners.forEach((l) => l());
}
export function subscribeImages(l: () => void) {
  listeners.add(l);
  return () => void listeners.delete(l);
}
export const imagesVersion = () => version;

let db: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  return (db ??= new Promise<IDBDatabase>((res, rej) => {
    if (typeof indexedDB === 'undefined') return rej(new Error('нет IndexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  }));
}

/** Быстрый хэш строки (cyrb53): имя картинки по её содержимому — одинаковые картинки хранятся один раз. */
function hash(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + '-' + s.length.toString(36);
}

/** Положить картинку (dataURL) в хранилище; возвращает ссылку для props.src. */
export function putImage(dataUrl: string): string {
  const ref = PREFIX + hash(dataUrl);
  if (mem.has(ref)) return ref;
  mem.set(ref, dataUrl);
  unsaved.add(ref);
  void open()
    .then(
      (d) =>
        new Promise<void>((res, rej) => {
          const t = d.transaction(STORE, 'readwrite');
          t.objectStore(STORE).put(dataUrl, ref);
          t.oncomplete = () => res();
          t.onerror = t.onabort = () => rej(t.error);
        }),
    )
    .then(() => void unsaved.delete(ref))
    .catch(() => {
      /* IndexedDB недоступна или переполнена — байты остаются при доске (unsaved) */
    });
  emit();
  return ref;
}

/** Подтянуть картинку из IndexedDB в память. Когда придёт — подписчики перерисуются. */
export function loadImage(ref: string): Promise<string | undefined> {
  if (mem.has(ref)) return Promise.resolve(mem.get(ref));
  asked.add(ref);
  return open()
    .then(
      (d) =>
        new Promise<string | undefined>((res) => {
          const q = d.transaction(STORE).objectStore(STORE).get(ref);
          q.onsuccess = () => res(typeof q.result === 'string' ? q.result : undefined);
          q.onerror = () => res(undefined);
        }),
    )
    .catch(() => undefined)
    .then((v) => {
      if (v && !mem.has(ref)) {
        mem.set(ref, v);
        emit();
      }
      return mem.get(ref);
    });
}

/** Адрес для <image href>: байты по ссылке или сама строка, если это не ссылка. undefined — ещё грузится. */
export function imageUrl(src: string): string | undefined {
  if (!isImageRef(src)) return src;
  const v = mem.get(src);
  if (v === undefined && !asked.has(src)) void loadImage(src);
  return v;
}

/** Байты по ссылке для вывоза наружу; если их нет в памяти — остаётся ссылка. */
export const inlineImage = (src: string): string => (isImageRef(src) ? (mem.get(src) ?? src) : src);
/** Байты ещё не сохранены отдельно — доска должна хранить их сама. */
export const imageUnsaved = (src: string): boolean => unsaved.has(src);

/** Дождаться, пока все картинки доски окажутся в памяти (перед «Поделиться» и выгрузкой файла). */
export function ensureImages(srcs: readonly unknown[]): Promise<unknown> {
  return Promise.all(srcs.filter(isImageRef).map((s) => loadImage(s)));
}

/* ── Уборка ──────────────────────────────────────────────────────────── */

const ORPHANS = 'lab:img-orphans';
/** Сколько картинка должна пролежать никому не нужной, прежде чем её удалят. */
export const ORPHAN_DAYS = 7;
/** Ссылки на картинки в строке (история отмены лежит строкой JSON). */
export const imageRefsIn = (s: string): string[] => s.match(/lab-img:[a-z0-9]+-[a-z0-9]+/g) ?? [];

/** Ссылки на картинки в доске (все страницы) — обходом, без перевода доски в JSON. */
export function imageRefsOf(board: unknown, out = new Set<string>()): Set<string> {
  const b = board as { items?: unknown; pages?: { items?: unknown }[] } | null;
  const scan = (items: unknown) => {
    if (!Array.isArray(items)) return;
    for (const i of items as { type?: string; props?: { src?: unknown } }[]) if (i?.type === 'image' && isImageRef(i.props?.src)) out.add(i.props.src);
  };
  scan(b?.items);
  if (Array.isArray(b?.pages)) for (const p of b.pages) scan(p?.items);
  return out;
}

/**
 * Удалить из IndexedDB картинки, на которые не ссылается ни одна доска
 * браузера (сохранённые, автосохранение, запасное хранилище). Осторожно:
 * картинка удаляется, только если была ничьей при прошлых уборках не
 * меньше ORPHAN_DAYS дней (её могла держать «Отменить» или другая вкладка)
 * и её нет в памяти этой вкладки. Возвращает число удалённых.
 */
export async function collectImages(used: ReadonlySet<string>, now = Date.now()): Promise<number> {
  const d = await open();
  const keys = await new Promise<string[]>((res, rej) => {
    const q = d.transaction(STORE).objectStore(STORE).getAllKeys();
    q.onsuccess = () => res((q.result as IDBValidKey[]).filter((k): k is string => typeof k === 'string'));
    q.onerror = () => rej(q.error);
  });
  let seen: Record<string, number> = {};
  try {
    seen = JSON.parse(localStorage.getItem(ORPHANS) ?? '{}') as Record<string, number>;
  } catch {
    /* начнём заново */
  }
  const next: Record<string, number> = {};
  const drop: string[] = [];
  for (const k of keys) {
    if (used.has(k) || mem.has(k)) continue;
    const since = typeof seen[k] === 'number' ? seen[k] : now;
    if (now - since >= ORPHAN_DAYS * 86_400_000) drop.push(k);
    else next[k] = since;
  }
  if (drop.length) {
    await new Promise<void>((res, rej) => {
      const t = d.transaction(STORE, 'readwrite');
      for (const k of drop) t.objectStore(STORE).delete(k);
      t.oncomplete = () => res();
      t.onerror = t.onabort = () => rej(t.error);
    });
  }
  try {
    localStorage.setItem(ORPHANS, JSON.stringify(next));
  } catch {
    /* нет места — в следующий раз */
  }
  return drop.length;
}
