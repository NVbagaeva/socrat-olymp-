'use client';

import { useEffect, useMemo } from 'react';
import { registerTool } from '../../core/registry';
import { sanitizeHtml } from '../../core/sanitize';

/** Условие задачи с сайта (кнопка «На доску»). HTML очищается при показе. */
interface Props {
  html: string;
  w: number;
  h: number;
}

let katexCss: Promise<unknown> | null = null;

function ProblemView({ p, update }: { p: Props; update: (patch: Partial<Props>, commit?: boolean) => void }) {
  const clean = useMemo(() => sanitizeHtml(p.html), [p.html]);
  useEffect(() => {
    katexCss ??= import('katex/dist/katex.min.css');
  }, []);
  return (
    <div
      className="lab-problem"
      style={{ width: p.w }}
      ref={(el) => {
        if (!el) return;
        const h = Math.ceil(el.offsetHeight);
        if (h > 20 && Math.abs(h - p.h) > 2) queueMicrotask(() => update({ h }, false));
      }}
    >
      <div className="lab-problem__tag">Задача</div>
      <div className="lab-problem__body" dangerouslySetInnerHTML={{ __html: clean }} />
    </div>
  );
}

export default registerTool<Props>({
  type: 'problem',
  category: 'draw',
  title: 'Задача',
  icon: <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ html: '', w: 440, h: 120 }),
  bounds: (p) => ({ x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h }),
  render: ({ props: p, update }) => (
    <>
      <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} rx={14} className="lab-window" />
      <foreignObject x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h + 4} pointerEvents="none">
        <ProblemView p={p} update={update} />
      </foreignObject>
    </>
  ),
  contextActions: () => [{ kind: 'slider', label: 'Ширина', key: 'w', min: 260, max: 900, step: 20 }],
});
