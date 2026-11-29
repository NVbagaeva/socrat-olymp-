'use client';

import { useEffect, useRef } from 'react';
import { worldToScreen } from '../core/transform';
import { useLab, useStore } from '../core/useLab';

/** Редактор текста/формулы поверх объекта. Формула видна на холсте сразу. */
export function TextEditor() {
  const store = useStore();
  const editing = useLab((s) => s.editing);
  const item = useLab((s) => (s.editing ? s.board.items.find((i) => i.id === s.editing) : undefined));
  const vp = useLab((s) => s.board.viewport);
  const ref = useRef<HTMLTextAreaElement>(null);
  const started = useRef<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    ref.current?.focus();
    ref.current?.select();
    store.beginGesture();
    started.current = editing;
    return () => {
      store.endGesture();
      // Пустой текст — убрать объект.
      const it = started.current ? store.itemById(started.current) : undefined;
      if (it && ((it.type === 'text' && !String(it.props.text).trim()) || (it.type === 'formula' && !String(it.props.tex).trim()))) {
        store.removeItems([it.id]);
      }
    };
  }, [editing, store]);

  if (!item) return null;
  const isFormula = item.type === 'formula';
  const p = worldToScreen(vp, { x: item.x, y: item.y });
  const value = String(isFormula ? item.props.tex : item.props.text);
  return (
    <div className="lab-editor" style={{ left: p.x, top: p.y + 30 * vp.zoom }} onPointerDown={(e) => e.stopPropagation()}>
      <label className="lab-sr" htmlFor="lab-editor">
        {isFormula ? 'Формула в LaTeX' : 'Текст'}
      </label>
      <textarea
        id="lab-editor"
        ref={ref}
        value={value}
        rows={isFormula ? 2 : 3}
        placeholder={isFormula ? '\\frac{a}{b} + \\sqrt{x}' : 'Текст'}
        spellCheck={!isFormula}
        onChange={(e) => store.updateProps(item.id, isFormula ? { tex: e.target.value } : { text: e.target.value }, false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey || isFormula))) {
            e.preventDefault();
            store.setEditing(null);
          }
          e.stopPropagation();
        }}
      />
      <div className="lab-editor__hint">
        {isFormula ? 'LaTeX: \\frac{1}{2}, x^2, \\sqrt{3}, \\pi. Enter — готово' : 'Ctrl+Enter или Esc — готово'}
      </div>
    </div>
  );
}
