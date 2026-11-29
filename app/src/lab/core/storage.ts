import { migrateBoard, serializeBoard } from './board';
import type { Board } from './types';

/**
 * Хранилище досок (D5). Сейчас — localStorage; аккаунт (Supabase) —
 * ещё одна реализация того же интерфейса.
 */
export interface BoardMeta {
  id: string;
  title: string;
  updated: number;
  count: number;
}

export interface BoardStore {
  list(): Promise<BoardMeta[]>;
  load(id: string): Promise<Board | null>;
  save(id: string, board: Board): Promise<void>;
  remove(id: string): Promise<void>;
}

const INDEX = 'lab:boards';
const KEY = (id: string) => `lab:board:${id}`;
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
      localStorage.setItem(KEY(id), JSON.stringify(serializeBoard(board)));
      if (id === AUTOSAVE_ID) return;
      const list = (read<BoardMeta[]>(INDEX) ?? []).filter((m) => m.id !== id);
      list.push({ id, title: board.title, updated: Date.now(), count: board.items.length });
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

export const boardStore: BoardStore = new LocalBoardStore();
