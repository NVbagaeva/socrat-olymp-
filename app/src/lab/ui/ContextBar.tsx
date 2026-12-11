'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { razmestit } from './mestoPaneli';

import { getTool } from '../core/registry';
import { itemBounds, unionRect, worldToScreen } from '../core/transform';
import type { ContextAction, Item } from '../core/types';
import { useLab, useStore } from '../core/useLab';
import { Icon } from './icons';
import { useSostoyanieDoski } from '../bank/rol';

function Btn({ icon, label, onClick, pressed }: { icon: string; label: string; onClick: () => void; pressed?: boolean }) {
  return (
    <button type="button" className="lab-ibtn" aria-label={label} data-tip={label} aria-pressed={pressed} onClick={onClick}>
      <Icon name={icon} size={18} />
    </button>
  );
}

function ActionControl({ a, item }: { a: ContextAction<Record<string, unknown>>; item: Item }) {
  const store = useStore();
  const set = (key: string, v: unknown) => store.updateProps(item.id, { [key]: v });
  switch (a.kind) {
    case 'button':
      return (
        <button
          type="button"
          className="lab-chip"
          onClick={() => {
            const patch = a.run(item, store.api);
            if (patch) store.updateProps(item.id, patch as Record<string, unknown>);
          }}
        >
          {a.label}
        </button>
      );
    case 'toggle': {
      const on = item.props[a.key] === true;
      return (
        <button type="button" className="lab-chip" aria-pressed={on} onClick={() => set(a.key, !on)}>
          {a.label}
        </button>
      );
    }
    case 'slider': {
      const raw = Number(item.props[a.key]);
      // Старые объекты без этого свойства: показываем начало шкалы, а не NaN
      const v = Number.isFinite(raw) ? raw : a.key === 'width' ? Math.max(a.min, 2) : a.min;
      return (
        <label className="lab-field">
          <span>{a.label}</span>
          <input
            type="range"
            min={a.min}
            max={a.max}
            step={a.step}
            value={v}
            onPointerDown={() => store.beginGesture()}
            onPointerUp={() => store.endGesture()}
            onKeyUp={() => store.endGesture()}
            onChange={(e) => store.updateProps(item.id, { [a.key]: Number(e.target.value) }, false)}
          />
          <output>{a.format ? a.format(v) : String(Math.round(v * 100) / 100).replace('.', ',')}</output>
        </label>
      );
    }
    case 'number':
      return (
        <label className="lab-field">
          <span>{a.label}</span>
          <input
            type="number"
            min={a.min}
            max={a.max}
            step={a.step ?? 1}
            value={Number(item.props[a.key])}
            onChange={(e) => {
              const v = Number(e.target.value.replace(',', '.'));
              if (Number.isFinite(v)) set(a.key, v);
            }}
          />
        </label>
      );
    case 'select':
      return (
        <label className="lab-field">
          <span>{a.label}</span>
          <select value={String(item.props[a.key])} onChange={(e) => {
            const opt = a.options.find((o) => String(o.value) === e.target.value);
            if (!opt) return;
            if (a.pick) store.updateProps(item.id, a.pick(opt.value, item));
            else set(a.key, opt.value);
          }}>
            {a.options.map((o) => (
              <option key={String(o.value)} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      );
    case 'text':
      return (
        <label className={a.wide ? 'lab-field lab-field--wide' : 'lab-field'}>
          <span>{a.label}</span>
          <input type="text" value={String(item.props[a.key] ?? '')} placeholder={a.placeholder} onChange={(e) => set(a.key, e.target.value)} />
        </label>
      );
    case 'info':
      return <span className="lab-info">{a.text(item)}</span>;
  }
}

/** Контекстная панель над выделенным: общие действия + действия инструмента. */
export function ContextBar() {
  const selection = useLab((s) => s.selection);
  const readOnly = useLab((s) => s.readOnly);
  if (readOnly || !selection.length) return null;
  return <ContextBarIn />;
}

function ContextBarIn() {
  const store = useStore();
  // Роль учителя меняет действия задачи из банка (bank/rol.ts)
  useSostoyanieDoski();
  const selection = useLab((s) => s.selection);
  const items = useLab((s) => s.board.items);
  const vp = useLab((s) => s.board.viewport);
  const screen = useLab((s) => s.screen);
  const editing = useLab((s) => s.editing);
  /* Размер панели в ряд (над или под объектом): у задачи из банка и у
     3D-тела она в несколько строк. Сбоку панель уже и выше — там её
     размер не меряем, иначе решение «влезает ли над объектом» менялось бы
     от того, где панель стоит сейчас. */
  const bar = useRef<HTMLDivElement>(null);
  const [razmer, setRazmer] = useState({ w: 480, h: 96 });
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      if (el.classList.contains('is-sboku')) return;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (h > 0) setRazmer((was) => (Math.abs(h - was.h) > 4 || Math.abs(w - was.w) > 4 ? { w, h } : was));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  /* Телефон: панель — полосой внизу экрана (lab.css); настройки объекта —
     по кнопке, иначе полоса закрывает пол-экрана вместе с объектом. */
  const telefon = useTelefon();
  const [nastroyki, setNastroyki] = useState(false);
  const sel = items.filter((i) => selection.includes(i.id));
  if (!sel.length) return null;
  const r = unionRect(sel.map(itemBounds))!;
  const top = worldToScreen(vp, { x: r.x + r.w / 2, y: r.y });
  const bottom = worldToScreen(vp, { x: r.x + r.w / 2, y: r.y + r.h });
  const levo = worldToScreen(vp, { x: r.x, y: r.y }).x;
  const pravo = worldToScreen(vp, { x: r.x + r.w, y: r.y }).x;
  const single = sel.length === 1 ? sel[0]! : null;
  const tool = single ? getTool(single.type) : undefined;
  const actions = single && tool?.contextActions ? tool.contextActions(single) : [];
  const locked = sel.every((i) => i.locked);
  const mesto = razmestit({ top, bottom, levo, pravo }, razmer, screen);
  const pokazatNastroyki = actions.length > 0 && single && (!telefon || nastroyki);
  return (
    <div
      ref={bar}
      className={`lab-ctx${mesto.vid === 'sboku' && !telefon ? ' is-sboku' : ''}`}
      role="toolbar"
      aria-label="Действия с объектом"
      style={telefon ? undefined : mesto.style}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="lab-ctx__row">
        {tool && <span className="lab-ctx__title">{tool.title}</span>}
        {/* На телефоне строка прокручивается вбок — «Настройки» впереди, на виду */}
        {telefon && actions.length > 0 && single ? (
          <button type="button" className="lab-chip lab-ctx__nastroyki" aria-expanded={nastroyki} onClick={() => setNastroyki((v) => !v)}>
            Настройки
          </button>
        ) : null}
        {(single?.type === 'text' || single?.type === 'formula') && !editing && (
          <button type="button" className="lab-chip" onClick={() => store.setEditing(single.id)}>
            Изменить
          </button>
        )}
        <Btn icon="copy" label="Дублировать (Ctrl+D)" onClick={store.duplicate} />
        {sel.length > 1 && !sel.every((i) => i.group && i.group === sel[0]!.group) && <Btn icon="group" label="Сгруппировать (Ctrl+G)" onClick={() => store.groupSelection()} />}
        {sel.some((i) => i.group) && <Btn icon="ungroup" label="Разгруппировать (Ctrl+Shift+G)" onClick={() => store.ungroupSelection()} />}
        <Btn icon="rotate" label="Повернуть на 15°" onClick={() => store.rotateSelection(15)} />
        <Btn icon="rotate90" label="Повернуть на 90°" onClick={() => store.rotateSelection(90)} />
        <Btn icon="flip" label="Отразить слева направо" onClick={() => store.flipSelection()} />
        <Btn icon="flipV" label="Отразить сверху вниз" onClick={() => store.flipSelection(true)} />
        <Btn icon="front" label="На передний план" onClick={() => store.toFront()} />
        <Btn icon="back" label="На задний план" onClick={() => store.toBack()} />
        <Btn icon={locked ? 'lock' : 'unlock'} label={locked ? 'Открепить' : 'Закрепить'} pressed={locked} onClick={() => store.toggleLock()} />
        <Btn icon="trash" label="Удалить (Delete)" onClick={store.deleteSelection} />
      </div>
      {pokazatNastroyki && (
        <div className="lab-ctx__row lab-ctx__row--tool">
          {actions.map((a, i) => (
            <ActionControl key={i} a={a as ContextAction<Record<string, unknown>>} item={single} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Телефонная раскладка доски — та же граница, что в lab.css. */
const TELEFON = '(max-width: 767.98px)';
function useTelefon(): boolean {
  const [t, setT] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(TELEFON).matches);
  useLayoutEffect(() => {
    const m = window.matchMedia?.(TELEFON);
    if (!m) return undefined;
    const on = () => setT(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return t;
}
