import type { ReactNode } from 'react';
import { chislo } from '@/lib/oge/chisla';
import {
  kontur,
  storonyKontura,
  vorotaKakChast,
  type Rasstoyanie,
  type Tochka,
} from '@/lib/oge/uchastok/geometriya';
import type { Obekt, Plan, Pryamougolnik, Znachok } from '@/lib/oge/uchastok/tipy';
import type { Nomera } from '@/lib/oge/uchastok/zadachi';

/** Клетка в единицах рисунка. */
const K = 24;
/** Поле вокруг участка, в клетках: сетка ФИПИ выходит за забор. */
const POLE = 1;
/** Место под условные обозначения справа, в клетках. */
const LEGENDA = 5;

/** Строения рисуются залитым контуром; цветник — контуром без заливки. */
const ZALITYE = new Set(['dom', 'garazh', 'saray', 'banya', 'teplica', 'besedka', 'mangal']);

const X = (x: number) => (x + POLE) * K;
const Y = (y: number) => (y + POLE) * K;

function put(t: readonly Tochka[]): string {
  return `${t.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${X(x)} ${Y(y)}`).join(' ')} Z`;
}

/** Плитки, покрывающие дорожки и площадки: сторона — plitka см. */
function plitki(plan: Plan): [number, number][] {
  const t = plan.plitka / 100 / plan.kletka;
  const vse = new Map<string, [number, number]>();
  const chasti: Pryamougolnik[] = [...plan.dorozhki, ...plan.ploshchadki.flatMap((p) => p.chasti)];
  for (const [x, y, w, h] of chasti) {
    for (let j = 0; j < Math.round(h / t); j += 1) {
      for (let i = 0; i < Math.round(w / t); i += 1) {
        const px = x + i * t;
        const py = y + j * t;
        vse.set(`${px}:${py}`, [px, py]);
      }
    }
  }
  return [...vse.values()];
}

/* ── Значки: дерево, ель, морковь, цветок (в клетках от центра) ── */

function Znak({ z }: { z: Znachok }) {
  const cx = X(z.x);
  const cy = Y(z.y);
  const u = K / 19;
  switch (z.tip) {
    case 'yablonya':
      return (
        <g className="uch-plan__derevo">
          <line x1={cx} y1={cy + 2 * u} x2={cx} y2={cy + 13 * u} className="uch-plan__stvol" />
          <circle cx={cx - 4 * u} cy={cy - 1 * u} r={6 * u} />
          <circle cx={cx + 4 * u} cy={cy - 1 * u} r={6 * u} />
          <circle cx={cx} cy={cy - 6 * u} r={7 * u} />
        </g>
      );
    case 'el':
      return (
        <g className="uch-plan__derevo">
          <line x1={cx} y1={cy + 6 * u} x2={cx} y2={cy + 13 * u} className="uch-plan__stvol" />
          <path
            d={`M${cx} ${cy - 13 * u} L${cx + 6 * u} ${cy - 3 * u} L${cx - 6 * u} ${cy - 3 * u} Z M${cx} ${cy - 7 * u} L${cx + 9 * u} ${cy + 7 * u} L${cx - 9 * u} ${cy + 7 * u} Z`}
          />
        </g>
      );
    case 'morkov':
      return (
        <g className="uch-plan__morkov">
          {[-5, 5].map((d) => (
            <g key={d}>
              <path
                className="uch-plan__botva"
                d={`M${cx + d * u} ${cy - 6 * u} l${-3 * u} ${-6 * u} M${cx + d * u} ${cy - 6 * u} l0 ${-7 * u} M${cx + d * u} ${cy - 6 * u} l${3 * u} ${-6 * u}`}
              />
              <path
                d={`M${cx + (d - 3.5) * u} ${cy - 6 * u} L${cx + (d + 3.5) * u} ${cy - 6 * u} L${cx + d * u} ${cy + 11 * u} Z`}
              />
            </g>
          ))}
        </g>
      );
    case 'cvetok':
      return (
        <g className="uch-plan__cvetok">
          <path className="uch-plan__botva" d={`M${cx} ${cy} L${cx} ${cy + 12 * u}`} />
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={cx + 5 * u * Math.sin((a * Math.PI) / 180)}
              cy={cy - 4 * u - 5 * u * Math.cos((a * Math.PI) / 180)}
              r={4 * u}
            />
          ))}
          <circle className="uch-plan__serdce" cx={cx} cy={cy - 4 * u} r={2.5 * u} />
        </g>
      );
  }
}

/* ── Забор и ворота ───────────────────────────────────────────── */

function Zabor({ plan }: { plan: Plan }) {
  const { w, h } = plan;
  const [vx, vy, vw, vh] = vorotaKakChast(plan);
  /* Обход по часовой стрелке от левого верхнего угла; разрыв — ворота. */
  const ugly: Tochka[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const s = plan.vorota.storona;
  const nachalo: Tochka =
    s === 'verkh' ? [vx + vw, 0] : s === 'pravo' ? [w, vy + vh] : s === 'niz' ? [vx, h] : [0, vy];
  const konec: Tochka =
    s === 'verkh' ? [vx, 0] : s === 'pravo' ? [w, vy] : s === 'niz' ? [vx + vw, h] : [0, vy + vh];
  const posle = { verkh: 1, pravo: 2, niz: 3, levo: 0 }[s];
  const tochki: Tochka[] = [nachalo];
  for (let i = 1; i <= 4; i += 1) tochki.push(ugly[(posle + i - 1) % 4]!);
  tochki.push(konec);
  const d = tochki.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${X(x)} ${Y(y)}`).join(' ');

  /* Створки — короткие косые черты наружу, надпись «ворота» за ними. */
  const naruzhu = ({ verkh: [0, -1], niz: [0, 1], levo: [-1, 0], pravo: [1, 0] } as const)[s];
  const mid: Tochka = [vx + vw / 2, vy + vh / 2];
  const stvorka = (p: Tochka) => {
    const kSeredine: Tochka = [Math.sign(mid[0] - p[0]), Math.sign(mid[1] - p[1])];
    return {
      x1: X(p[0]),
      y1: Y(p[1]),
      x2: X(p[0] + naruzhu[0] * 0.36 + kSeredine[0] * 0.22),
      y2: Y(p[1] + naruzhu[1] * 0.36 + kSeredine[1] * 0.22),
    };
  };
  /* Надпись — в поле за забором, по центру ворот. */
  const tx = X(mid[0] + naruzhu[0] * 0.66);
  const ty = Y(mid[1] + naruzhu[1] * 0.66);
  const vert = s === 'levo' || s === 'pravo';
  return (
    <g>
      <path className="uch-plan__zabor" d={d} />
      <g className="uch-plan__stvorki">
        <line {...stvorka(nachalo)} />
        <line {...stvorka(konec)} />
      </g>
      <text
        className="uch-plan__podpis"
        x={tx}
        y={ty}
        textAnchor="middle"
        dominantBaseline="central"
        transform={vert ? `rotate(-90 ${tx} ${ty})` : undefined}
      >
        ворота
      </text>
    </g>
  );
}

