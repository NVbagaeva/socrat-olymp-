/**
 * Векторные рисунки теории №13: свои, по смыслу как в рабочей тетради.
 * Числа считаются здесь же, чтобы рисунок совпадал с подписью:
 * у первого платежа основной долг больше нуля, у последнего —
 * переплата тоже больше нуля.
 */

import { useId } from 'react';

const W = 360;
const H = 210;

interface Stolbik {
  dolg: number;
  pereplata: number;
}

/** Дифференцированный: S = 8, n = 8, r = 10 %. */
function stolbikiDif(): Stolbik[] {
  const n = 8;
  return Array.from({ length: n }, (_, i) => ({ dolg: 1, pereplata: ((n - i) / n) * 8 * 0.1 }));
}

/** Аннуитет: S = 8, n = 8, r = 10 %. */
function stolbikiAnn(): Stolbik[] {
  const n = 8;
  const k = 1.1;
  const S = 8;
  const X = (S * k ** n * (k - 1)) / (k ** n - 1);
  let debt = S;
  return Array.from({ length: n }, () => {
    const pereplata = debt * (k - 1);
    const dolg = X - pereplata;
    debt -= dolg;
    return { dolg, pereplata };
  });
}

function Diagramma({ title, data, max }: { title: string; data: Stolbik[]; max: number }) {
  const left = 30;
  const bottom = H - 34;
  const top = 34;
  const step = (W - left - 12) / data.length;
  const bar = step * 0.62;
  const scale = (bottom - top) / max;
  return (
    <svg className="z13-ris" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
      <text className="z13-ris__title" x={W / 2} y={18} textAnchor="middle">
        {title}
      </text>
      <line className="z13-ris__os" x1={left} y1={bottom} x2={W - 8} y2={bottom} />
      <line className="z13-ris__os" x1={left} y1={bottom} x2={left} y2={top - 6} />
      {data.map((s, i) => {
        const x = left + 6 + i * step;
        const hd = s.dolg * scale;
        const hp = s.pereplata * scale;
        return (
          <g key={i}>
            <rect className="z13-ris__dolg" x={x} y={bottom - hd} width={bar} height={hd} rx={2} />
            <rect
              className="z13-ris__pereplata"
              x={x}
              y={bottom - hd - hp}
              width={bar}
              height={hp}
              rx={2}
            />
            <text className="z13-ris__podpis" x={x + bar / 2} y={bottom + 14} textAnchor="middle">
              {i + 1}
            </text>
          </g>
        );
      })}
      <text className="z13-ris__podpis" x={W / 2 + 10} y={H - 4} textAnchor="middle">
        месяц
      </text>
    </svg>
  );
}

export function DveShemy() {
  const dif = stolbikiDif();
  const ann = stolbikiAnn();
  const max =
    Math.max(...dif.map((s) => s.dolg + s.pereplata), ...ann.map((s) => s.dolg + s.pereplata)) *
    1.05;
  return (
    <div className="z13-ris-para">
      <Diagramma title="Дифференцированный платёж" data={dif} max={max} />
      <Diagramma title="Аннуитет" data={ann} max={max} />
      <p className="z13-ris-legenda">
        <span className="z13-ris-metka z13-ris-metka--dolg" aria-hidden="true" /> сумма изменения
        долга
        <span className="z13-ris-metka z13-ris-metka--pereplata" aria-hidden="true" /> переплата
      </p>
    </div>
  );
}

/**
 * Лесенка долга: точки «долг на начало → долг после начисления → долг на конец».
 * Каждый месяц — своя полоса; подъём (начислили проценты) — тёплый,
 * спуск (платёж) — синий, под спуском — плашка с размером платежа.
 * Пунктир соединяет долги на конец месяцев: видно, как долг тает.
 */
