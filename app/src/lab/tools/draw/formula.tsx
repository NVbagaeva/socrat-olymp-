'use client';

import { LC } from '../../core/colors';
import { useEffect, useState } from 'react';
import type KatexNs from 'katex';
import { registerTool } from '../../core/registry';

interface Props {
  tex: string;
  /** Как формулу набрали (обычная запись, ui/TextEditor.tsx); у старых формул нет — правится сам LaTeX. */
  src?: string;
  size: number;
  color: string;
  w: number;
  h: number;
}

type Katex = typeof KatexNs;
let katexPromise: Promise<Katex> | null = null;
/** KaTeX и его стили — только когда на доске появилась формула. */
function loadKatex(): Promise<Katex> {
  katexPromise ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([k]) => (k.default ?? k) as Katex);
  return katexPromise;
}

function FormulaView({ p, update }: { p: Props; update: (patch: Partial<Props>, commit?: boolean) => void }) {
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    loadKatex().then((k) => {
      if (!alive) return;
      try {
        setHtml(k.renderToString(p.tex || '\\text{Формула}', { throwOnError: true, displayMode: false }));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message.replace(/^KaTeX parse error: /, '') : 'Ошибка в формуле');
      }
    });
    return () => {
      alive = false;
    };
  }, [p.tex]);
  return (
    <div
      className="lab-formula"
      style={{ fontSize: p.size, color: p.color }}
      ref={(el) => {
        if (!el || !html) return;
        const r = el.firstElementChild?.getBoundingClientRect();
        // Размер для рамки выделения — в собственных единицах (без зума).
        const w = Math.ceil((el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0) + 8;
        const h = Math.ceil((el.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0) + 8;
        if (r && w > 8 && (Math.abs(w - p.w) > 2 || Math.abs(h - p.h) > 2)) queueMicrotask(() => update({ w, h }, false));
      }}
    >
      {error ? (
        <span className="lab-formula__err" role="alert">
          Ошибка в формуле: {error}
        </span>
      ) : (
        <span dangerouslySetInnerHTML={{ __html: html ?? '…' }} />
      )}
    </div>
  );
}

export default registerTool<Props>({
  type: 'formula',
  category: 'draw',
  title: 'Формула',
  icon: <path d="M17 5H7l6 7-6 7h10" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ tex: '', src: '', size: 24, color: LC.navy, w: 120, h: 40 }),
  bounds: (p) => ({ x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h }),
  render: ({ props: p, update }) => (
    <>
      <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} fill="transparent" />
      <foreignObject x={-p.w / 2 - 200} y={-p.h / 2} width={p.w + 400} height={p.h + 20} pointerEvents="none">
        <div style={{ width: p.w + 400, display: 'flex', justifyContent: 'center' }}>
          <FormulaView p={p} update={update} />
        </div>
      </foreignObject>
    </>
  ),
  contextActions: () => [{ kind: 'slider', label: 'Размер', key: 'size', min: 12, max: 72, step: 2 }],
});
