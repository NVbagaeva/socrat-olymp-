import { chislo } from '@/lib/oge/chisla';
import type { Syuzhet } from '@/lib/oge/tarify/tipy';

/** Размеры рисунка в единицах viewBox. */
const W = 680;
const POLE_L = 58;
const POLE_P = 58;
const POLE_V = 46;
const POLE_N = 54;
/** Высота одного крупного деления: восемь делений по вертикали. */
const DEL = 40;
const H = POLE_V + 8 * DEL + POLE_N;
const SHIR = W - POLE_L - POLE_P;

/**
 * График расхода — как рисунок ФИПИ: по горизонтали месяцы 0–12, слева
 * шкала минут, справа шкала гигабайт; точки минут соединены сплошной
 * линией, гигабайт — пунктирной. Крупные линии сетки — сплошные с
 * подписью, промежуточные — штриховые: каждое значение сюжета лежит на
 * одной из них, и читается без догадок.
 *
 * Рисуется из данных сюжета (lib/oge/tarify): ни одного числа руками.
 * Цвета — токены чертежей банка ЕГЭ (--chertezh-*), подписи — антиквой;
 * тёмная тема меняет сами токены. Без состояния — годится и для
 * серверной страницы (разбор), и для тренажёра.
 */
export function GrafikRashoda({ s, podpis }: { s: Syuzhet; podpis?: string }) {
  const X = (mesyac: number) => POLE_L + (mesyac * SHIR) / 12;
  /** Значение → y: доля от верха шкалы (8 шагов). */
  const Y = (v: number, shag: number) => POLE_V + 8 * DEL - (v / shag) * DEL;
  const yM = (v: number) => Y(v, s.shkalaMinut.shag);
  const yG = (v: number) => Y(v, s.shkalaGb.shag);
  const niz = POLE_V + 8 * DEL;

  const krupnye = Array.from({ length: 9 }, (_, k) => k);
  const tochkiM = s.minuty.map((v, i) => [X(i + 1), yM(v)] as const);
  const tochkiG = s.gb.map((v, i) => [X(i + 1), yG(v)] as const);
  const lomanaya = (t: readonly (readonly [number, number])[]) =>
    t.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <svg
      className="tarify-grafik"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={
        podpis ??
        `График: минуты исходящих вызовов и гигабайты мобильного интернета по месяцам ${s.god} года`
      }
    >
      {/* Сетка: месяцы, крупные и промежуточные деления. */}
      <g className="tarify-grafik__setka">
        {Array.from({ length: 13 }, (_, m) => (
          <line key={`m${m}`} x1={X(m)} y1={POLE_V} x2={X(m)} y2={niz} />
        ))}
        {krupnye.map((k) => (
          <line key={`k${k}`} x1={X(0)} y1={niz - k * DEL} x2={X(12)} y2={niz - k * DEL} />
        ))}
      </g>
      <g className="tarify-grafik__setka tarify-grafik__setka--melkaya">
        {krupnye.slice(0, 8).map((k) => (
          <line
            key={`p${k}`}
            x1={X(0)}
            y1={niz - (k + 0.5) * DEL}
            x2={X(12)}
            y2={niz - (k + 0.5) * DEL}
          />
        ))}
      </g>

      {/* Оси: рамка поля и шкалы. */}
      <g className="tarify-grafik__osi">
        <line x1={X(0)} y1={POLE_V - 8} x2={X(0)} y2={niz} />
        <line x1={X(12)} y1={POLE_V - 8} x2={X(12)} y2={niz} />
        <line x1={X(0)} y1={niz} x2={X(12)} y2={niz} />
      </g>
      <g className="tarify-grafik__shkala">
        {krupnye.map((k) => (
          <text
            key={`l${k}`}
            x={X(0) - 8}
            y={niz - k * DEL}
            textAnchor="end"
            dominantBaseline="central"
          >
            {chislo(k * s.shkalaMinut.shag)}
          </text>
        ))}
        {krupnye.map((k) => (
          <text
            key={`r${k}`}
            x={X(12) + 8}
            y={niz - k * DEL}
            textAnchor="start"
            dominantBaseline="central"
          >
            {chislo(k * s.shkalaGb.shag)}
          </text>
        ))}
        {Array.from({ length: 13 }, (_, m) => (
          <text key={`x${m}`} x={X(m)} y={niz + 20} textAnchor="middle">
            {m}
          </text>
        ))}
      </g>
      <text className="tarify-grafik__os" x={X(6)} y={niz + 44} textAnchor="middle">
        месяц
      </text>

      {/* Легенда — над шкалами, как у ФИПИ: минуты слева, гигабайты справа. */}
      <g className="tarify-grafik__legenda">
        <text className="tarify-grafik__os" x={X(0) - 8} y={18} textAnchor="start">
          Минуты
        </text>
        <line className="tarify-grafik__minuty" x1={X(0) + 64} y1={13} x2={X(0) + 100} y2={13} />
        <line className="tarify-grafik__gb" x1={X(12) - 122} y1={13} x2={X(12) - 86} y2={13} />
        <text className="tarify-grafik__os" x={X(12) + 8} y={18} textAnchor="end">
          Гигабайты
        </text>
      </g>

      <polyline className="tarify-grafik__minuty" points={lomanaya(tochkiM)} />
      <polyline className="tarify-grafik__gb" points={lomanaya(tochkiG)} />
      <g className="tarify-grafik__tochki-minuty">
        {tochkiM.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={4} />
        ))}
      </g>
      <g className="tarify-grafik__tochki-gb">
        {tochkiG.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={4} />
        ))}
      </g>
    </svg>
  );
}
