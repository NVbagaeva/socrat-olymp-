import { diskS, markirovkaTekst, vysotaS } from '@/lib/oge/shiny/raschet';
import type { Shina } from '@/lib/oge/shiny/tipy';
import './shiny.css';

/** Диаметр колеса на рисунке, в единицах viewBox: масштаб у каждой шины свой. */
const DR = 240;

/** Размеры шины на рисунке: те же пропорции, что у настоящей. */
function masshtab(s: Shina) {
  const h = vysotaS(s);
  const d = diskS(s);
  const k = DR / (2 * h + d);
  return { k, H: h * k, d: d * k, B: s.b * 100 * k };
}

/** Размерная линия со стрелками на концах и подписью-буквой. */
function Razmer({
  x1,
  y1,
  x2,
  y2,
  bukva,
  lx,
  ly,
  anchor = 'middle',
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  bukva: string;
  lx: number;
  ly: number;
  anchor?: 'start' | 'middle' | 'end';
}) {
  const dl = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / dl;
  const uy = (y2 - y1) / dl;
  /* Стрелка: остриё в точке, длина 7, полуширина 2,6. */
  const strelka = (x: number, y: number, nx: number, ny: number) =>
    `M ${x} ${y} L ${x - 7 * nx - 2.6 * ny} ${y - 7 * ny + 2.6 * nx} L ${x - 7 * nx + 2.6 * ny} ${y - 7 * ny - 2.6 * nx} Z`;
  return (
    <g className="shiny-koleso__razmer">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <path d={strelka(x1, y1, -ux, -uy)} />
      <path d={strelka(x2, y2, ux, uy)} />
      <text x={lx} y={ly} textAnchor={anchor} dominantBaseline="central">
        {bukva}
      </text>
    </g>
  );
}

/**
 * Рис. 2: колесо в косом ракурсе — как на рисунке ФИПИ. Слева видна
 * беговая дорожка протектора (ширина B), справа — боковина с диском.
 * Окружности колеса и диска в этом ракурсе — эллипсы, сжатые по
 * горизонтали. Слева размеры H, d, H и общий D, снизу — B.
 *
 * Пропорции — от шины s, масштаб такой, что колесо всегда одной высоты:
 * у низкопрофильной шины боковина заметно уже, у широкой — шире протектор.
 */