/* ── Отрезок расстояния и стороны контура для разбора ─────────── */

function Otrezok({ r }: { r: Rasstoyanie }) {
  const [ax, ay] = r.a;
  const [bx, by] = r.b;
  const diag = r.dx > 0 && r.dy > 0;
  const metka = (x: number, y: number, t: string, key: string) => (
    <text
      key={key}
      className="uch-plan__metka"
      x={X(x)}
      y={Y(y)}
      textAnchor="middle"
      dominantBaseline="central"
    >
      {t}
    </text>
  );
  if (!diag) {
    const L = r.dx + r.dy;
    const vert = r.dx === 0;
    return (
      <g className="uch-plan__otrezok">
        <line x1={X(ax)} y1={Y(ay)} x2={X(bx)} y2={Y(by)} />
        <circle cx={X(ax)} cy={Y(ay)} r={3} />
        <circle cx={X(bx)} cy={Y(by)} r={3} />
        {metka(
          (ax + bx) / 2 + (vert ? 0.75 : 0),
          (ay + by) / 2 - (vert ? 0 : 0.45),
          `${chislo(L)} кл.`,
          'L',
        )}
      </g>
    );
  }
  /* Прямой угол C — на одной горизонтали с A и вертикали с B. */
  const cx = bx;
  const cy = ay;
  const sx = Math.sign(bx - ax);
  const sy = Math.sign(by - ay);
  return (
    <g className="uch-plan__otrezok">
      <path
        className="uch-plan__katet"
        d={`M${X(ax)} ${Y(ay)} L${X(cx)} ${Y(cy)} L${X(bx)} ${Y(by)}`}
      />
      <line x1={X(ax)} y1={Y(ay)} x2={X(bx)} y2={Y(by)} />
      {[r.a, r.b].map(([x, y], i) => (
        <circle key={i} cx={X(x)} cy={Y(y)} r={3} />
      ))}
      {metka(ax - sx * 0.45, ay - sy * 0.4, 'A', 'A')}
      {metka(bx + sx * 0.45, by + sy * 0.4, 'B', 'B')}
      {metka(cx + sx * 0.4, cy - sy * 0.4, 'C', 'C')}
      {metka((ax + cx) / 2, cy - sy * 0.45, chislo(r.dx), 'dx')}
      {metka(cx + sx * 0.5, (cy + by) / 2, chislo(r.dy), 'dy')}
    </g>
  );
}

