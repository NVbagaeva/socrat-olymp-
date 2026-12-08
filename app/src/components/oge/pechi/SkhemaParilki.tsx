import { chislo } from '@/lib/oge/chisla';
import type { Parilka } from '@/lib/oge/pechi/tipy';
import { Razmer } from './Razmer';

/** Метр в единицах рисунка. */
const S = 72;
/** Глубина в косоугольной проекции: укорочение и угол. */
const K = 0.45;
const UGOL = (35 * Math.PI) / 180;
/** Дверь отступает от левого угла передней стены, м. */
const OTSTUP_DVERI = 0.3;

/**
 * Схема парного отделения: прямоугольный параллелепипед в косоугольной
 * проекции, дверь на передней стене, размеры — длина, ширина, высота,
 * ширина двери и высота проёма. Строится по размерам из условия
 * (lib/oge/pechi): пропорции на схеме настоящие. Невидимые рёбра —
 * штрихом, как на чертежах банка ЕГЭ.
 */
export function SkhemaParilki({ parilka: p }: { parilka: Parilka }) {
  const a = p.dlina * S;
  const c = p.vysota * S;
  const gx = p.shirina * S * K * Math.cos(UGOL);
  const gy = p.shirina * S * K * Math.sin(UGOL);
  const sleva = 100;
  const sverhu = 16 + gy;
  const W = sleva + a + gx + 92;
  const H = sverhu + c + 52;
  /* Передняя нижняя левая вершина. */
  const ox = sleva;
  const oy = sverhu + c;
  const pt = (x: number, y: number) => `${x},${y}`;
  const F = [pt(ox, oy), pt(ox + a, oy), pt(ox + a, oy - c), pt(ox, oy - c)].join(' ');
  const verkh = [
    pt(ox, oy - c),
    pt(ox + a, oy - c),
    pt(ox + a + gx, oy - c - gy),
    pt(ox + gx, oy - c - gy),
  ].join(' ');
  const pravo = [
    pt(ox + a, oy),
    pt(ox + a + gx, oy - gy),
    pt(ox + a + gx, oy - c - gy),
    pt(ox + a, oy - c),
  ].join(' ');

  const dw = (p.dverShirina / 100) * S;
  const dh = p.dverVysota * S;
  const dx0 = ox + OTSTUP_DVERI * S;
  const dyVerkh = oy - dh;

  return (
    <svg
      className="pechi-chertezh pechi-chertezh--parilka"
      viewBox={`0 0 ${Math.ceil(W)} ${Math.ceil(H)}`}
      role="img"
      aria-label={`Схема парного отделения: длина ${chislo(p.dlina)} м, ширина ${chislo(p.shirina)} м, высота ${chislo(p.vysota)} м; дверь шириной ${p.dverShirina} см, высота проёма ${chislo(p.dverVysota)} м`}
    >
      <g className="pechi-nevidimye">
        <line x1={ox} y1={oy} x2={ox + gx} y2={oy - gy} />
        <line x1={ox + gx} y1={oy - gy} x2={ox + a + gx} y2={oy - gy} />
        <line x1={ox + gx} y1={oy - gy} x2={ox + gx} y2={oy - c - gy} />
      </g>
      <g className="pechi-grani">
        <polygon className="pechi-gran-bok" points={verkh} />
        <polygon className="pechi-gran-bok" points={pravo} />
        <polygon points={F} />
      </g>
      <g className="pechi-dver">
        <rect x={dx0} y={dyVerkh} width={dw} height={dh} />
        <circle cx={dx0 + dw - 7} cy={oy - dh * 0.48} r={2.6} />
      </g>

      <Razmer
        x1={dx0 + 3}
        y1={dyVerkh + 14}
        x2={dx0 + dw - 3}
        y2={dyVerkh + 14}
        tekst={`${p.dverShirina} см`}
        dy={17}
      />
      <Razmer
        x1={dx0 + dw + 14}
        y1={oy}
        x2={dx0 + dw + 14}
        y2={dyVerkh}
        tekst={`${chislo(p.dverVysota)} м`}
        dx={8}
        anchor="start"
      />
      <Razmer
        x1={ox}
        y1={oy + 24}
        x2={ox + a}
        y2={oy + 24}
        tekst={`${chislo(p.dlina)} м`}
        dy={17}
      />
      <Razmer
        x1={ox - 22}
        y1={oy}
        x2={ox - 22}
        y2={oy - c}
        tekst={`${chislo(p.vysota)} м`}
        dx={-9}
        anchor="end"
      />
      <Razmer
        x1={ox + a + 18}
        y1={oy}
        x2={ox + a + gx + 18}
        y2={oy - gy}
        tekst={`${chislo(p.shirina)} м`}
        dx={10}
        dy={6}
        anchor="start"
      />
    </svg>
  );
}