export function KolesoRazrez({ s, id }: { s: Shina; id: string }) {
  const { H, d, B } = masshtab(s);
  /* Сжатие окружностей по горизонтали — угол взгляда на колесо. */
  const A = 0.36;
  const R = DR / 2;
  const rd = d / 2;
  const y0 = 18;
  const cy = y0 + R;
  const yN = y0 + DR;
  /* Задняя (левая) и передняя (правая) боковины. */
  const xb = 116;
  const xf = xb + B;
  const tochka = (x: number, r: number, fi: number) => ({
    x: x + A * r * Math.cos(fi),
    y: cy + r * Math.sin(fi),
  });
  const kanavka = `${id}-kanavka`;

  /* Протектор: левая половина задней боковины, касательные сверху и
     снизу, левая половина передней. */
  const lenta = [
    `M ${xb} ${y0}`,
    `A ${A * R} ${R} 0 0 0 ${xb} ${yN}`,
    `L ${xf} ${yN}`,
    `A ${A * R} ${R} 0 0 1 ${xf} ${y0}`,
    'Z',
  ].join(' ');
  /* Поперечные канавки протектора — «ёлочкой», как на рисунке ФИПИ. */
  const kanavki: React.ReactNode[] = [];
  const N = 26;
  for (let i = 1; i < N; i += 1) {
    const fi = Math.PI / 2 + (i / N) * Math.PI;
    const a = tochka(xb, R, fi);
    const m = tochka(xb + B * 0.5, R, fi + 0.05);
    const b = tochka(xf, R, fi);
    kanavki.push(<polyline key={i} points={`${a.x},${a.y} ${m.x},${m.y} ${b.x},${b.y}`} />);
  }
  /* Продольные канавки — две эллиптические дуги по протектору. */
  const prodolnye = [0.33, 0.67].map((k) => {
    const x = xb + B * k;
    return <path key={k} d={`M ${x} ${y0} A ${A * R} ${R} 0 0 0 ${x} ${yN}`} />;
  });

  /* Диск: окна между спицами и болты — на сжатых окружностях. */
  const okna = Array.from({ length: 5 }, (_, i) => {
    const fi = -Math.PI / 2 + Math.PI / 5 + (i / 5) * 2 * Math.PI;
    return tochka(xf, rd * 0.58, fi);
  });
  const bolty = Array.from({ length: 5 }, (_, i) =>
    tochka(xf, rd * 0.2, -Math.PI / 2 + (i / 5) * 2 * Math.PI),
  );

  const xH = xb - A * R - 16;
  const xD = xH - 30;
  return (
    <svg
      className="shiny-koleso shiny-koleso--razrez"
      viewBox={`0 0 ${Math.ceil(xf + A * R + 12)} ${yN + 54}`}
      role="img"
      aria-label={`Колесо: ширина шины B, высота боковины H, диаметр диска d и диаметр колеса D (шина ${markirovkaTekst(s)})`}
    >
      <defs>
        <clipPath id={kanavka}>
          <path d={lenta} />
        </clipPath>
      </defs>
      <path className="shiny-koleso__protektor-lenta" d={lenta} />
      <g className="shiny-koleso__kanavki" clipPath={`url(#${kanavka})`}>
        {kanavki}
        {prodolnye}
      </g>
      <path className="shiny-koleso__kontur" d={lenta} />

      {/* Боковина и диск. */}
      <ellipse className="shiny-koleso__rezina" cx={xf} cy={cy} rx={A * R} ry={R} />
      <ellipse
        className="shiny-koleso__bort"
        cx={xf}
        cy={cy}
        rx={A * (rd + H * 0.12)}
        ry={rd + H * 0.12}
      />
      <ellipse className="shiny-koleso__disk" cx={xf} cy={cy} rx={A * rd} ry={rd} />
      <ellipse className="shiny-koleso__obod" cx={xf} cy={cy} rx={A * rd * 0.86} ry={rd * 0.86} />
      {okna.map((o, i) => (
        <ellipse
          key={i}
          className="shiny-koleso__okno"
          cx={o.x}
          cy={o.y}
          rx={A * rd * 0.2}
          ry={rd * 0.16}
        />
      ))}
      <ellipse className="shiny-koleso__disk" cx={xf} cy={cy} rx={A * rd * 0.3} ry={rd * 0.3} />
      {bolty.map((b, i) => (
        <circle key={i} className="shiny-koleso__bolt" cx={b.x} cy={b.y} r={1.5} />
      ))}

      {/* Выносные линии к размерам: верх и низ колеса, верх и низ диска. */}
      <g className="shiny-koleso__vynos">
        <line x1={xD - 6} y1={y0} x2={xf} y2={y0} />
        <line x1={xD - 6} y1={yN} x2={xf} y2={yN} />
        <line className="shiny-koleso__skvoz" x1={xH - 6} y1={cy - rd} x2={xf} y2={cy - rd} />
        <line className="shiny-koleso__skvoz" x1={xH - 6} y1={cy + rd} x2={xf} y2={cy + rd} />
        <line x1={xb} y1={yN + 3} x2={xb} y2={yN + 32} />
        <line x1={xf} y1={yN + 3} x2={xf} y2={yN + 32} />
      </g>

      <Razmer
        x1={xH}
        y1={y0}
        x2={xH}
        y2={cy - rd}
        bukva="H"
        lx={xH - 6}
        ly={y0 + H / 2}
        anchor="end"
      />
      <Razmer
        x1={xH}
        y1={cy - rd}
        x2={xH}
        y2={cy + rd}
        bukva="d"
        lx={xH - 6}
        ly={cy}
        anchor="end"
      />
      <Razmer
        x1={xH}
        y1={cy + rd}
        x2={xH}
        y2={yN}
        bukva="H"
        lx={xH - 6}
        ly={yN - H / 2}
        anchor="end"
      />
      <Razmer x1={xD} y1={y0} x2={xD} y2={yN} bukva="D" lx={xD - 6} ly={cy} anchor="end" />
      <Razmer x1={xb} y1={yN + 26} x2={xf} y2={yN + 26} bukva="B" lx={(xb + xf) / 2} ly={yN + 43} />
    </svg>
  );
}

