import type { ReactNode } from 'react';
import { punkt } from '@/lib/oge/plan-mestnosti/geometriya';
import type { Karta, Orientir } from '@/lib/oge/plan-mestnosti/tipy';
import type { Nomera } from '@/lib/oge/plan-mestnosti/zadachi';

/** Поле вокруг карты, px: сверху — место под метки пунктов. */
const POLE = { verkh: 40, niz: 18, bok: 18 };
/** Ширина условных обозначений справа, px. */
const LEGENDA = 196;
/** Шаг строк условных обозначений, px. */
const STROKA = 34;

/** Единица карты в px: карта — около 600 × 520, не больше. */
const edinica = (karta: Karta) => Math.min(600 / karta.w, 520 / karta.h);

/** Сглаженная линия через точки (Catmull-Rom → кривые Безье). */
function gladko(t: readonly (readonly [number, number])[]): string {
  let d = `M ${t[0]![0]} ${t[0]![1]}`;
  for (let i = 0; i < t.length - 1; i += 1) {
    const p0 = t[Math.max(i - 1, 0)]!;
    const p1 = t[i]!;
    const p2 = t[i + 1]!;
    const p3 = t[Math.min(i + 2, t.length - 1)]!;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Ёлочка с центром основания кроны в (x, y). */
function Yolka({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <line x1={x} y1={y + 4} x2={x} y2={y + 8} />
      <polygon points={`${x},${y - 9} ${x - 6.5},${y + 4.5} ${x + 6.5},${y + 4.5}`} />
    </g>
  );
}

/** Домик: конюшня, мельница, ферма, пасека. */
function Domik({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <polygon
        points={`${x - 8},${y + 7} ${x - 8},${y - 2} ${x},${y - 9} ${x + 8},${y - 2} ${x + 8},${y + 7}`}
      />
      <rect x={x - 2.5} y={y + 1} width={5} height={6} />
    </g>
  );
}

/** Мост: перила по обе стороны дороги, концы разведены. */
function Most({ x, y, os }: { x: number; y: number; os: 'h' | 'v' }) {
  const perila = [-1, 1].map((s) => {
    const p: [number, number][] = [
      [-14, 4],
      [-10, 0],
      [10, 0],
      [14, 4],
    ];
    const t = p.map(([a, b]) => (os === 'h' ? [x + a, y + s * (7 + b)] : [x + s * (7 + b), y + a]));
    return t.map((q) => q.join(',')).join(' ');
  });
  return (
    <g>
      {perila.map((pts, i) => (
        <polyline key={i} points={pts} />
      ))}
    </g>
  );
}

/** Ёлки леса — по одному шаблону вокруг центра. */
const LES: readonly (readonly [number, number])[] = [
  [0, 0],
  [-0.62, -0.32],
  [0.6, -0.38],
  [-0.3, 0.55],
  [0.42, 0.5],
  [-0.92, 0.3],
  [0.95, 0.15],
  [0.05, -0.75],
];

/**
 * План местности — как на рисунке ФИПИ: шоссе сплошной линией,
 * просёлки пунктиром, пункты — метки с номерами, ориентиры (пруд,
 * река с мостами, лес, поле, постройка), справа условные обозначения,
 * стрелка на север и, у карты на клетках, сторона клетки в километрах.
 *
 * Рисуется из данных карты (lib/oge/plan-mestnosti): ни одного числа
 * руками. Цвета — токены чертежей (--chertezh-*): тёмная тема меняет их
 * сама. Без состояния — годится и для Разбора, и для тренажёра.
 */
export function KartaMestnosti({
  karta,
  nomera,
  podpis,
}: {
  karta: Karta;
  nomera: Nomera;
  /** Подпись для чтения с экрана. */
  podpis?: string;
}) {
  const K = edinica(karta);
  const shirina = karta.w * K;
  const vysota = karta.h * K;
  const X = (x: number) => POLE.bok + x * K;
  const Y = (y: number) => POLE.verkh + y * K;
  const elementy = (tip: Orientir['tip']) => karta.orientiry.filter((o) => o.tip === tip);

  const legenda: { ikonka: ReactNode; tekst: string }[] = [];
  const lx = POLE.bok * 2 + shirina;
  const ly = (i: number) => POLE.verkh + 54 + i * STROKA;
  const iks = (dx: number) => lx + dx;
  const dobavit = (tekst: string, ikonka: (y: number) => ReactNode) =>
    legenda.push({ ikonka: ikonka(ly(legenda.length)), tekst });

  dobavit('шоссе', (y) => (
    <line className="pm-karta__shosse" x1={iks(0)} y1={y} x2={iks(40)} y2={y} />
  ));
  dobavit(karta.legendaProsyolka, (y) => (
    <line className="pm-karta__prosyolok" x1={iks(0)} y1={y} x2={iks(40)} y2={y} />
  ));
  if (karta.reka !== undefined) {
    dobavit('река', (y) => (
      <path className="pm-karta__reka" d={`M ${iks(0)} ${y + 3} q 10 -10 20 -3 t 20 -3`} />
    ));
    dobavit('мост', (y) => (
      <g className="pm-karta__most">
        <Most x={iks(20)} y={y} os="h" />
      </g>
    ));
  }
  for (const imya of new Set(elementy('prud').map((o) => (o.tip === 'prud' ? o.imya : '')))) {
    dobavit(imya, (y) => <ellipse className="pm-karta__prud" cx={iks(20)} cy={y} rx={17} ry={8} />);
  }
  if (elementy('les').length > 0) {
    dobavit('лес', (y) => (
      <g className="pm-karta__les">
        <Yolka x={iks(10)} y={y - 1} />
        <Yolka x={iks(24)} y={y - 3} />
        <Yolka x={iks(36)} y={y} />
      </g>
    ));
  }
  if (elementy('pole').length > 0) {
    dobavit('поле', (y) => (
      <g className="pm-karta__pole">
        <rect x={iks(2)} y={y - 9} width={36} height={18} />
        {[-4, 1, 6].map((d) => (
          <line key={d} x1={iks(5)} y1={y + d} x2={iks(35)} y2={y + d} />
        ))}
      </g>
    ));
  }
  for (const imya of new Set(elementy('zdanie').map((o) => (o.tip === 'zdanie' ? o.imya : '')))) {
    dobavit(imya, (y) => (
      <g className="pm-karta__zdanie">
        <Domik x={iks(20)} y={y} />
      </g>
    ));
  }

  const vsegoY = Math.max(
    POLE.verkh + vysota + POLE.niz,
    ly(legenda.length) + (karta.setka === null ? 0 : 50),
  );
  const W = lx + LEGENDA;

  const setka: ReactNode[] = [];
  if (karta.setka !== null) {
    for (let i = 0; i <= karta.w; i += 1) {
      setka.push(<line key={`v${i}`} x1={X(i)} y1={Y(0)} x2={X(i)} y2={Y(karta.h)} />);
    }
    for (let j = 0; j <= karta.h; j += 1) {
      setka.push(<line key={`h${j}`} x1={X(0)} y1={Y(j)} x2={X(karta.w)} y2={Y(j)} />);
    }
  }

  const liniya = (a: string, b: string) => {
    const p = punkt(karta, a);
    const q = punkt(karta, b);
    return { x1: X(p.x), y1: Y(p.y), x2: X(q.x), y2: Y(q.y) };
  };

  return (
    <svg
      className="pm-karta"
      viewBox={`0 0 ${W.toFixed(0)} ${vsegoY.toFixed(0)}`}
      role="img"
      aria-label={podpis ?? 'План местности'}
    >
      {setka.length > 0 ? <g className="pm-karta__setka">{setka}</g> : null}

      {elementy('pole').map((o, i) =>
        o.tip === 'pole' ? (
          <g key={`pole${i}`} className="pm-karta__pole">
            <rect x={X(o.x)} y={Y(o.y)} width={o.w * K} height={o.h * K} rx={4} />
            {Array.from({ length: Math.floor((o.h * K - 6) / 9) }, (_, k) => (
              <line
                key={k}
                x1={X(o.x) + 6}
                y1={Y(o.y) + 7 + k * 9}
                x2={X(o.x + o.w) - 6}
                y2={Y(o.y) + 7 + k * 9}
              />
            ))}
          </g>
        ) : null,
      )}

      {elementy('prud').map((o, i) =>
        o.tip === 'prud' ? (
          <ellipse
            key={`prud${i}`}
            className="pm-karta__prud"
            cx={X(o.x)}
            cy={Y(o.y)}
            rx={o.rx * K}
            ry={o.ry * K}
            transform={`rotate(${o.ugol ?? 0} ${X(o.x)} ${Y(o.y)})`}
          />
        ) : null,
      )}

      {karta.reka === undefined ? null : (
        <g className="pm-karta__reka">
          <path d={gladko(karta.reka.tochki.map(([x, y]) => [X(x), Y(y)] as const))} />
        </g>
      )}

      <g className="pm-karta__prosyolki">
        {karta.dorogi
          .filter((d) => d.vid === 'prosyolok')
          .map((d) => (
            <line key={`${d.a}-${d.b}`} className="pm-karta__prosyolok" {...liniya(d.a, d.b)} />
          ))}
      </g>

      <g className="pm-karta__les">
        {elementy('les').flatMap((o, i) =>
          o.tip === 'les'
            ? LES.map(([dx, dy], k) => (
                <Yolka key={`${i}-${k}`} x={X(o.x + dx * o.r)} y={Y(o.y + dy * o.r)} />
              ))
            : [],
        )}
      </g>

      <g>
        {(karta.khvosty ?? []).map(([x1, y1, x2, y2], i) => (
          <line
            key={`kh${i}`}
            className="pm-karta__shosse"
            x1={X(x1)}
            y1={Y(y1)}
            x2={X(x2)}
            y2={Y(y2)}
          />
        ))}
        {karta.dorogi
          .filter((d) => d.vid === 'shosse')
          .map((d) => (
            <line key={`${d.a}-${d.b}`} className="pm-karta__shosse" {...liniya(d.a, d.b)} />
          ))}
      </g>

      {karta.reka === undefined ? null : (
        <g className="pm-karta__most">
          {karta.reka.mosty.map((m, i) => (
            <Most key={i} x={X(m.x)} y={Y(m.y)} os={m.os} />
          ))}
        </g>
      )}

      <g className="pm-karta__zdanie">
        {elementy('zdanie').map((o, i) => (
          <Domik key={i} x={X(o.x)} y={Y(o.y)} />
        ))}
      </g>

      {/* Пункты: точка на дороге и метка с номером над ней. */}
      <g className="pm-karta__punkty">
        {karta.punkty.map((p) => {
          const x = X(p.x);
          const y = Y(p.y);
          return (
            <g key={p.id}>
              <path d={`M ${x} ${y} L ${x - 12} ${y - 17} A 13 13 0 1 1 ${x + 12} ${y - 17} Z`} />
              <circle className="pm-karta__tochka" cx={x} cy={y} r={2.6} />
              <text x={x} y={y - 22} dominantBaseline="central" textAnchor="middle">
                {nomera[p.id]}
              </text>
            </g>
          );
        })}
      </g>

      {/* Условные обозначения — справа, как у ФИПИ. */}
      <g className="pm-karta__legenda">
        <g className="pm-karta__sever">
          <line x1={iks(20)} y1={POLE.verkh + 24} x2={iks(20)} y2={POLE.verkh - 6} />
          <polygon
            points={`${iks(20)},${POLE.verkh - 14} ${iks(14)},${POLE.verkh - 2} ${iks(26)},${POLE.verkh - 2}`}
          />
        </g>
        <text className="pm-karta__bukva" x={iks(34)} y={POLE.verkh + 2} dominantBaseline="central">
          С
        </text>
        {legenda.map((l, i) => (
          <g key={i}>
            {l.ikonka}
            {/* Длинная подпись («лесная дорожка, тропинка») — в две строки. */}
            {l.tekst.length > 18 && l.tekst.includes(', ') ? (
              l.tekst.split(', ').map((s, k, a) => (
                <text
                  key={k}
                  className="pm-karta__podpis"
                  x={iks(54)}
                  y={ly(i) + (k - (a.length - 1) / 2) * 17}
                  dominantBaseline="central"
                >
                  {k < a.length - 1 ? `${s},` : s}
                </text>
              ))
            ) : (
              <text className="pm-karta__podpis" x={iks(54)} y={ly(i)} dominantBaseline="central">
                {l.tekst}
              </text>
            )}
          </g>
        ))}
        {karta.setka === null ? null : (
          <g>
            <line
              className="pm-karta__mera"
              x1={iks(0)}
              y1={ly(legenda.length) + 6}
              x2={iks(K)}
              y2={ly(legenda.length) + 6}
            />
            <text
              className="pm-karta__podpis"
              x={iks(K + 12)}
              y={ly(legenda.length) + 6}
              dominantBaseline="central"
            >
              {String(karta.setka).replace('.', ',')} км
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
