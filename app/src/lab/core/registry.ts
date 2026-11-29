import type { Category, CategoryId, ToolDef } from './types';

export const CATEGORIES: Category[] = [
  { id: 'shapes', title: 'Фигуры', color: '#0e8fb0' },
  { id: 'instruments', title: 'Чертёжные инструменты', color: '#1f5fd0' },
  { id: 'plane', title: 'Планиметрия', color: '#0a9a6e' },
  { id: 'solid', title: 'Стереометрия', color: '#7c4dcc' },
  { id: 'numbers', title: 'Числа', color: '#d97d0b' },
  { id: 'fractions', title: 'Дроби и проценты', color: '#e0559a' },
  { id: 'functions', title: 'Функции и графики', color: '#0e8fb0' },
  { id: 'algebra', title: 'Алгебра', color: '#b5520f' },
  { id: 'probability', title: 'Вероятность и статистика', color: '#c0392b' },
  { id: 'draw', title: 'Рисование', color: '#667389' },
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
