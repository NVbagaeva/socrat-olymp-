import type { Podpis, Pryamaya } from '@/lib/oge/chislovaya-pryamaya/tipy';

/**
 * Координатная прямая задания 7 — по данным задачи (lib/oge/
 * chislovaya-pryamaya/tipy.ts → Pryamaya): ось со стрелкой, штрихи,
 * подписи чисел и дробей под осью, точки с буквами. Как у ФИПИ: буквы
 * A–D — над осью прямым шрифтом, числа-буквы a, m, n — курсивом.
 *
 * Цвета — токены чертежей сайта (--chertezh-*), подписи — антиквой
 * (--font-math); тёмная тема меняет сами токены. Рисунок тянется по
 * ширине карточки, на телефоне подписи остаются крупными: размеры
 * viewBox подобраны под узкую колонку.
 */

const W = 400;
const POLE = 14;
const STRELKA = 12;

function PodpisShtrikha({ x, y, p }: { x: number; y: number; p: Podpis }) {
  if (p.vid === 'chislo') {
    return (
      <text className="chp-pr__chislo" x={x} y={y + 24} textAnchor="middle">
        {p.s}
      </text>
    );
  }
  return (
    <g className="chp-pr__drob">
      <text x={x} y={y + 25} textAnchor="middle">
        {p.p}
      </text>
      <line x1={x - 8} x2={x + 8} y1={y + 30} y2={y + 30} />
      <text x={x} y={y + 47} textAnchor="middle">
        {p.q}
      </text>
    </g>
  );
}

export function KoordinatnayaPryamaya({ p }: { p: Pryamaya }) {
  const L = POLE;
  const R = W - POLE - STRELKA;
  const X = (x: number) => L + ((x - p.ot) / (p.do - p.ot)) * (R - L);
  const estDrobi = p.shtrikhi.some((s) => s.podpis?.vid === 'drob');
  const estNiz = p.tochki.some((t) => t.gde === 'niz') || p.shtrikhi.some((s) => s.podpis);
  /* Над осью — место для букв A–D, под осью — для подписей штрихов. */
  const OS_Y = p.tochki.some((t) => t.gde === 'verh') ? 40 : 16;
  const H = OS_Y + (estDrobi ? 56 : estNiz ? 34 : 14);
  return (
    <svg
      className="chp-pr"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={p.opisanie}
      xmlns="http://www.w3.org/2000/svg"
    >
      <line className="chp-pr__os" x1={4} x2={W - 6} y1={OS_Y} y2={OS_Y} />
      <path className="chp-pr__strelka" d={`M${W - 2} ${OS_Y}l-${STRELKA + 2} -5.5v11z`} />
      {p.shtrikhi.map((s, i) => {
        const x = X(s.x);
        return (
          <g key={i}>
            <line className="chp-pr__shtrikh" x1={x} x2={x} y1={OS_Y - 7} y2={OS_Y + 7} />
            {s.podpis === undefined ? null : <PodpisShtrikha x={x} y={OS_Y} p={s.podpis} />}
          </g>
        );
      })}
      {p.tochki.map((t) => {
        const x = X(t.x);
        return (
          <g key={t.imya}>
            <circle className="chp-pr__tochka" cx={x} cy={OS_Y} r={5} />
            <text
              className={t.kursiv ? 'chp-pr__imya chp-pr__imya--kursiv' : 'chp-pr__imya'}
              x={x}
              y={t.gde === 'verh' ? OS_Y - 13 : OS_Y + 27}
              textAnchor="middle"
            >
              {t.imya}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
