/**
 * Лазерная указка: след, который гаснет сам и на доску не попадает.
 * Свой след и следы участников совместной доски (по id участника) —
 * в одном месте; слой LaserLayer рисует их, пока есть что рисовать.
 */
export const LASER_LIFE = 900; // мс: столько живёт точка следа
export const ME = 'me';

interface Trail {
  color: string;
  pts: { x: number; y: number; t: number }[];
}

class Lasers {
  readonly trails = new Map<string, Trail>();
  private listeners = new Set<() => void>();

  add(who: string, x: number, y: number, color: string) {
    let t = this.trails.get(who);
    if (!t) this.trails.set(who, (t = { color, pts: [] }));
    t.color = color;
    t.pts.push({ x, y, t: performance.now() });
    if (t.pts.length > 400) t.pts.splice(0, t.pts.length - 400);
    this.listeners.forEach((l) => l());
  }
  /** Убрать погасшие точки; true — ещё есть что показывать. */
  prune(now = performance.now()) {
    for (const [who, t] of this.trails) {
      let k = 0;
      while (k < t.pts.length && now - t.pts[k]!.t > LASER_LIFE) k++;
      if (k) t.pts.splice(0, k);
      if (!t.pts.length) this.trails.delete(who);
    }
    return this.trails.size > 0;
  }
  onAdd(l: () => void) {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }
}

export const lasers = new Lasers();
