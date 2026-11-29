'use client';

import { LC } from '../../core/colors';

import { useId } from 'react';
import { registerTool } from '../../core/registry';
import type { ToolApi } from '../../core/types';
import { derivative, findExtrema, findRoots, intersections } from '../../math/expr';
import { parseRow, type Row } from '../../math/rows';
import { fmt } from '../../math/vec';
import { Handle, PALETTE } from '../kit';

/**
 * Координатная плоскость с графиками y = f(x), неравенствами и
 * параметрами-ползунками (буквы кроме x и y — параметры, ползунки
 * появляются сами). Нули, экстремумы, пересечения, касательная в
 * подвижной точке и график производной.
 */
export interface GraphRow {
  src: string;
  color: string;
}
export interface GraphProps {
  rows: GraphRow[];
  params: Record<string, { v: number; min: number; max: number }>;
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
  w: number;
  h: number;
  zeros: boolean;
  extrema: boolean;
  cross: boolean;
  tangent: boolean;
  tx: number;
  deriv: boolean;
}

const PANEL_ROW = 40;

function panelHeight(p: GraphProps, rows: Row[]) {
  const ps = paramNames(rows);
  return 12 + (p.rows.length + 1) * PANEL_ROW + ps.length * 34;
}

export function paramNames(rows: Row[]): string[] {
  const s = new Set<string>();
  rows.forEach((r) => r.ok && r.params.forEach((q) => s.add(q)));
  return [...s].sort();
}

export function paramEnv(p: GraphProps, rows: Row[]): Record<string, number> {
  const env: Record<string, number> = {};
  for (const n of paramNames(rows)) env[n] = p.params[n]?.v ?? 1;
  return env;
}

