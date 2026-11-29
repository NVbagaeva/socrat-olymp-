/**
 * Цели Яндекс.Метрики (D6). Счётчика на сайте пока нет: если `ym` на
 * странице появится, цели начнут уходить без правок лаборатории.
 */
declare global {
  interface Window {
    ym?: (id: number, action: string, goal: string) => void;
    __YM_ID__?: number;
  }
}

export function track(goal: string) {
  if (typeof window === 'undefined') return;
  const id = window.__YM_ID__;
  if (window.ym && id) window.ym(id, 'reachGoal', `lab_${goal}`);
}
