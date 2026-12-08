import { LC } from './colors';
import type { Category, CategoryId, ToolDef } from './types';

export const CATEGORIES: Category[] = [
  { id: 'shapes', title: 'Фигуры', color: LC.teal },
  { id: 'stickers', title: 'Стикеры', color: LC.red },
  { id: 'instruments', title: 'Чертёжные инструменты', color: LC.blue },
  { id: 'plane', title: 'Планиметрия', color: LC.green },
  { id: 'solid', title: 'Стереометрия', color: LC.violet },
  { id: 'numbers', title: 'Числа', color: LC.amber },
  { id: 'fractions', title: 'Дроби и проценты', color: LC.pink },
  { id: 'functions', title: 'Функции и графики', color: LC.teal },
  { id: 'algebra', title: 'Алгебра', color: LC.rust },
  { id: 'probability', title: 'Вероятность и статистика', color: LC.crimson },
  { id: 'draw', title: 'Рисование', color: LC.grey },
];

const tools = new Map<string, ToolDef>();

/** Регистрация инструмента: одна строчка в tools/index.ts. */
export function registerTool<P>(def: ToolDef<P>): ToolDef<P> {
  if (tools.has(def.type)) throw new Error(`Инструмент ${def.type} уже зарегистрирован`);
  tools.set(def.type, def as ToolDef);
  return def;
}

export const getTool = (type: string): ToolDef | undefined => tools.get(type);
export const allTools = (): ToolDef[] => [...tools.values()];
export const toolsIn = (c: CategoryId): ToolDef[] => allTools().filter((t) => t.category === c && !t.hidden);
export const category = (id: CategoryId): Category => CATEGORIES.find((c) => c.id === id)!;

export function searchTools(q: string): ToolDef[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return allTools().filter(
    (t) =>
      !t.hidden &&
      (t.title.toLowerCase().includes(s) || (t.keywords ?? []).some((k) => k.toLowerCase().includes(s))),
  );
}
