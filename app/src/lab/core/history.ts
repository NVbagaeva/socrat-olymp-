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
  private limit: number;
  // Без «private limit» в параметрах: так файл читает и сам Node (node --test, без сборки)
  constructor(limit = 200) {
    this.limit = limit;
  }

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

  /**
   * Для сохранения между перезагрузками: последние шаги, не больше maxChars
   * знаков JSON. Шаг не меняется, поэтому его JSON считается один раз
   * (packed): автосохранение не переводит заново всю историю — иначе
   * огромный шаг (вставили тысячи линий) тормозил бы каждое сохранение.
   */
  toJSON(maxChars = 400_000): SavedHistory {
    const { past, future } = this.pick(maxChars);
    return { v: 1, past: past.map((p) => p.step), future: future.map((p) => p.step) };
  }
  /** То же строкой JSON — склеенной из готовых кусков, без повторного перевода. */
  toJSONString(maxChars = 400_000): string {
    const { past, future } = this.pick(maxChars);
    return `{"v":1,"past":[${past.map((p) => p.json).join(',')}],"future":[${future.map((p) => p.json).join(',')}]}`;
  }
  private pick(maxChars: number) {
    const future: { step: SavedStep; json: string }[] = [];
    let size = 2;
    for (const s of this.future.slice(-20)) {
      const p = packed(s);
      if (size + p.json.length > maxChars) continue;
      size += p.json.length;
      future.push(p);
    }
    const past: { step: SavedStep; json: string }[] = [];
    // Новые шаги важнее старых: копим с конца, пока влезает
    const all = this.past.slice(-60);
    for (let k = all.length - 1; k >= 0; k--) {
      const p = packed(all[k]!);
      if (size + p.json.length > maxChars) break;
      size += p.json.length;
      past.unshift(p);
    }
    return { past, future };
  }
  static fromJSON(raw: unknown, limit = 200): History | null {
    const r = raw as Partial<SavedHistory> | null;
    if (!r || r.v !== 1 || !Array.isArray(r.past) || !Array.isArray(r.future)) return null;
    const unpack = (s: SavedStep): Step | null => (Array.isArray(s?.items) ? { items: new Map(s.items), ...(s.title ? { title: s.title } : {}), ...(s.settings ? { settings: s.settings } : {}) } : null);
    const h = new History(limit);
    h.past = r.past.map(unpack).filter((s): s is Step => !!s);
    h.future = r.future.map(unpack).filter((s): s is Step => !!s);
    return h;
  }
}

const packCache = new WeakMap<Step, { step: SavedStep; json: string }>();
function packed(s: Step): { step: SavedStep; json: string } {
  let p = packCache.get(s);
  if (!p) {
    const step: SavedStep = { items: [...s.items.entries()], ...(s.title ? { title: s.title } : {}), ...(s.settings ? { settings: s.settings } : {}) };
    p = { step, json: JSON.stringify(step) };
    packCache.set(s, p);
  }
  return p;
}

type SavedStep = { items: [string, { before: Item | undefined; after: Item | undefined }][]; title?: Step['title']; settings?: Step['settings'] };
export interface SavedHistory {
  v: 1;
  past: SavedStep[];
  future: SavedStep[];
}
