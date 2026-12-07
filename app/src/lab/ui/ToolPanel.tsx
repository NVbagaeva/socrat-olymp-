'use client';

import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, searchTools, toolsIn } from '../core/registry';
import { screenToWorld } from '../core/transform';
import type { ToolDef } from '../core/types';
import { useStore } from '../core/useLab';
import { Icon } from './icons';

/** Начать загрузку three.js заранее: тело вставится без ожидания (tools/solid/three.ts). */
function podgotovit3d() {
  void import('../tools/solid/three').then((m) => m.loadThree()).catch(() => {});
}

function ToolIcon({ tool }: { tool: ToolDef }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {tool.icon}
    </svg>
  );
}

/** Плитка: тап — объект в центр видимой области; тянуть — на место отпускания. */
function Tile({ tool, color, onAdded }: { tool: ToolDef; color: string; onAdded?: () => void }) {
  const store = useStore();
  const drag = useRef<{ x: number; y: number; ghost: HTMLElement | null; moved: boolean } | null>(null);
  const suppress = useRef(false);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (tool.category === 'solid') podgotovit3d();
    drag.current = { x: e.clientX, y: e.clientY, ghost: null, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) {
      // На тач-экране вертикальный жест в панели — прокрутка, а не перетаскивание.
      if (e.pointerType === 'touch' && Math.abs(e.clientY - d.y) > Math.abs(e.clientX - d.x)) {
        drag.current = null;
        return;
      }
      d.moved = true;
      const g = document.createElement('div');
      g.className = 'lab-ghost';
      g.textContent = tool.title;
      document.body.append(g);
      d.ghost = g;
    }
    if (d.ghost) d.ghost.style.transform = `translate(${e.clientX + 8}px, ${e.clientY + 8}px)`;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    d.ghost?.remove();
    if (!d.moved) return; // клик обработает onClick
    suppress.current = true;
    const canvas = document.querySelector('.lab-canvas');
    const r = canvas?.getBoundingClientRect();
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      const w = screenToWorld(store.getState().board.viewport, { x: e.clientX - r.left, y: e.clientY - r.top });
      store.addTool(tool.type, w);
      onAdded?.();
    }
  };
  return (
    <button
      type="button"
      className="lab-tile"
      style={{ ['--cat' as string]: color }}
      title={tool.hint ?? tool.title}
      aria-label={`Добавить: ${tool.title}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current?.ghost?.remove();
        drag.current = null;
      }}
      onClick={() => {
        if (suppress.current) {
          suppress.current = false;
          return;
        }
        store.addTool(tool.type);
        onAdded?.();
      }}
    >
      <ToolIcon tool={tool} />
      <span>{tool.title}</span>
    </button>
  );
}

export function ToolPanel({ onAdded }: { onAdded?: () => void }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({ shapes: true, instruments: true, plane: true });
  // Раздел тел открыт — 3D грузится, пока выбирают фигуру
  const telaOtkryty = !!open.solid;
  useEffect(() => {
    if (telaOtkryty) podgotovit3d();
  }, [telaOtkryty]);
  const found = searchTools(q);
  return (
    <div className="lab-tools">
      <label className="lab-search">
        <Icon name="search" size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти инструмент" aria-label="Поиск инструмента" />
      </label>
      {q ? (
        <div className="lab-tiles">
          {found.length ? (
            found.map((t) => <Tile key={t.type} tool={t} color={CATEGORIES.find((c) => c.id === t.category)!.color} onAdded={onAdded} />)
          ) : (
            <p className="lab-muted">Ничего не нашлось</p>
          )}
        </div>
      ) : (
        CATEGORIES.filter((c) => c.id !== 'draw').map((c) => {
          const list = toolsIn(c.id);
          const isOpen = open[c.id] ?? false;
          const soon = c.soon || list.length === 0;
          return (
            <section key={c.id} className="lab-cat" style={{ ['--cat' as string]: c.color }}>
              <h3>
                <button
                  type="button"
                  className="lab-cat__head"
                  aria-expanded={isOpen}
                  disabled={soon}
                  onClick={() => setOpen({ ...open, [c.id]: !isOpen })}
                >
                  <span className="lab-cat__dot" aria-hidden="true" />
                  <span className="lab-cat__title">{c.title}</span>
                  {soon ? <span className="lab-soon">Скоро</span> : <Icon name="chevron" size={16} />}
                </button>
              </h3>
              {isOpen && !soon && (
                <div className="lab-tiles">
                  {list.map((t) => (
                    <Tile key={t.type} tool={t} color={c.color} onAdded={onAdded} />
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
}
