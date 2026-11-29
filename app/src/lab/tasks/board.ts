import { migrateBoard } from '../core/board';
import type { Board } from '../core/types';
import { SCHEMA_VERSION } from '../core/types';
import type { Task } from './types';

/** Доска задания: недостающие поля объектов — по умолчанию инструмента. */
export function taskBoard(task: Task): Board {
  return migrateBoard({
    schemaVersion: SCHEMA_VERSION,
    title: task.board.title,
    settings: task.board.settings,
    viewport: task.board.viewport ?? { x: 0, y: 0, zoom: 1 },
    items: task.board.items.map((i, k) => ({ x: 0, y: 0, rotation: 0, scale: 1, z: k + 1, locked: false, props: {}, ...i })),
  });
}