function Lesenka({
  title,
  tochki,
  period,
}: {
  title: string;
  tochki: number[];
  /** Подпись полосы под осью: «мес.» или «год». */
  period: string;
}) {
  /* Свой id у градиента: дифференцированная лесенка стоит на странице дважды. */
  const grad = `z13-les${useId().replace(/[^\w-]/g, '')}`;
  const w = 360;
  const h = 250;
  const left = 24;
  const right = 24;
  const top = 52;
  const bottom = h - 34;
  const max = Math.max(...tochki) * 1.04;
  const step = (w - left - right) / (tochki.length - 1);
  const x = (i: number) => left + i * step;
  const y = (v: number) => bottom - (v / max) * (bottom - top);
  const pts = tochki.map((v, i) => [x(i), y(v)] as const);
  const mesyacev = (tochki.length - 1) / 2;
  const put = pts
    .map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`)
    .join(' ');
  const zalivka = `${put} L${x(tochki.length - 1)} ${bottom} L${left} ${bottom} Z`;
  const konec = pts.filter((_, i) => i % 2 === 0);
  return (
    <svg className="z13-ris z13-les" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={title}>
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="z13-les__grad-verh" />
          <stop offset="1" className="z13-les__grad-niz" />
        </linearGradient>
      </defs>

      {/* Полосы месяцев и подписи под осью. */}
      {Array.from({ length: mesyacev }, (_, m) => (
        <g key={m}>
          {m % 2 === 0 ? (
            <rect
              className="z13-les__polosa"
              x={x(2 * m)}
              y={top - 14}
              width={2 * step}
              height={bottom - top + 14}
              rx={8}
            />
          ) : null}
          <text className="z13-les__mesyac" x={x(2 * m) + step} y={bottom + 22} textAnchor="middle">
            {m + 1}-й {period}
          </text>
        </g>
      ))}

      {/* Легенда. */}
      <g className="z13-les__legenda">
        <line className="z13-les__vverh" x1={left - 4} y1={18} x2={left + 10} y2={18} />
        <text x={left + 15} y={22.5}>
          начислили %
        </text>
        <line className="z13-les__vniz" x1={left + 104} y1={18} x2={left + 118} y2={18} />
        <text x={left + 123} y={22.5}>
          платёж
        </text>
        <line className="z13-les__trend" x1={left + 180} y1={18} x2={left + 194} y2={18} />
        <text x={left + 199} y={22.5}>
          долг на конец
        </text>
      </g>

      <path className="z13-les__zalivka" d={zalivka} fill={`url(#${grad})`} />
      <line className="z13-les__os" x1={left - 6} y1={bottom} x2={w - right + 6} y2={bottom} />
      <polyline
        className="z13-les__trend"
        points={konec.map(([px, py]) => `${px},${py}`).join(' ')}
      />

      {pts.slice(1).map(([x2, y2], i) => {
        const [x1, y1] = pts[i] ?? [0, 0];
        const up = i % 2 === 0;
        return (
          <line
            key={i}
            className={up ? 'z13-les__vverh' : 'z13-les__vniz'}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
          />
        );
      })}

      {/* Плашки платежей: прямо на спуске, как подпись стрелки. */}
      {Array.from({ length: mesyacev }, (_, m) => {
        const a = 2 * m + 1;
        const platezh = (tochki[a] ?? 0) - (tochki[a + 1] ?? 0);
        const cx = (x(a) + x(a + 1)) / 2;
        const cy = (y(tochki[a] ?? 0) + y(tochki[a + 1] ?? 0)) / 2;
        const text = `−${platezh}`;
        const bw = text.length * 8 + 12;
        return (
          <g key={m} className="z13-les__plashka">
            <rect x={cx - bw / 2} y={cy - 10.5} width={bw} height={21} rx={10.5} />
            <text x={cx} y={cy + 4.5} textAnchor="middle">
              {text}
            </text>
          </g>
        );
      })}

      {pts.map(([px, py], i) => {
        const vverhu = i % 2 === 1;
        const kray = i === 0 || i === pts.length - 1;
        return (
          <g key={i}>
            <circle className="z13-les__halo" cx={px} cy={py} r={kray ? 8 : 6.5} />
            <circle
              className={vverhu ? 'z13-les__tochka z13-les__tochka--vverh' : 'z13-les__tochka'}
              cx={px}
              cy={py}
              r={kray ? 4.5 : 3.6}
            />
            <text
              className={vverhu ? 'z13-les__chislo z13-les__chislo--vverh' : 'z13-les__chislo'}
              /* Последний ноль — справа от точки: под ним подпись месяца. */
              x={i === pts.length - 1 ? px + 12 : px}
              y={vverhu ? py - 12 : i === pts.length - 1 ? py + 5 : py + 22}
              textAnchor={i === pts.length - 1 ? 'start' : 'middle'}
            >
              {tochki[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function LesenkaDif() {
  return (
    <Lesenka
      title="Лесенка долга: дифференцированный платёж — 1000 рублей на 4 месяца под 10 %"
      tochki={[1000, 1100, 750, 825, 500, 550, 250, 275, 0]}
      period="мес."
    />
  );
}

export function LesenkaAnn() {
  return (
    <Lesenka
      title="Лесенка долга: аннуитет — 2100 рублей на 2 года под 10 %"
      tochki={[2100, 2310, 1100, 1210, 0]}
      period="год"
    />
  );
}
