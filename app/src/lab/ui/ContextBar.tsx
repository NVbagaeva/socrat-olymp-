'use client';

import { useLayoutEffect, useRef, useState } from 'react';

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
            if (opt) set(a.key, opt.value);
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
  /* Высота панели: у задачи из банка она в несколько строк. */
  const bar = useRef<HTMLDivElement>(null);
  const [barH, setBarH] = useState(96);
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      const h = el.offsetHeight;
      if (h > 0) setBarH((was) => (Math.abs(h - was) > 4 ? h : was));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sel = items.filter((i) => selection.includes(i.id));
  if (!sel.length) return null;
  const r = unionRect(sel.map(itemBounds))!;
  const top = worldToScreen(vp, { x: r.x + r.w / 2, y: r.y });
  const bottom = worldToScreen(vp, { x: r.x + r.w / 2, y: r.y + r.h });
  const single = sel.length === 1 ? sel[0]! : null;
  const tool = single ? getTool(single.type) : undefined;
  const actions = single && tool?.contextActions ? tool.contextActions(single) : [];
  const locked = sel.every((i) => i.locked);
  // Над объектом, если есть место (по настоящей высоте панели); иначе — под ним.
  const above = top.y > barH + 56;
  // Ни над, ни под объектом не помещается (высокий объект) — у верхнего края холста
  const below = bottom.y + 44 + barH < screen.h - 96;
  const pinned = !above && !below;
  const y = above ? Math.max(8, top.y - 44) : pinned ? 8 : Math.min(screen.h - 60, bottom.y + 44);
  const x = Math.max(8, Math.min(screen.w - 8, top.x));
  return (
    <div
      ref={bar}
      className="lab-ctx"
      role="toolbar"
      aria-label="Действия с объектом"
      style={{ left: x, top: y, transform: `translate(-50%, ${above && !pinned ? '-100%' : '0'})` }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="lab-ctx__row">
        {tool && <span className="lab-ctx__title">{tool.title}</span>}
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
      {actions.length > 0 && single && (
        <div className="lab-ctx__row lab-ctx__row--tool">
          {actions.map((a, i) => (
            <ActionControl key={i} a={a as ContextAction<Record<string, unknown>>} item={single} />
          ))}
        </div>
      )}
    </div>
  );
}
