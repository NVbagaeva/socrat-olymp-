'use client';

import { useState } from 'react';

export interface GrafikIrr7KlientProps {
  title: string;
  /** Легенда, формулы уже набраны KaTeX. */
  legenda: readonly { ton: string; html: string }[];
  /** Рисунок с «чужим» уравнением и без него — оба нарисованы на сборке. */
  svgS: string;
  svgBez: string;
  skryt: string;
  pokazat: string;
  podpisHtml: string;
}

/** Кнопка «показать / спрятать чужое уравнение» живого рисунка №7 (GrafikIrr7). */
export function GrafikIrr7Klient({
  title,
  legenda,
  svgS,
  svgBez,
  skryt,
  pokazat,
  podpisHtml,
}: GrafikIrr7KlientProps) {
  const [chuzhoe, setChuzhoe] = useState(true);
  return (
    <figure className="z7-irr-graf">
      <figcaption className="z7-irr-graf__title">{title}</figcaption>
      <ul className="z7-irr-graf__legenda">
        {legenda
          .filter((l) => chuzhoe || l.ton !== 'chuzhoy')
          .map((l) => (
            <li className={`z7-irr-graf__l z7-irr-graf__l--${l.ton}`} key={l.html}>
              <span className="z7-irr-graf__liniya" aria-hidden="true" />
              <span dangerouslySetInnerHTML={{ __html: l.html }} />
            </li>
          ))}
      </ul>
      <span
        className="z7-irr-graf__svg"
        dangerouslySetInnerHTML={{ __html: chuzhoe ? svgS : svgBez }}
      />
      <button
        type="button"
        className="z7-krug__knopka z7-irr-graf__knopka"
        aria-pressed={chuzhoe}
        onClick={() => setChuzhoe(!chuzhoe)}
      >
        {chuzhoe ? skryt : pokazat}
      </button>
      <p className="z7-irr-graf__podpis">
        <span dangerouslySetInnerHTML={{ __html: podpisHtml }} />
      </p>
    </figure>
  );
}
