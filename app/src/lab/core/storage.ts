import { migrateBoard, serializeBoard } from './board';
import { imageRefsIn, imageRefsOf } from './images';
import { cloudList, cloudLoad, cloudRemove, cloudSave, cloudUser, isCloudId } from './cloud';
import { totalItems } from './pages';
import type { Board } from './types';

/**
 * Хранилище досок (D5). Доски лежат в IndexedDB браузера: у неё нет
 * потолка в 5 МБ, как у localStorage, — доска с несколькими картинками
 * в localStorage не помещалась, и автосохранение молча переставало
 * работать. Старые доски из localStorage переносятся при первом
 * открытии. Где IndexedDB недоступна — прежнее хранилище. Аккаунт
 * (Supabase) — ещё одна реализация того же интерфейса.
 */
export interface BoardMeta {
  id: string;
  title: string;
  updated: number;
  count: number;
  /** Где лежит доска: в аккаунте (открывается с любого устройства) или в этом браузере. */
  where?: 'account' | 'browser';
  /** Миниатюра (data-URL). */
  thumb?: string;
}

export interface BoardStore {
  list(): Promise<BoardMeta[]>;
  load(id: string): Promise<Board | null>;
  save(id: string, board: Board): Promise<void>;
  remove(id: string): Promise<void>;
  /**
   * Сохранить сию секунду, пока вкладка закрывается: асинхронная запись
   * в этот момент может не успеть, поэтому доска кладётся в localStorage
   * («хвост») и при следующем открытии читается оттуда.
   */
  saveNow?(id: string, board: Board): void;
  /** Доски этого браузера, без похода в аккаунт. */
  listLocal?(): Promise<BoardMeta[]>;
}

const INDEX = 'lab:boards';
const KEY = (id: string) => `lab:board:${id}`;
const TAIL = (id: string) => `lab:tail:${id}`;
export const AUTOSAVE_ID = 'autosave';

function read<T>(k: string): T | null {
  try {
    const s = localStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

export class LocalBoardStore implements BoardStore {
  async list() {
    return (read<BoardMeta[]>(INDEX) ?? []).sort((a, b) => b.updated - a.updated);
  }
  async load(id: string) {
    const raw = read<unknown>(KEY(id));
    if (!raw) return null;
    try {
      return migrateBoard(raw);
    } catch {
      return null;
    }
  }
  async save(id: string, board: Board) {
    try {
      localStorage.setItem(KEY(id), JSON.stringify(serializeBoard(board, false)));
      if (id === AUTOSAVE_ID) return;
      const list = (read<BoardMeta[]>(INDEX) ?? []).filter((m) => m.id !== id);
      list.push({ id, title: board.title, updated: Date.now(), count: totalItems(board), thumb: board.thumb });
      localStorage.setItem(INDEX, JSON.stringify(list));
    } catch {
      throw new Error('Не хватило места в браузере — удалите старые доски');
    }
  }
  async remove(id: string) {
    try {
      localStorage.removeItem(KEY(id));
      localStorage.setItem(INDEX, JSON.stringify((read<BoardMeta[]>(INDEX) ?? []).filter((m) => m.id !== id)));
    } catch {
      /* нечего удалять */
    }
  }
}

const DB = 'lab';
const BOARDS = 'boards';
const META = 'meta';
const MOVED = 'lab:idb';

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
const finished = (t: IDBTransaction) =>
  new Promise<void>((res, rej) => {
    t.oncomplete = () => res();
    t.onerror = t.onabort = () => rej(t.error);
  });

export class IdbBoardStore implements BoardStore {
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    return (this.db ??= (async () => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(BOARDS);
        req.result.createObjectStore(META, { keyPath: 'id' });
      };
      const db = await done(req);
      await this.moveFromLocal(db);
      return db;
    })());
  }

  /** Один раз: доски из localStorage — сюда; после удачной записи место в localStorage освобождается. */
  private async moveFromLocal(db: IDBDatabase) {
    try {
      if (localStorage.getItem(MOVED)) return;
      const ids = [...(read<BoardMeta[]>(INDEX) ?? []).map((m) => m.id), AUTOSAVE_ID];
      const metas = new Map((read<BoardMeta[]>(INDEX) ?? []).map((m) => [m.id, m]));
      const t = db.transaction([BOARDS, META], 'readwrite');
      const moved: string[] = [];
      for (const id of ids) {
        const raw = read<unknown>(KEY(id));
        if (!raw) continue;
        t.objectStore(BOARDS).put(raw, id);
        const m = metas.get(id);
        if (m) t.objectStore(META).put(m);
        moved.push(id);
      }
      await finished(t);
      localStorage.setItem(MOVED, '1');
      moved.forEach((id) => localStorage.removeItem(KEY(id)));
      localStorage.removeItem(INDEX);
    } catch {
      /* перенос не удался — старые доски остаются в localStorage, попробуем в следующий раз */
    }
  }

  async list() {
    const db = await this.open();
    const all = await done(db.transaction(META).objectStore(META).getAll() as IDBRequest<BoardMeta[]>);
    return all.sort((a, b) => b.updated - a.updated);
  }
  async load(id: string) {
    const db = await this.open();
    const raw = await done(db.transaction(BOARDS).objectStore(BOARDS).get(id) as IDBRequest<unknown>);
    if (!raw) return null;
    try {
      return migrateBoard(raw);
    } catch {
      return null;
    }
  }
  async save(id: string, board: Board) {
    try {
      const db = await this.open();
      const t = db.transaction([BOARDS, META], 'readwrite');
      t.objectStore(BOARDS).put(serializeBoard(board, false), id);
      if (id !== AUTOSAVE_ID) t.objectStore(META).put({ id, title: board.title, updated: Date.now(), count: totalItems(board), thumb: board.thumb } satisfies BoardMeta);
      await finished(t);
    } catch {
      throw new Error('Не хватило места в браузере — удалите старые доски');
    }
  }
  async remove(id: string) {
    const db = await this.open();
    const t = db.transaction([BOARDS, META], 'readwrite');
    t.objectStore(BOARDS).delete(id);
    t.objectStore(META).delete(id);
    await finished(t);
  }
}

