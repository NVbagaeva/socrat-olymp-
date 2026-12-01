'use client';

import { useEffect, useState } from 'react';
import { LASER_LIFE, lasers } from '../core/laser';
import { useLab } from '../core/useLab';

/**
 * След лазерной указки — своей и участников совместной доски. Отдельный
 * слой поверх всего (и поверх растрового кэша линий): точки гаснут за
 * LASER_LIFE мс, кадры идут, только пока есть что показывать.
 */
export function LaserLayer() {
  const vp = useLab((s) => s.board.viewport);
  const [now, setNow] = useState(0);
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      raf = 0;
      const alive = lasers.prune();
      setNow(performance.now());
      if (alive) raf = requestAnimationFrame(loop);
    };
    const off = lasers.onAdd(() => {
      if (!raf) raf = requestAnimationFrame(loop);
    });
    return () => {
      off();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  if (!lasers.trails.size) return null;
  const sx = (x: number) => x * vp.zoom + vp.x;
  const sy = (y: number) => y * vp.zoom + vp.y;
  return (
    <svg className="lab-laser" aria-hidden="true" data-ui="laser">
      {[...lasers.trails.entries()].map(([who, t]) => {
        const last = t.pts[t.pts.length - 1];
        if (!last) return null;
        const fade = (p: { t: number }) => Math.max(0, 1 - (now - p.t) / LASER_LIFE);
        return (
          <g key={who} stroke={t.color} fill={t.color} strokeLinecap="round">
            {t.pts.slice(1).map((p, i) => {
              const a = t.pts[i]!;
              const k = fade(p);
              return k > 0 ? <line key={i} x1={sx(a.x)} y1={sy(a.y)} x2={sx(p.x)} y2={sy(p.y)} strokeWidth={2 + 4 * k} strokeOpacity={k} /> : null;
            })}
            <circle cx={sx(last.x)} cy={sy(last.y)} r={7} fillOpacity={0.35 * fade(last)} stroke="none" />
            <circle cx={sx(last.x)} cy={sy(last.y)} r={3.5} fillOpacity={fade(last)} stroke="none" />
          </g>
        );
      })}
    </svg>
  );
}
