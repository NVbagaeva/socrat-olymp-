'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { worldToScreen } from '../core/transform';
import { useLab, useStore } from '../core/useLab';
import { looksLikeTex, plainToTex } from '../math/plainTex';

/**
 * Шаблоны формулы: вставка в место курсора. «‸» в шаблоне — где встанет
 * курсор; выделенный текст попадает на место «‸» (обернуть в корень,
 * сделать числителем).
 */
const TEMPLATES: { label: string; tip: string; ins: string }[] = [
  { label: 'a/b', tip: 'Дробь', ins: '(‸)/()' },
  { label: '√', tip: 'Корень', ins: 'sqrt(‸)' },
  { label: 'ⁿ√', tip: 'Корень n-й степени', ins: 'root(‸, )' },
  { label: 'xⁿ', tip: 'Степень', ins: '^(‸)' },
  { label: 'x²', tip: 'Квадрат', ins: '^2‸' },
  { label: 'xₙ', tip: 'Индекс', ins: '_(‸)' },
  { label: '|x|', tip: 'Модуль', ins: '|‸|' },
  { label: 'log', tip: 'Логарифм', ins: 'log_(‸)()' },
  { label: 'sin', tip: 'Синус', ins: 'sin(‸)' },
  { label: 'cos', tip: 'Косинус', ins: 'cos(‸)' },
  { label: 'tg', tip: 'Тангенс', ins: 'tg(‸)' },
];
const SIGNS = ['≤', '≥', '≠', '±', '·', 'π', '°', '∞', '∠', 'α', 'β', 'γ', '→', '⇒'];

/** Текст формулы → LaTeX: обычная запись переводится, LaTeX остаётся как есть. */
const toTex = (src: string) => (looksLikeTex(src) ? src : plainToTex(src.replace(/​/g, '')));

/** Редактор текста/формулы поверх объекта. Формула видна на холсте сразу. */
export function TextEditor() {
  const store = useStore();
  const editing = useLab((s) => s.editing);
  const item = useLab((s) => (s.editing ? s.board.items.find((i) => i.id === s.editing) : undefined));
  const vp = useLab((s) => s.board.viewport);
  const ref = useRef<HTMLTextAreaElement>(null);
  const started = useRef<string | null>(null);
  /** Куда поставить курсор после вставки шаблона — сразу, как поле получит новый текст. */
  const caretAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (caretAt.current === null || !el) return;
    el.focus();
    el.setSelectionRange(caretAt.current, caretAt.current);
    caretAt.current = null;
  });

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
  // У формулы правим то, что человек набрал; у старых формул (без src) — сам LaTeX
  const src = isFormula ? String(item.props.src ?? item.props.tex ?? '') : String(item.props.text);
  const set = (v: string) => store.updateProps(item.id, isFormula ? { src: v, tex: toTex(v) } : { text: v }, false);
  const insert = (tpl: string) => {
    const el = ref.current;
    if (!el) return;
    const [a, b] = [el.selectionStart, el.selectionEnd];
    const picked = src.slice(a, b);
    const at = tpl.indexOf('‸');
    const body = tpl.replace('‸', picked);
    // Выделенное встало на место «‸» — курсор идёт в следующее пустое место шаблона (знаменатель, аргумент)
    let slot = at < 0 ? body.length : at + picked.length;
    if (picked && at >= 0) {
      const rest = body.slice(slot);
      const empty = rest.search(/\(\)|, \)/);
      slot = empty < 0 ? body.length : slot + empty + (rest[empty] === '(' ? 1 : 2);
    }
    caretAt.current = a + slot;
    set(src.slice(0, a) + body + src.slice(b));
  };
  return (
    <div className="lab-editor" data-kind={isFormula ? 'formula' : 'text'} style={{ left: p.x, top: p.y + 30 * vp.zoom }} onPointerDown={(e) => e.stopPropagation()}>
      {isFormula && (
        <div className="lab-tpl" role="toolbar" aria-label="Шаблоны формулы">
          {TEMPLATES.map((t) => (
            <button key={t.tip} type="button" className="lab-tpl__btn" title={t.tip} aria-label={t.tip} onPointerDown={(e) => e.preventDefault()} onClick={() => insert(t.ins)}>
              {t.label}
            </button>
          ))}
          {SIGNS.map((c) => (
            <button key={c} type="button" className="lab-tpl__btn" aria-label={`Знак ${c}`} onPointerDown={(e) => e.preventDefault()} onClick={() => insert(c + '‸')}>
              {c}
            </button>
          ))}
        </div>
      )}
      <label className="lab-sr" htmlFor="lab-editor">
        {isFormula ? 'Формула' : 'Текст'}
      </label>
      <textarea
        id="lab-editor"
        ref={ref}
        value={src}
        rows={isFormula ? 2 : 3}
        placeholder={isFormula ? '1/2 + sqrt(x), x^2 >= 0' : 'Текст'}
        spellCheck={!isFormula}
        autoCapitalize={isFormula ? 'off' : undefined}
        autoCorrect={isFormula ? 'off' : undefined}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          // Формула: Enter — готово, Shift+Enter — новая строка
          if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey || (isFormula && !e.shiftKey)))) {
            e.preventDefault();
            store.setEditing(null);
          }
          e.stopPropagation();
        }}
      />
      <div className="lab-editor__hint">
        {isFormula ? 'Как в калькуляторе: 1/2, x^2, sqrt(x), >=, pi. LaTeX тоже понимает. Enter — готово' : 'Ctrl+Enter или Esc — готово'}
      </div>
    </div>
  );
}
