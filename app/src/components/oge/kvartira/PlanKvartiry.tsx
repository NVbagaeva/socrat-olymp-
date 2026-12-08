import { centr, kartaKletok, steny } from '@/lib/oge/kvartira/geometriya';
import type { Dver, Plan } from '@/lib/oge/kvartira/tipy';
import type { Nomera } from '@/lib/oge/kvartira/zadachi';

/** Клетка в единицах рисунка. */
const K = 20;
/** Поле вокруг плана, в клетках. */
const POLE = 1;
/** Место под условные обозначения справа, в клетках. */
const LEGENDA = 7;

/**
 * План квартиры на клетках — как на рисунке ФИПИ: сетка, стены,
 * двери со створкой, окна двойной линией, номера помещений в кружках,
 * справа условные обозначения (дверь, сторона клетки, окно).
 *
 * Рисуется из данных плана (lib/oge/kvartira): ни одного числа
 * руками. Без состояния и обработчиков — годится и для серверной
 * страницы (Разбор), и для тренажёра.
 */
export function PlanKvartiry({
  plan,
  nomera,
  podsvetka = [],
  podpis,
}: {
  plan: Plan;
  nomera: Nomera;
  /** Помещения, которые закрасить (разбор: «вот эта комната»). */
  podsvetka?: readonly string[];
  /** Подпись для чтения с экрана. */
  podpis?: string;
}) {
  const karta = kartaKletok(plan);
  const W = plan.w + 2 * POLE + LEGENDA;
  const H = Math.max(plan.h + 2 * POLE, 9);
  const X = (x: number) => (x + POLE) * K;
  const Y = (y: number) => (y + POLE) * K;

  /** Створка двери: от начала проёма, под 30° в сторону помещения vnutr. */
  function stvorka(d: Dver) {
    /* Клетка под горизонтальным проёмом (справа от вертикального) — в
       помещении vnutr: створка идёт туда, иначе — в другую сторону. */
    const vperyod = karta[d.y]?.[d.x] === d.vnutr;
    const s = vperyod ? 1 : -1;
    const dl = d.dl;
    const ugol = Math.PI / 6;
    if (d.os === 'h') {
      return {
        x1: X(d.x),
        y1: Y(d.y),
        x2: X(d.x + dl * Math.cos(ugol)),
        y2: Y(d.y + s * dl * Math.sin(ugol)),
      };
    }
    return {
      x1: X(d.x),
      y1: Y(d.y),
      x2: X(d.x + s * dl * Math.sin(ugol)),
      y2: Y(d.y + dl * Math.cos(ugol)),
    };
  }

  const setka: React.ReactNode[] = [];
  for (let i = 0; i <= plan.w + 2 * POLE + LEGENDA; i += 1) {
    setka.push(<line key={`v${i}`} x1={i * K} y1={0} x2={i * K} y2={H * K} />);
  }
  for (let j = 0; j <= H; j += 1) {
    setka.push(<line key={`h${j}`} x1={0} y1={j * K} x2={W * K} y2={j * K} />);
  }

  const lx = plan.w + POLE + 2;
  return (
    <svg
      className="oge-plan"
      viewBox={`0 0 ${W * K} ${H * K}`}
      role="img"
      aria-label={podpis ?? 'План квартиры на клетчатой бумаге'}
    >
      <g className="oge-plan__setka">{setka}</g>

      {podsvetka.length > 0 ? (
        <g className="oge-plan__podsvetka">
          {plan.pomeshcheniya
            .filter((p) => podsvetka.includes(p.id))
            .flatMap((p) =>
              p.ploshchadi.map(([x, y, w, h], i) => (
                <rect key={`${p.id}${i}`} x={X(x)} y={Y(y)} width={w * K} height={h * K} />
              )),
            )}
        </g>
      ) : null}

      <g className="oge-plan__okna">
        {plan.okna.map((o, i) =>
          o.os === 'h' ? (
            <rect key={i} x={X(o.x)} y={Y(o.y) - K * 0.14} width={o.dl * K} height={K * 0.28} />
          ) : (
            <rect key={i} x={X(o.x) - K * 0.14} y={Y(o.y)} width={K * 0.28} height={o.dl * K} />
          ),
        )}
      </g>

      <g className="oge-plan__steny">
        {steny(plan).map((s, i) => (
          <line
            key={i}
            x1={X(s.x)}
            y1={Y(s.y)}
            x2={X(s.os === 'h' ? s.x + s.dl : s.x)}
            y2={Y(s.os === 'v' ? s.y + s.dl : s.y)}
          />
        ))}
      </g>

      <g className="oge-plan__dveri">
        {[...plan.dveri, plan.vkhod].map((d, i) => (
          <line key={i} {...stvorka(d)} />
        ))}
      </g>

      <g className="oge-plan__nomera">
        {plan.pomeshcheniya.map((p) => {
          const c = centr(p);
          return (
            <g key={p.id}>
              <circle cx={X(c.x)} cy={Y(c.y)} r={K * 0.85} />
              <text x={X(c.x)} y={Y(c.y)} dominantBaseline="central" textAnchor="middle">
                {nomera[p.id]}
              </text>
            </g>
          );
        })}
      </g>

      {/* Условные обозначения — как у ФИПИ, справа от плана. */}
      <g className="oge-plan__legenda">
        <g className="oge-plan__dveri">
          <line
            x1={X(lx)}
            y1={Y(1)}
            x2={X(lx + 2 * Math.cos(Math.PI / 6))}
            y2={Y(1 - 2 * Math.sin(Math.PI / 6))}
          />
        </g>
        <g className="oge-plan__steny">
          <line x1={X(lx - 1)} y1={Y(1)} x2={X(lx)} y2={Y(1)} />
          <line x1={X(lx + 2)} y1={Y(1)} x2={X(lx + 3)} y2={Y(1)} />
          <line x1={X(lx + 1)} y1={Y(3)} x2={X(lx + 2)} y2={Y(3)} />
        </g>
        <g className="oge-plan__okna">
          <rect x={X(lx - 1)} y={Y(6) - K * 0.14} width={4 * K} height={K * 0.28} />
        </g>
        <text className="oge-plan__podpis" x={X(lx + 1)} y={Y(2)} textAnchor="middle">
          дверь
        </text>
        <text className="oge-plan__podpis" x={X(lx + 1.5)} y={Y(4.2)} textAnchor="middle">
          {String(plan.kletka).replace('.', ',')} м
        </text>
        <text className="oge-plan__podpis" x={X(lx + 1)} y={Y(7.3)} textAnchor="middle">
          окно
        </text>
      </g>
    </svg>
  );
}
