import { radiusArki } from '@/lib/oge/pechi/raschet';
import type { Arka } from '@/lib/oge/pechi/tipy';
import { Razmer } from './Razmer';

/**
 * Чертёж передней панели печи к заданию 5: кожух с аркой, дверца
 * топки, размеры в сантиметрах и радиус R. Как на рисунке задачника:
 *
 *  'centr'   — дуга с центром C в середине низа кожуха BD; даны AB и BD,
 *              на чертеже отрезок AC = R;
 *  'segment' — дуга AB с верхней точкой M и центром O; даны ширина
 *              кожуха, высота концов дуги и высота верхней точки.
 *
 * Масштаб — по данным (дуга проходит через свои точки по-настоящему),
 * панель вписывается в одну и ту же высоту, чтобы чертежи разных
 * вариантов были одного размера. podrobno — для разбора: треугольник
 * из теоремы Пифагора выделен, прямой угол отмечен.
 */
export function ChertezhPechi({ arka, podrobno = false }: { arka: Arka; podrobno?: boolean }) {
  const { r } = radiusArki(arka);
  const verkhDugi = arka.vid === 'centr' ? r : arka.H;
  /* Над дугой — место под зольник-задвижку, как на рисунке ФИПИ. */
  const vysotaPaneli = verkhDugi + Math.max(18, arka.w * 0.42);
  const k = Math.min(250 / vysotaPaneli, 230 / arka.w);
  const sleva = arka.vid === 'centr' ? 62 : 104;
  const sverhu = 14;
  const panelW = arka.w * k;
  const panelH = vysotaPaneli * k;
  const W = sleva + panelW + 124;
  const H = sverhu + panelH + 50;
  /** Точка кожуха (x, y в см от левого нижнего угла) → рисунок. */
  const X = (x: number) => sleva + x * k;
  const Y = (y: number) => sverhu + panelH - y * k;

  const h = arka.h;
  const w = arka.w;
  const dugaD = `M ${X(0)} ${Y(h)} A ${r * k} ${r * k} 0 0 1 ${X(w)} ${Y(h)}`;
  /* Дверца топки: по центру, от низа кожуха. */
  const dvW = w * 0.56;
  const dvH = Math.min(h * 0.62, (verkhDugi - 6) * 0.7);
  /* Задвижка вверху панели. */
  const zdW = w * 0.38;
  const zdH = Math.max(7, w * 0.14);
  const zdY = vysotaPaneli - (vysotaPaneli - verkhDugi) * 0.3;

  /* Центр окружности. */
  const cx = w / 2;
  const cy = arka.vid === 'centr' ? 0 : arka.H - r;
  /* Точка на дуге для выноски «арка кожуха» — ближе к правому концу. */
  const ugolVynoski = Math.acos((w * 0.36) / r);
  const vx = cx + r * Math.cos(ugolVynoski);
  const vy = cy + r * Math.sin(ugolVynoski);
  const pravo = X(w) + 26;

  const bukva = (x: number, y: number, t: string, ddx: number, ddy: number) => (
    <text
      className="pechi-bukva"
      x={X(x) + ddx}
      y={Y(y) + ddy}
      textAnchor="middle"
      dominantBaseline="central"
    >
      {t}
    </text>
  );

  return (
    <svg
      className="pechi-chertezh pechi-chertezh--pech"
      viewBox={`0 0 ${Math.ceil(W)} ${Math.ceil(H)}`}
      role="img"
      aria-label={
        arka.vid === 'centr'
          ? `Чертёж передней панели печи: высота кожуха до арки ${h} см, ширина ${w} см, отмечен радиус арки`
          : `Чертёж передней панели печи: ширина кожуха ${w} см, концы арки на высоте ${h} см, верх арки на высоте ${arka.H} см, отмечен радиус арки`
      }
    >
      <rect className="pechi-panel" x={X(0)} y={Y(vysotaPaneli)} width={panelW} height={panelH} />
      <rect
        className="pechi-zadvizhka"
        x={X((w - zdW) / 2)}
        y={Y(zdY)}
        width={zdW * k}
        height={zdH * k}
      />
      <rect
        className="pechi-dvertsa"
        x={X((w - dvW) / 2)}
        y={Y(dvH)}
        width={dvW * k}
        height={dvH * k}
      />
      <path className="pechi-duga" d={dugaD} />

      {/* Радиус и точки. */}
      {arka.vid === 'centr' ? (
        <g>
          {podrobno ? (
            <polygon
              className="pechi-treugolnik"
              points={`${X(0)},${Y(h)} ${X(0)},${Y(0)} ${X(cx)},${Y(0)}`}
            />
          ) : null}
          <line className="pechi-radius" x1={X(cx)} y1={Y(0)} x2={X(0)} y2={Y(h)} />
          {podrobno ? (
            <polyline
              className="pechi-pryamoy"
              points={`${X(0)},${Y(0) - 10} ${X(0) + 10},${Y(0) - 10} ${X(0) + 10},${Y(0)}`}
            />
          ) : null}
          <text
            className="pechi-r"
            x={X(cx * 0.22) + 9}
            y={Y(h * 0.78)}
            textAnchor="start"
            dominantBaseline="central"
          >
            R
          </text>
          <circle className="pechi-tochka" cx={X(cx)} cy={Y(0)} r={2.8} />
          {bukva(0, h, 'A', -12, -8)}
          {bukva(0, 0, 'B', -12, 12)}
          {bukva(cx, 0, 'C', 0, -12)}
          {bukva(w, 0, 'D', 12, 12)}
        </g>
      ) : (
        <g>
          {podrobno ? (
            <polygon
              className="pechi-treugolnik"
              points={`${X(cx)},${Y(cy)} ${X(cx)},${Y(h)} ${X(w)},${Y(h)}`}
            />
          ) : null}
          <line className="pechi-vspom" x1={X(0)} y1={Y(h)} x2={X(w)} y2={Y(h)} />
          <line className="pechi-vspom" x1={X(cx)} y1={Y(cy)} x2={X(cx)} y2={Y(arka.H)} />
          <line className="pechi-radius" x1={X(cx)} y1={Y(cy)} x2={X(w)} y2={Y(h)} />
          {podrobno ? (
            <polyline
              className="pechi-pryamoy"
              points={`${X(cx)},${Y(h) + 9} ${X(cx) + 9},${Y(h) + 9} ${X(cx) + 9},${Y(h)}`}
            />
          ) : null}
          <text
            className="pechi-r"
            x={X(cx + (w - cx) * 0.55) + 6}
            y={Y(cy + (h - cy) * 0.55) + 12}
            textAnchor="start"
            dominantBaseline="central"
          >
            R
          </text>
          <circle className="pechi-tochka" cx={X(cx)} cy={Y(cy)} r={2.8} />
          {bukva(0, h, 'A', -10, -11)}
          {bukva(w, h, 'B', 11, -11)}
          {bukva(cx, arka.H, 'M', 0, -12)}
          {bukva(cx, h, 'H', -11, 11)}
          {bukva(cx, cy, 'O', -12, 8)}
        </g>
      )}

      {/* Размеры. */}
      <g className="pechi-vynosnye">
        <line x1={X(0) - 4} y1={Y(h)} x2={X(0) - (sleva - 14)} y2={Y(h)} />
        <line x1={X(0)} y1={Y(0) + 4} x2={X(0)} y2={Y(0) + 34} />
        <line x1={X(w)} y1={Y(0) + 4} x2={X(w)} y2={Y(0) + 34} />
        <line x1={X(0) - 4} y1={Y(0)} x2={X(0) - (sleva - 14)} y2={Y(0)} />
        {arka.vid === 'segment' ? (
          <line x1={X(cx) - 4} y1={Y(arka.H)} x2={X(0) - (sleva - 14)} y2={Y(arka.H)} />
        ) : null}
      </g>
      <Razmer
        x1={X(0) - 20}
        y1={Y(0)}
        x2={X(0) - 20}
        y2={Y(h)}
        tekst={String(h)}
        dx={-8}
        anchor="end"
      />
      {arka.vid === 'segment' ? (
        <Razmer
          x1={X(0) - 66}
          y1={Y(0)}
          x2={X(0) - 66}
          y2={Y(arka.H)}
          tekst={String(arka.H)}
          dx={-8}
          anchor="end"
        />
      ) : null}
      <Razmer x1={X(0)} y1={Y(0) + 26} x2={X(w)} y2={Y(0) + 26} tekst={String(w)} dy={-11} />

      {/* Выноски, как на рисунке ФИПИ. */}
      <g className="pechi-vynoska">
        <line x1={X(vx)} y1={Y(vy)} x2={pravo} y2={Y(vy) - 26} />
        <line x1={pravo} y1={Y(vy) - 26} x2={pravo + 96} y2={Y(vy) - 26} />
        <line x1={X(w * 0.62)} y1={Y(dvH * 0.4)} x2={pravo} y2={Y(dvH * 0.4) - 22} />
        <line x1={pravo} y1={Y(dvH * 0.4) - 22} x2={pravo + 96} y2={Y(dvH * 0.4) - 22} />
      </g>
      <text className="pechi-podpis" x={pravo + 48} y={Y(vy) - 32} textAnchor="middle">
        арка кожуха
      </text>
      <text className="pechi-podpis" x={pravo + 48} y={Y(dvH * 0.4) - 28} textAnchor="middle">
        дверца топки
      </text>
    </svg>
  );
}