/**
 * Рис. 1: колесо сбоку, маркировка на боковине — по дуге, как на шине.
 * Толщина боковины и размер диска — из маркировки s в том же масштабе.
 */
export function KolesoSboku({ s, id }: { s: Shina; id: string }) {
  const { H, d } = masshtab(s);
  const W = 280;
  const c = W / 2;
  const R = DR / 2;
  const rd = d / 2;
  /* Протектор: короткие поперечные канавки по кругу. */
  const kanavki = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * 2 * Math.PI;
    return (
      <line
        key={i}
        x1={c + Math.cos(a) * R}
        y1={c + Math.sin(a) * R}
        x2={c + Math.cos(a) * (R - Math.min(6, H * 0.18))}
        y2={c + Math.sin(a) * (R - Math.min(6, H * 0.18))}
      />
    );
  });
  /* Дуга для надписи — по середине боковины, верхняя половина, слева направо. */
  const rt = rd + H * 0.42;
  const duga = `M ${c - rt} ${c} A ${rt} ${rt} 0 0 1 ${c + rt} ${c}`;
  const shrift = Math.min(17, H * 0.42);
  /* Пять болтов на ступице и пять окон между спицами — посередине между болтами. */
  const ugly = Array.from({ length: 5 }, (_, i) => -Math.PI / 2 + (i / 5) * 2 * Math.PI);
  const okna = ugly.map((a0) => {
    const a = a0 + Math.PI / 5;
    return {
      x: c + Math.cos(a) * rd * 0.6,
      y: c + Math.sin(a) * rd * 0.6,
      gradusy: (a * 180) / Math.PI + 90,
    };
  });
  return (
    <svg
      className="shiny-koleso shiny-koleso--sboku"
      viewBox={`0 0 ${W} ${W}`}
      role="img"
      aria-label={`Колесо сбоку, на боковине шины маркировка ${markirovkaTekst(s)}`}
    >
      <circle className="shiny-koleso__rezina" cx={c} cy={c} r={R} />
      <g className="shiny-koleso__protektor">{kanavki}</g>
      <circle className="shiny-koleso__bort" cx={c} cy={c} r={R - Math.min(6, H * 0.18)} />
      <path id={id} d={duga} fill="none" />
      <text className="shiny-koleso__markirovka" fontSize={shrift}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {markirovkaTekst(s)}
        </textPath>
      </text>
      <circle className="shiny-koleso__disk" cx={c} cy={c} r={rd} />
      <circle className="shiny-koleso__obod" cx={c} cy={c} r={rd * 0.9} />
      {/* Пять окон между спицами. */}
      {okna.map((o, i) => (
        <ellipse
          key={i}
          className="shiny-koleso__okno"
          cx={o.x}
          cy={o.y}
          rx={rd * 0.2}
          ry={rd * 0.12}
          transform={`rotate(${o.gradusy} ${o.x} ${o.y})`}
        />
      ))}
      <circle className="shiny-koleso__disk" cx={c} cy={c} r={rd * 0.3} />
      {ugly.map((a, i) => (
        <circle
          key={i}
          className="shiny-koleso__bolt"
          cx={c + Math.cos(a) * rd * 0.2}
          cy={c + Math.sin(a) * rd * 0.2}
          r={Math.max(rd * 0.03, 1.6)}
        />
      ))}
    </svg>
  );
}

/** Оба рисунка условия с подписями «Рис. 1», «Рис. 2». */
export function RisunkiShin({ primer, shina, id }: { primer: Shina; shina: Shina; id: string }) {
  return (
    <div className="shiny-risunki">
      <figure className="shiny-risunki__ris">
        <KolesoSboku s={primer} id={`${id}-duga`} />
        <figcaption>Рис. 1</figcaption>
      </figure>
      <figure className="shiny-risunki__ris">
        <KolesoRazrez s={shina} id={id} />
        <figcaption>Рис. 2</figcaption>
      </figure>
    </div>
  );
}
