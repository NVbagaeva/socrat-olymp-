import type { CSSProperties } from 'react';

/** Правая полоса вида доски (масштаб, сетка) — панель её не закрывает. */
const POLOSA_SPRAVA = 72;
/** Снизу — панель рисования. */
const POLOSA_SNIZU = 96;
const ZAZOR = 44;
const SBOKU_MIN = 300;

type P = { x: number; y: number };

/**
 * Где встать панели, чтобы не закрыть выделенное: над объектом, под ним,
 * сбоку (где места больше) — и только если нигде не помещается, у края
 * холста, дальнего от объекта. На телефоне место задаёт lab.css.
 */
export function razmestit(
  o: { top: P; bottom: P; levo: number; pravo: number },
  razmer: { w: number; h: number },
  screen: { w: number; h: number },
): { vid: 'nad' | 'pod' | 'sboku' | 'kray'; style: CSSProperties } {
  const x = Math.max(8, Math.min(screen.w - 8, o.top.x));
  if (o.top.y > razmer.h + ZAZOR + 12) return { vid: 'nad', style: { left: x, top: Math.max(8, o.top.y - ZAZOR), transform: 'translate(-50%, -100%)' } };
  if (o.bottom.y + ZAZOR + razmer.h < screen.h - POLOSA_SNIZU) return { vid: 'pod', style: { left: x, top: Math.min(screen.h - 60, o.bottom.y + ZAZOR), transform: 'translate(-50%, 0)' } };
  const vys = screen.h - 16 - POLOSA_SNIZU;
  const yS = Math.max(8, Math.min(o.top.y, screen.h - POLOSA_SNIZU - Math.min(razmer.h, vys)));
  const sprava = screen.w - POLOSA_SPRAVA - o.pravo - 16;
  const sleva = o.levo - 16;
  if (Math.max(sprava, sleva) >= SBOKU_MIN) {
    const w = Math.min(Math.max(sprava, sleva), razmer.w, 480);
    const left = sprava >= sleva ? o.pravo + 12 : o.levo - 12 - w;
    return { vid: 'sboku', style: { left, top: yS, width: w, maxHeight: vys, transform: 'none' } };
  }
  // Высокий объект и тесно по бокам: у того края, от которого объект дальше
  const vverhu = o.top.y + o.bottom.y > screen.h;
  return {
    vid: 'kray',
    style: vverhu ? { left: x, top: 8, transform: 'translate(-50%, 0)' } : { left: x, top: screen.h - POLOSA_SNIZU - 8, transform: 'translate(-50%, -100%)' },
  };
}