function StoronyKontura({ chasti }: { chasti: readonly Pryamougolnik[] }) {
  const t = kontur(chasti);
  const dl = storonyKontura(t);
  return (
    <g>
      <path className="uch-plan__kontur" d={put(t)} />
      {t.map(([x, y], i) => {
        const [x2, y2] = t[(i + 1) % t.length]!;
        const ux = Math.sign(x2 - x);
        const uy = Math.sign(y2 - y);
        /* Обход по часовой стрелке: наружу — влево по ходу. Короткие
           стороны уступа подписаны внутри, иначе подписи сталкиваются. */
        const n = dl[i]! <= 1.5 ? -0.42 : 0.42;
        const mx = (x + x2) / 2 + uy * n;
        const my = (y + y2) / 2 - ux * n;
        return (
          <text
            key={i}
            className="uch-plan__metka"
            x={X(mx)}
            y={Y(my)}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {chislo(dl[i]!)}
          </text>
        );
      })}
    </g>
  );
}

/**
 * План участка на клетках — как на рисунке ФИПИ: сетка, забор с
 * воротами, строения, огород пунктиром, дорожки и площадки плиткой,
 * деревья, номера в кружках, справа условные обозначения и масштаб.
 *
 * Рисуется из данных плана (lib/oge/uchastok): ни одного числа руками.
 * Без состояния — годится и для серверной страницы (Разбор), и для
 * тренажёра. В разборе можно подсветить объекты, показать отрезок
 * между ближайшими точками и стороны фундамента.
 */
