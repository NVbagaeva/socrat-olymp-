/**
 * История на снимках: состояние неизменяемо, у снимков общие объекты
 * (меняется только тронутый Item), поэтому 200 шагов стоят дёшево.
 */
export class History<T> {
  private past: T[] = [];
  private future: T[] = [];
  constructor(private limit = 200) {}

  push(prev: T) {
    this.past.push(prev);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
  }
  undo(cur: T): T | null {
    const p = this.past.pop();
    if (p === undefined) return null;
    this.future.push(cur);
    return p;
  }
  redo(cur: T): T | null {
    const f = this.future.pop();
    if (f === undefined) return null;
    this.past.push(cur);
    return f;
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
