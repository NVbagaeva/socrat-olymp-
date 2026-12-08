import { A, raskroy } from '@/lib/oge/listy-bumagi/formaty';
import type { Raskladka } from '@/lib/oge/listy-bumagi/tipy';

/** Масштаб: единица раскроя (короткая сторона А0 = 1000) → единицы рисунка. */
const S = 0.42;
/** Поля: слева, сверху (место под ножницы), снизу. */
const PX = 12;
const PY = 44;
const PN = 14;
/** Место справа под подпись «А0» со стрелкой. */
const PRAVO = 150;

/**
 * Лист А0, разрезанный на листы меньших форматов, — как рисунок ФИПИ:
 * сплошной контур, пунктир разрезов, подписи форматов в кусках
 * (размер подписи — по размеру куска), справа «А0» со стрелкой,
 * над первым разрезом — ножницы.
 *
 * Рисуется из раскладки (lib/oge/listy-bumagi): пропорции точные, ни
 * одного числа руками. Без состояния — годится и для серверной
 * страницы, и для тренажёра.
 */
export function ListA0({ raskladka, podpis }: { raskladka: Raskladka; podpis?: string }) {
  const r = raskroy(raskladka);
  const w = r.w * S;
  const h = r.h * S;
  const X = (x: number) => PX + x * S;
  const Y = (y: number) => PY + y * S;
  const pervyy = r.razrezy[0];
  const nx = pervyy === undefined ? PX + w / 2 : X(pervyy.x1);
  const strelkaY = PY + h * 0.55;

  return (
    <svg
      className="oge-listy"
      viewBox={`0 0 ${Math.round(PX + w + PRAVO)} ${Math.round(PY + h + PN)}`}
      role="img"
      aria-label={podpis ?? 'Лист А0, разрезанный на листы меньших форматов'}
    >
      <rect className="oge-listy__list" x={PX} y={PY} width={w} height={h} />

      <g className="oge-listy__razrezy">
        {r.razrezy.map((l, i) => (
          <line key={i} x1={X(l.x1)} y1={Y(l.y1)} x2={X(l.x2)} y2={Y(l.y2)} />
        ))}
      </g>

      <rect className="oge-listy__kontur" x={PX} y={PY} width={w} height={h} />

      <g className="oge-listy__formaty">
        {r.kuski
          .filter((k) => k.format !== null)
          .map((k) => {
            const razmer = Math.min(78, Math.max(13, Math.min(k.w, k.h) * S * 0.36));
            return (
              <text
                key={k.format}
                x={X(k.x + k.w / 2)}
                y={Y(k.y + k.h / 2)}
                fontSize={razmer.toFixed(1)}
                dominantBaseline="central"
                textAnchor="middle"
              >
                {A(k.format!)}
              </text>
            );
          })}
      </g>

      {/* Ножницы над первым разрезом — как у ФИПИ. */}
      <g className="oge-listy__nozhnicy" aria-hidden="true">
        <circle cx={nx - 7} cy={PY - 31} r={6} />
        <circle cx={nx + 7} cy={PY - 31} r={6} />
        <line x1={nx - 4} y1={PY - 26} x2={nx + 3} y2={PY - 3} />
        <line x1={nx + 4} y1={PY - 26} x2={nx - 3} y2={PY - 3} />
      </g>

      <g className="oge-listy__a0">
        <text x={PX + w + PRAVO / 2 + 6} y={strelkaY - 14} textAnchor="middle">
          {A(0)}
        </text>
        <line x1={PX + w + PRAVO - 10} y1={strelkaY + 14} x2={PX + w + 14} y2={strelkaY + 14} />
        <path
          d={`M ${PX + w + 8} ${strelkaY + 14} l 12 -5 v 10 z`}
          className="oge-listy__nakonechnik"
        />
      </g>
    </svg>
  );
}
