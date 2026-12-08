/**
 * Размерная линия чертежа: отрезок со стрелками на концах и подпись
 * посередине. Общая для схемы парилки и чертежа печи (pechi.css:
 * .pechi-razmer). Координаты — в единицах рисунка.
 */
export function Razmer({
  x1,
  y1,
  x2,
  y2,
  tekst,
  dx = 0,
  dy = 0,
  anchor = 'middle',
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tekst: string;
  /** Сдвиг подписи от середины линии. */
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const dl = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / dl;
  const uy = (y2 - y1) / dl;
  /** Стрелка в точке (x, y), остриём по направлению (sx, sy). */
  const strelka = (x: number, y: number, sx: number, sy: number) => {
    const d = 8;
    const s = 3.2;
    return `${x},${y} ${x - sx * d - sy * s},${y - sy * d + sx * s} ${x - sx * d + sy * s},${y - sy * d - sx * s}`;
  };
  return (
    <g className="pechi-razmer">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <polygon points={strelka(x1, y1, -ux, -uy)} />
      <polygon points={strelka(x2, y2, ux, uy)} />
      <text
        className="pechi-chislo"
        x={(x1 + x2) / 2 + dx}
        y={(y1 + y2) / 2 + dy}
        textAnchor={anchor}
        dominantBaseline="central"
      >
        {tekst}
      </text>
    </g>
  );
}
