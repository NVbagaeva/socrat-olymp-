import type { Board, BoardSettings, Item } from './types';

/**
 * История отмены — по действиям, а не по снимкам доски. Шаг помнит только
 * то, что изменил сам пользователь: для каждого задетого объекта — каким
 * он был «до» и каким стал «после» (undefined — объекта не было или не
 * стало). Отмена возвращает именно эти объекты к «до» и не трогает
 * остальную доску. В совместной работе это значит: «Отменить» откатывает
 * своё действие, а не всё, что с тех пор нарисовали другие.
 */
export interface Step {
  items: Map<string, { before: Item | undefined; after: Item | undefined }>;
  title?: { before: string; after: string };
  settings?: { before: BoardSettings; after: BoardSettings };
}

/** Чем доска next отличается от prev (вид доски в историю не входит). null — ничем. */
export function diffBoards(prev: Board, next: Board): Step | null {
  const items: Step['items'] = new Map();
  if (prev.items !== next.items) {
    const was = new Map(prev.items.map((i) => [i.id, i]));
    for (const i of next.items) {
      const b = was.get(i.id);
      if (b !== i) items.set(i.id, { before: b, after: i });
      was.delete(i.id);
    }
    for (const b of was.values()) items.set(b.id, { before: b, after: undefined });
  }
  const step: Step = { items };
  if (prev.title !== next.title) step.title = { before: prev.title, after: next.title };
  if (prev.settings !== next.settings) step.settings = { before: prev.settings, after: next.settings };
  return items.size || step.title || step.settings ? step : null;
}

/** Применить шаг к доске: back — к состоянию «до» (отмена), иначе — «после» (повтор). */
export function applyStep(board: Board, step: Step, back: boolean): Board {
  let items = board.items;
  if (step.items.size) {
    const left = new Map(step.items);
    items = [];
    for (const i of board.items) {
      const s = left.get(i.id);
      if (!s) {
        items.push(i);
        continue;
      }
      left.delete(i.id);
      const to = back ? s.before : s.after;
      if (to) items.push(to);
    }
    // Объекты, которых сейчас на доске нет (их стёрли), возвращаются
    for (const s of left.values()) {
      const to = back ? s.before : s.after;
      if (to) items.push(to);
    }
  }
  return {
    ...board,
    items,
    ...(step.title ? { title: back ? step.title.before : step.title.after } : {}),
    ...(step.settings ? { settings: back ? step.settings.before : step.settings.after } : {}),
  };
}

export class History {
  private past: Step[] = [];
  private future: Step[] = [];
  constructor(private limit = 200) {}

  push(step: Step) {
    this.past.push(step);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }
  undo(): Step | null {
    const s = this.past.pop();
    if (!s) return null;
    this.future.push(s);
    return s;
  }
  redo(): Step | null {
    const s = this.future.pop();
    if (!s) return null;
    this.past.push(s);
    return s;
  }
  clear() {
    this.past = [];
    this.future = [];
  }
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
}