function Panel({ p, rows, update, api }: { p: GraphProps; rows: Row[]; update: (patch: Partial<GraphProps>, commit?: boolean) => void; api: ToolApi }) {
  const id = useId();
  const setRow = (i: number, src: string) => {
    const next = [...p.rows];
    if (i === next.length) next.push({ src, color: PALETTE[(i + 1) % PALETTE.length]! });
    else next[i] = { ...next[i]!, src };
    update({ rows: next.filter((r, k) => r.src.trim() || k === i) }, true);
  };
  const names = paramNames(rows);
  return (
    <div className="lab-graph-panel" data-html>
      {[...p.rows, { src: '', color: PALETTE[(p.rows.length + 1) % PALETTE.length]! }].map((r, i) => {
        const row = rows[i];
        const err = row && !row.ok && row.error;
        return (
          <div key={i} className="lab-graph-row">
            <span className="lab-graph-dot" style={{ background: r.color }} aria-hidden="true" />
            <label className="lab-sr" htmlFor={`${id}-${i}`}>
              График {i + 1}
            </label>
            <input
              id={`${id}-${i}`}
              value={r.src}
              placeholder={i === 0 ? 'y = x^2 − 2x' : 'ещё: y = …, y > …, x ≤ 2'}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={!!err}
              aria-describedby={err ? `${id}-${i}-e` : undefined}
              onChange={(e) => setRow(i, e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
            />
            {err && (
              <span id={`${id}-${i}-e`} className="lab-graph-err" role="alert">
                {err}
              </span>
            )}
          </div>
        );
      })}
      {names.map((n) => {
        const pr = p.params[n] ?? { v: 1, min: -5, max: 5 };
        return (
          <label key={n} className="lab-graph-param">
            <span>
              {n} = {fmt(pr.v, 2)}
            </span>
            <input
              type="range"
              min={pr.min}
              max={pr.max}
              step={0.1}
              value={pr.v}
              onPointerDown={() => api.beginGesture()}
              onPointerUp={() => api.endGesture()}
              onChange={(e) => update({ params: { ...p.params, [n]: { ...pr, v: Number(e.target.value) } } }, false)}
            />
          </label>
        );
      })}
    </div>
  );
}

function niceStep(range: number, px: number) {
  const raw = (range / px) * 50;
  const pow = 10 ** Math.floor(Math.log10(raw));
  for (const k of [1, 2, 5, 10]) if (k * pow >= raw) return k * pow;
  return 10 * pow;
}

export default registerTool<GraphProps>({
  type: 'graph',
  category: 'functions',
  title: 'Координатная плоскость',
  hint: 'Графики y = f(x), параметры-ползунки, нули, экстремумы, касательная и производная, неравенства.',
  keywords: ['график', 'функция', 'параметр', 'производная', 'касательная', 'неравенство', 'система'],
  icon: <path d="M3 12h18M12 3v18M4 18c4 0 5-12 8-12s4 12 8 12" />,
  html: true,
  version: 1,
  defaultProps: () => ({
    rows: [{ src: 'y = x^2 - 2x - 3', color: PALETTE[1]! }],
    params: {},
    xmin: -6,
    xmax: 6,
    ymin: -5,
    ymax: 5,
    w: 420,
    h: 340,
    zeros: true,
    extrema: false,
    cross: true,
    tangent: false,
    tx: 1,
    deriv: false,
  }),
  bounds: (p) => {
    const rows = p.rows.map((r) => parseRow(r.src));
    const ph = panelHeight(p, rows);
    return { x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h + ph };
  },
  render: ({ props: p, update, api, zoom, item }) => {
    const rows = p.rows.map((r) => parseRow(r.src));
    const env = paramEnv(p, rows);
    const X = (x: number) => -p.w / 2 + ((x - p.xmin) / (p.xmax - p.xmin)) * p.w;
    const Y = (y: number) => -p.h / 2 + ((p.ymax - y) / (p.ymax - p.ymin)) * p.h;
    const N = 400;
    const span = p.xmax - p.xmin;
    const sx = niceStep(span, p.w);
    const sy = niceStep(p.ymax - p.ymin, p.h);
    const grid = [];
    for (let x = Math.ceil(p.xmin / sx) * sx; x <= p.xmax + 1e-9; x += sx) {
      grid.push(<line key={`gx${x}`} x1={X(x)} y1={-p.h / 2} x2={X(x)} y2={p.h / 2} className={Math.abs(x) < 1e-9 ? 'lab-g-axis' : 'lab-g-grid'} />);
      if (Math.abs(x) > 1e-9)
        grid.push(
          <text key={`tx${x}`} x={X(x)} y={Math.min(p.h / 2 - 4, Math.max(-p.h / 2 + 12, Y(0) + 14))} textAnchor="middle" fontSize={11} className="lab-g-num">
            {fmt(x, 2)}
          </text>,
        );
    }
    for (let y = Math.ceil(p.ymin / sy) * sy; y <= p.ymax + 1e-9; y += sy) {
      grid.push(<line key={`gy${y}`} x1={-p.w / 2} y1={Y(y)} x2={p.w / 2} y2={Y(y)} className={Math.abs(y) < 1e-9 ? 'lab-g-axis' : 'lab-g-grid'} />);
      if (Math.abs(y) > 1e-9)
        grid.push(
          <text key={`ty${y}`} x={Math.min(p.w / 2 - 14, Math.max(-p.w / 2 + 4, X(0) - 6))} y={Y(y) + 4} textAnchor="end" fontSize={11} className="lab-g-num">
            {fmt(y, 2)}
          </text>,
        );
    }
    /** Путь функции с разрывами (пропуски на NaN и скачках). */
    const pathOf = (f: (x: number) => number) => {
      let d = '';
      let pen = false;
      let prev = NaN;
      for (let i = 0; i <= N; i++) {
        const x = p.xmin + (span * i) / N;
        const y = f(x);
        if (!Number.isFinite(y) || Math.abs(y - prev) > (p.ymax - p.ymin) * 3) {
          pen = false;
          prev = y;
          if (!Number.isFinite(y)) continue;
        }
        const yy = Math.max(-1e4, Math.min(1e4, Y(y)));
        d += `${pen ? 'L' : 'M'}${X(x).toFixed(1)} ${yy.toFixed(1)}`;
        pen = true;
        prev = y;
      }
      return d;
    };
    const fns: { f: (x: number) => number; color: string }[] = [];
    const ineqY: { f: (x: number) => number; up: boolean; strict: boolean; color: string }[] = [];
    const ineqX: { v: number; right: boolean; strict: boolean; color: string }[] = [];
    rows.forEach((r, i) => {
      if (!r.ok) return;
      const color = p.rows[i]!.color;
      const f = (x: number) => r.fn({ ...env, x });
      if (r.kind === 'fn') fns.push({ f, color });
      else if (r.axis === 'y') ineqY.push({ f, up: r.op[0] === '>', strict: r.op.length === 1, color });
      else ineqX.push({ v: r.fn(env), right: r.op[0] === '>', strict: r.op.length === 1, color });
    });
    const marks: React.ReactNode[] = [];
    const dot = (key: string, x: number, y: number, cls: string, text: string) => {
      if (x < p.xmin || x > p.xmax || y < p.ymin || y > p.ymax) return;
      marks.push(
        <g key={key}>
          <circle cx={X(x)} cy={Y(y)} r={4.5} className={cls} />
          <text x={X(x) + 6} y={Y(y) - 8} fontSize={11.5} className="lab-label">
            {text}
          </text>
        </g>,
      );
    };
    fns.forEach((g, k) => {
      if (p.zeros) findRoots(g.f, p.xmin, p.xmax, 800).forEach((x, j) => dot(`z${k}-${j}`, x, 0, 'lab-g-zero', `(${fmt(x)}; 0)`));
      if (p.extrema)
        findExtrema(g.f, p.xmin, p.xmax, 800).forEach((e, j) => dot(`e${k}-${j}`, e.x, e.y, 'lab-g-ext', `${e.kind === 'max' ? 'max' : 'min'} (${fmt(e.x)}; ${fmt(e.y)})`));
    });
    if (p.cross)
      for (let a = 0; a < fns.length; a++)
        for (let b = a + 1; b < fns.length; b++)
          intersections(fns[a]!.f, fns[b]!.f, p.xmin, p.xmax).forEach((q, j) => dot(`c${a}${b}${j}`, q.x, q.y, 'lab-g-cross', `(${fmt(q.x)}; ${fmt(q.y)})`));

    // Неравенства: каждая область бледно, пересечение (система) — плотнее
    const regions: React.ReactNode[] = [];
    if (ineqY.length || ineqX.length) {
      const cols = 160;
      const col = p.w / cols;
      let all = '';
      ineqY.forEach((q, k) => {
        let d = '';
        for (let i = 0; i < cols; i++) {
          const x = p.xmin + (span * (i + 0.5)) / cols;
          const y = q.f(x);
          if (!Number.isFinite(y)) continue;
          const yy = Math.max(-p.h / 2, Math.min(p.h / 2, Y(y)));
          const top = q.up ? -p.h / 2 : yy;
          const bot = q.up ? yy : p.h / 2;
          if (bot > top) d += `M${(-p.w / 2 + i * col).toFixed(1)} ${top.toFixed(1)}h${(col + 0.3).toFixed(2)}V${bot.toFixed(1)}h${(-col - 0.3).toFixed(2)}Z`;
        }
        regions.push(<path key={`r${k}`} d={d} fill={q.color} fillOpacity={0.14} />);
        regions.push(<path key={`rb${k}`} d={pathOf(q.f)} fill="none" stroke={q.color} strokeWidth={2.2} strokeDasharray={q.strict ? '7 5' : undefined} />);
      });
      ineqX.forEach((q, k) => {
        const x0 = X(q.v);
        const a = q.right ? Math.max(-p.w / 2, x0) : -p.w / 2;
        const b = q.right ? p.w / 2 : Math.min(p.w / 2, x0);
        if (b > a) regions.push(<rect key={`rx${k}`} x={a} y={-p.h / 2} width={b - a} height={p.h} fill={q.color} fillOpacity={0.14} />);
        regions.push(<line key={`rxl${k}`} x1={x0} y1={-p.h / 2} x2={x0} y2={p.h / 2} stroke={q.color} strokeWidth={2.2} strokeDasharray={q.strict ? '7 5' : undefined} />);
      });
      if (ineqY.length + ineqX.length > 1) {
        for (let i = 0; i < cols; i++) {
          const x = p.xmin + (span * (i + 0.5)) / cols;
          if (!ineqX.every((q) => (q.right ? x > q.v : x < q.v))) continue;
          let lo = p.ymin;
          let hi = p.ymax;
          let ok = true;
          for (const q of ineqY) {
            const y = q.f(x);
            if (!Number.isFinite(y)) {
              ok = false;
              break;
            }
            if (q.up) lo = Math.max(lo, y);
            else hi = Math.min(hi, y);
          }
          if (ok && hi > lo) all += `M${(-p.w / 2 + i * col).toFixed(1)} ${Y(hi).toFixed(1)}h${(col + 0.3).toFixed(2)}V${Y(lo).toFixed(1)}h${(-col - 0.3).toFixed(2)}Z`;
        }
        regions.push(<path key="sys" d={all} className="lab-g-system" />);
      }
    }

    // Касательная в подвижной точке к первому графику и производная
    const first = fns[0];
    let tangent: React.ReactNode = null;
    if (first && (p.tangent || p.deriv)) {
      const d = (x: number) => derivative(first.f, x);
      if (p.deriv) marks.push(<path key="deriv" d={pathOf(d)} fill="none" stroke={LC.crimson} strokeWidth={2} strokeDasharray="2 4" strokeLinecap="round" />);
      if (p.tangent) {
        const x0 = Math.max(p.xmin, Math.min(p.xmax, p.tx));
        const y0 = first.f(x0);
        const k = d(x0);
        if (Number.isFinite(y0) && Number.isFinite(k)) {
          tangent = (
            <>
              <path d={pathOf((x) => y0 + k * (x - x0))} fill="none" stroke={LC.violet} strokeWidth={1.8} />
              <text x={-p.w / 2 + 8} y={-p.h / 2 + 18} fontSize={12.5} className="lab-label">
                {`x₀ = ${fmt(x0)}, f(x₀) = ${fmt(y0)}, f′(x₀) = ${fmt(k, 3)}`}
              </text>
              {!item.locked && <Handle id="tan" x={X(x0)} y={Y(y0)} zoom={zoom} scale={item.scale} title="Точка касания" />}
            </>
          );
        }
      }
    }
    const clip = `lab-clip-${item.id}`;
    const ph = panelHeight(p, rows);
    return (
      <>
        <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h + ph} rx={10} className="lab-window" />
        <clipPath id={clip}>
          <rect x={-p.w / 2} y={-p.h / 2} width={p.w} height={p.h} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          {grid}
          {regions}
          {fns.map((g, i) => (
            <path key={i} d={pathOf(g.f)} fill="none" stroke={g.color} strokeWidth={2.6} strokeLinejoin="round" />
          ))}
          {tangent}
          {marks}
        </g>
        <foreignObject x={-p.w / 2} y={p.h / 2} width={p.w} height={ph}>
          <Panel p={p} rows={rows} update={update} api={api} />
        </foreignObject>
      </>
    );
  },
  onHandle: ({ handle, local, item }) => {
    if (handle !== 'tan') return;
    const p = item.props;
    const x = p.xmin + ((local.x + p.w / 2) / p.w) * (p.xmax - p.xmin);
    return { tx: Math.round(x * 100) / 100 };
  },
  contextActions: () => [
    { kind: 'toggle', label: 'Нули', key: 'zeros' },
    { kind: 'toggle', label: 'Экстремумы', key: 'extrema' },
    { kind: 'toggle', label: 'Пересечения', key: 'cross' },
    { kind: 'toggle', label: 'Касательная', key: 'tangent' },
    { kind: 'toggle', label: 'Производная', key: 'deriv' },
    { kind: 'number', label: 'x от', key: 'xmin', step: 1 },
    { kind: 'number', label: 'до', key: 'xmax', step: 1 },
    { kind: 'number', label: 'y от', key: 'ymin', step: 1 },
    { kind: 'number', label: 'до', key: 'ymax', step: 1 },
    {
      kind: 'button',
      label: 'Приблизить',
      run: (it) => {
        const p = it.props;
        const cx = (p.xmin + p.xmax) / 2;
        const cy = (p.ymin + p.ymax) / 2;
        const k = 0.35;
        return { xmin: cx - (cx - p.xmin) * 2 * k, xmax: cx + (p.xmax - cx) * 2 * k, ymin: cy - (cy - p.ymin) * 2 * k, ymax: cy + (p.ymax - cy) * 2 * k };
      },
    },
    {
      kind: 'button',
      label: 'Отдалить',
      run: (it) => {
        const p = it.props;
        const cx = (p.xmin + p.xmax) / 2;
        const cy = (p.ymin + p.ymax) / 2;
        return { xmin: cx - (cx - p.xmin) * 1.5, xmax: cx + (p.xmax - cx) * 1.5, ymin: cy - (cy - p.ymin) * 1.5, ymax: cy + (p.ymax - cy) * 1.5 };
      },
    },
    {
      kind: 'button',
      label: 'Диапазон параметров',
      run: (it) => {
        // Ползунки −10…10 вместо −5…5 и обратно
        const params = Object.fromEntries(
          Object.entries(it.props.params).map(([k, v]) => [k, { ...v, min: v.min === -5 ? -10 : -5, max: v.max === 5 ? 10 : 5 }]),
        );
        return { params };
      },
    },
  ],
});