function dropTail(id: string) {
  try {
    localStorage.removeItem(TAIL(id));
  } catch {
    /* нет хранилища */
  }
}

/** IndexedDB, а если её нет или она не открылась (старый приватный режим) — localStorage. */
class FallbackStore implements BoardStore {
  private idb = new IdbBoardStore();
  private local = new LocalBoardStore();
  private broken = typeof indexedDB === 'undefined';
  private async run<T>(fn: (s: BoardStore) => Promise<T>, write = false): Promise<T> {
    if (this.broken) return fn(this.local);
    try {
      return await fn(this.idb);
    } catch (e) {
      // Запись, которой не хватило места, — честная ошибка, а не повод уйти в хранилище поменьше
      if (write) throw e;
      this.broken = true;
      return fn(this.local);
    }
  }
  /** Доски из аккаунта (если вошли) и из этого браузера — одним списком, свежие сверху. */
  /** Только доски этого браузера — когда аккаунт недоступен. */
  listLocal = async () => (await this.run((s) => s.list())).map((m) => ({ ...m, where: 'browser' as const }));
  list = async () => {
    const local = await this.listLocal();
    if (!cloudUser()) return local;
    const cloud = (await cloudList()).map((m) => ({ ...m, where: 'account' as const }));
    return [...cloud, ...local].sort((a, b) => b.updated - a.updated);
  };
  load = async (id: string) => {
    if (isCloudId(id)) return cloudLoad(id);
    // «Хвост» — то, что успели записать при закрытии вкладки: он свежее основной записи
    const tail = read<unknown>(TAIL(id));
    if (tail) {
      try {
        const board = migrateBoard(tail);
        await this.save(id, board);
        return board;
      } catch {
        dropTail(id);
      }
    }
    return this.run((s) => s.load(id));
  };
  save = async (id: string, board: Board) => {
    if (isCloudId(id)) {
      await cloudSave(board, id);
      return;
    }
    await this.run((s) => s.save(id, board), true);
    dropTail(id);
  };
  remove = (id: string) => (isCloudId(id) ? cloudRemove(id) : this.run((s) => s.remove(id)));
  saveNow = (id: string, board: Board) => {
    try {
      localStorage.setItem(TAIL(id), JSON.stringify(serializeBoard(board, false)));
    } catch {
      /* не поместилось (доска с картинками) — остаётся обычная запись ниже */
    }
    void this.run((s) => s.save(id, board), true).catch(() => {});
  };
}

export const boardStore: BoardStore = new FallbackStore();

/** Картинки всех досок этого браузера и истории отмены — для уборки (images.ts → collectImages). */
export async function localImageRefs(): Promise<Set<string>> {
  const out = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      // Доски и история отмены: картинку, которую вернёт «Отменить», убирать нельзя
      if (k?.startsWith('lab:board:') || k === 'lab:history') for (const r of imageRefsIn(localStorage.getItem(k) ?? '')) out.add(r);
    }
  } catch {
    /* нет хранилища */
  }
  if (typeof indexedDB === 'undefined') return out;
  const db = await new Promise<IDBDatabase>((res, rej) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(BOARDS);
      req.result.createObjectStore(META, { keyPath: 'id' });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
  const all = await new Promise<unknown[]>((res, rej) => {
    const q = db.transaction(BOARDS).objectStore(BOARDS).getAll();
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
  db.close();
  for (const b of all) imageRefsOf(b, out);
  return out;
}
