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
  const box = useRef<HTMLDivElement>(null);

  // Телефон: экранная клавиатура закрывает низ экрана. Пока идёт правка, сдвигаем доску так,
  // чтобы поле было над клавиатурой (и под верхним краем холста).
  useEffect(() => {
    if (!editing) return;
    const vv = window.visualViewport;
    const fit = () => {
      const el = box.current;
      const canvas = document.querySelector('.lab-canvas')?.getBoundingClientRect();
      if (!el || !canvas) return;
      // Поле вместе с подсказкой под ним
      const r0 = el.getBoundingClientRect();
      const hint = el.querySelector('.lab-editor__hint')?.getBoundingClientRect();
      const r = hint ? { left: Math.min(r0.left, hint.left), right: Math.max(r0.right, hint.right), top: Math.min(r0.top, hint.top), bottom: Math.max(r0.bottom, hint.bottom) } : r0;
      const top = Math.max(canvas.top, vv ? vv.offsetTop : 0) + 8;
      // Низ — край холста, клавиатуры или нижних панелей (рисование, действия с надписью), что выше
      let bottom = Math.min(canvas.bottom, vv ? vv.offsetTop + vv.height : innerHeight);
      for (const panel of document.querySelectorAll('.lab-tray, .lab-ctx')) {
        const pr = panel.getBoundingClientRect();
        if (pr.height && pr.top > canvas.top + canvas.height / 2) bottom = Math.min(bottom, pr.top);
      }
      bottom -= 8;
      let dy = 0;
      if (r.bottom > bottom) dy = bottom - r.bottom;
      if (r.top + dy < top) dy = top - r.top;
      // По горизонтали — так же: поле целиком на экране (если шире экрана — видно начало)
      let dx = 0;
      if (r.right > canvas.right - 8) dx = canvas.right - 8 - r.right;
      if (r.left + dx < canvas.left + 8) dx = canvas.left + 8 - r.left;
      if (Math.abs(dy) < 1 && Math.abs(dx) < 1) return;
      const v = store.getState().board.viewport;
      store.setViewport({ ...v, x: v.x + dx, y: v.y + dy });
    };
    const t = window.setTimeout(fit, 50);
    vv?.addEventListener('resize', fit);
    vv?.addEventListener('scroll', fit);
    return () => {
      window.clearTimeout(t);
      vv?.removeEventListener('resize', fit);
      vv?.removeEventListener('scroll', fit);
    };
  }, [editing, store]);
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
  if (!isFormula) {
    // Надпись правится на месте: поле ложится ровно на неё — тот же размер, цвет, поворот
    const k = vp.zoom * item.scale;
    const size = Number(item.props.size) || 22;
    const lines = (src || ' ').split('\n');
    const w = Math.max(60, ...lines.map((l) => (l.length + 1) * size * 0.56)) * k + 16;
    const h = lines.length * size * 1.25 * k + 8;
    return (
      <div ref={box} className="lab-editor lab-editor--inplace" style={{ left: p.x, top: p.y, transform: `translate(-50%, -50%) rotate(${item.rotation}deg)` }} onPointerDown={(e) => e.stopPropagation()}>
        {/* Сама надпись на холсте спрятана, пока её правят: видно только поле */}
        <style>{`[data-item="${CSS.escape(item.id)}"] text { visibility: hidden }`}</style>
        <label className="lab-sr" htmlFor="lab-editor">
          Текст
        </label>
        <textarea
          id="lab-editor"
          ref={ref}
          value={src}
          placeholder="Текст"
          style={{ width: w, height: h, fontSize: size * k, lineHeight: 1.25, color: String(item.props.color), fontWeight: item.props.bold ? 700 : 400 }}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
              e.preventDefault();
              store.setEditing(null);
            }
            e.stopPropagation();
          }}
        />
        <div className="lab-editor__hint">Ctrl+Enter или Esc — готово</div>
      </div>
    );
  }
  return (
    <div ref={box} className="lab-editor" data-kind="formula" style={{ left: p.x, top: p.y + 30 * vp.zoom }} onPointerDown={(e) => e.stopPropagation()}>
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