export function PlanUchastka({
  plan,
  nomera,
  podsvetka = [],
  otrezok,
  perimetr,
  podpis,
}: {
  plan: Plan;
  nomera: Nomera;
  podsvetka?: readonly string[];
  otrezok?: Rasstoyanie;
  /** id объекта, у которого подписать стороны контура. */
  perimetr?: string;
  podpis?: string;
}) {
  const W = plan.w + 2 * POLE + LEGENDA;
  const H = plan.h + 2 * POLE;
  const t = plan.plitka / 100 / plan.kletka;
  const zazor = t < 0.4 ? 1 : 1.6;

  const setka: ReactNode[] = [];
  for (let i = 0; i <= W; i += 1)
    setka.push(<line key={`v${i}`} x1={i * K} y1={0} x2={i * K} y2={H * K} />);
  for (let j = 0; j <= H; j += 1)
    setka.push(<line key={`h${j}`} x1={0} y1={j * K} x2={W * K} y2={j * K} />);

  const klass = (o: Obekt, base: string) =>
    `${base}${podsvetka.includes(o.id) ? ' uch-plan--podsvetka' : ''}`;

  const ogorody = plan.obekty.filter((o) => o.tip === 'ogorod');
  const zalitye = plan.obekty.filter((o) => ZALITYE.has(o.tip) && o.chasti.length > 0);
  const kontury = plan.obekty.filter((o) => o.tip === 'cvetnik');

  /* Условные обозначения: плитка, значки, какие есть на плане, масштаб. */
  const lx = plan.w + POLE + 0.6;
  const tipy = new Set(plan.znachki.map((z) => z.tip));
  const legenda: { z: Znachok['tip']; tekst: string }[] = [
    { z: 'yablonya' as const, tekst: 'яблони' },
    { z: 'el' as const, tekst: 'ели' },
    { z: 'morkov' as const, tekst: 'огород' },
    { z: 'cvetok' as const, tekst: 'цветник' },
  ].filter((x) => tipy.has(x.z));
  const shag = Math.min(2, (plan.h - 2.2) / (legenda.length + 1));
  const plitkaLeg: [number, number][] = [];
  for (let j = 0; j < Math.round(1 / t); j += 1)
    for (let i = 0; i < Math.round(1 / t); i += 1) plitkaLeg.push([lx + i * t, 0.3 + j * t]);

  return (
    <svg
      className="oge-plan uch-plan"
      viewBox={`0 0 ${W * K} ${H * K}`}
      role="img"
      aria-label={podpis ?? 'План участка на клетчатой бумаге'}
    >
      <g className="oge-plan__setka">{setka}</g>

      {ogorody.map((o) => (
        <rect
          key={o.id}
          className={klass(o, 'uch-plan__ogorod')}
          x={X(o.chasti[0]![0])}
          y={Y(o.chasti[0]![1])}
          width={o.chasti[0]![2] * K}
          height={o.chasti[0]![3] * K}
        />
      ))}

      <g className="uch-plan__plitka">
        {plitki(plan).map(([x, y]) => (
          <rect
            key={`${x}:${y}`}
            x={X(x) + zazor / 2}
            y={Y(y) + zazor / 2}
            width={t * K - zazor}
            height={t * K - zazor}
          />
        ))}
      </g>

      {zalitye.map((o) => (
        <path key={o.id} className={klass(o, 'uch-plan__stroenie')} d={put(kontur(o.chasti))} />
      ))}
      {kontury.map((o) => (
        <path
          key={o.id}
          className={klass(o, 'uch-plan__kontur-obekta')}
          d={put(kontur(o.chasti))}
        />
      ))}

      <Zabor plan={plan} />

      {plan.znachki.map((z, i) => (
        <Znak key={i} z={z} />
      ))}

      {perimetr === undefined ? null : (
        <StoronyKontura chasti={plan.obekty.find((o) => o.id === perimetr)?.chasti ?? []} />
      )}
      {otrezok === undefined ? null : <Otrezok r={otrezok} />}

      <g className="oge-plan__nomera uch-plan__nomera">
        {plan.obekty.map((o) => (
          <g key={o.id}>
            <circle cx={X(o.metka[0])} cy={Y(o.metka[1])} r={K * 0.5} />
            <text
              x={X(o.metka[0])}
              y={Y(o.metka[1])}
              dominantBaseline="central"
              textAnchor="middle"
            >
              {nomera[o.id]}
            </text>
          </g>
        ))}
      </g>

      {/* Условные обозначения — как у ФИПИ, справа от плана. */}
      <g className="uch-plan__legenda">
        <g className="uch-plan__plitka">
          {plitkaLeg.map(([x, y]) => (
            <rect
              key={`${x}:${y}`}
              x={X(x) + zazor / 2}
              y={Y(y) + zazor / 2}
              width={t * K - zazor}
              height={t * K - zazor}
            />
          ))}
        </g>
        <text className="uch-plan__podpis" x={X(lx + 1.3)} y={Y(0.8)} dominantBaseline="central">
          плитка
        </text>
        {legenda.map((l, i) => {
          const y = 0.8 + shag * (i + 1);
          return (
            <g key={l.z}>
              <Znak z={{ tip: l.z, x: lx + 0.5, y }} />
              <text
                className="uch-plan__podpis"
                x={X(lx + 1.3)}
                y={Y(y)}
                dominantBaseline="central"
              >
                {l.tekst}
              </text>
            </g>
          );
        })}
        <line
          className="uch-plan__masshtab"
          x1={X(lx)}
          y1={Y(plan.h - 0.6)}
          x2={X(lx + 1)}
          y2={Y(plan.h - 0.6)}
        />
        <text
          className="uch-plan__podpis"
          x={X(lx + 0.5)}
          y={Y(plan.h - 0.05)}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {chislo(plan.kletka)} м
        </text>
      </g>
    </svg>
  );
}
