'use client';

import { useRef } from 'react';
import { fitViewport, unionRect, itemBounds, zoomAt } from '../core/transform';
import type { Background } from '../core/types';
import type { Mode } from '../core/store';
import { useLab, useStore } from '../core/useLab';
import { PALETTE } from '../tools/kit';
import { Icon } from './icons';

const MODES: { mode: Mode; icon: string; label: string }[] = [
  { mode: 'select', icon: 'select', label: 'Выделение' },
  { mode: 'lasso', icon: 'lasso', label: 'Лассо: обвести и выделить написанное' },
  { mode: 'pan', icon: 'hand', label: 'Рука (пробел)' },
  { mode: 'pen', icon: 'pen', label: 'Перо' },
  { mode: 'marker', icon: 'marker', label: 'Маркер' },
  { mode: 'eraser', icon: 'eraser', label: 'Ластик' },
  { mode: 'line', icon: 'line', label: 'Отрезок' },
  { mode: 'arrow', icon: 'arrow', label: 'Стрелка' },
  { mode: 'text', icon: 'text', label: 'Текст' },
  { mode: 'formula', icon: 'formula', label: 'Формула (LaTeX)' },
];

/** Нижняя плавающая панель: режимы рисования, цвет, толщина. */
export function BottomBar() {
  const store = useStore();
  const mode = useLab((s) => s.mode);
  const color = useLab((s) => s.color);
  const width = useLab((s) => s.width);
  const file = useRef<HTMLInputElement>(null);

  const insertImage = (f: File) => {
    if (f.size > 3_000_000) {
      store.toast('Картинка больше 3 МБ — уменьшите её');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 400 / Math.max(img.width, img.height));
        store.addItem({ type: 'image', props: { src: String(reader.result), w: img.width * k, h: img.height * k } });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(f);
  };

  return (
    <div className="lab-bottom" role="toolbar" aria-label="Рисование">
      {MODES.map((m) => (
        <button
          key={m.mode}
          type="button"
          className="lab-ibtn"
          aria-pressed={mode === m.mode}
          aria-label={m.label}
          title={m.label}
          onClick={() => store.setMode(m.mode)}
        >
          <Icon name={m.icon} />
        </button>
      ))}
      <button type="button" className="lab-ibtn" aria-label="Вставить изображение" title="Вставить изображение" onClick={() => file.current?.click()}>
        <Icon name="image" />
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) insertImage(f);
          e.target.value = '';
        }}
      />
      <span className="lab-sep" aria-hidden="true" />
      <div className="lab-palette" role="radiogroup" aria-label="Цвет">
        {PALETTE.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={color === c}
            aria-label={`Цвет ${c}`}
            className="lab-swatch"
            style={{ ['--sw' as string]: c }}
            onClick={() => {
              store.setColor(c);
              const sel = store.getState().selection;
              for (const id of sel) {
                const it = store.itemById(id);
                if (it && 'color' in it.props) store.updateProps(id, { color: c });
              }
            }}
          />
        ))}
      </div>
      <label className="lab-width" title="Толщина линии">
        <span className="lab-sr">Толщина линии</span>
        <input type="range" min={1} max={12} value={width} onChange={(e) => store.setWidth(Number(e.target.value))} />
        <span className="lab-width__dot" style={{ width: width + 4, height: width + 4, background: color }} aria-hidden="true" />
      </label>
    </div>
  );
}

const BGS: { id: Background; label: string }[] = [
  { id: 'plain', label: 'Чистый фон' },
  { id: 'grid', label: 'Клетка' },
  { id: 'dots', label: 'Точки' },
  { id: 'iso', label: 'Изометрическая сетка' },
];

/** Правая мини-панель. */
export function SideBar({ onFullscreen }: { onFullscreen: () => void }) {
  const store = useStore();
  const canUndo = useLab((s) => s.canUndo);
  const canRedo = useLab((s) => s.canRedo);
  const bg = useLab((s) => s.board.settings.background);
  const snap = useLab((s) => s.board.settings.snap);
  const readOnly = useLab((s) => s.readOnly);
  const zoom = useLab((s) => s.board.viewport.zoom);
  const zoomBy = (k: number) => {
    const { screen, board } = store.getState();
    store.setViewport(zoomAt(board.viewport, { x: screen.w / 2, y: screen.h / 2 }, k));
  };
  const fit = () => {
    const { screen, board } = store.getState();
    const r = unionRect(board.items.map(itemBounds));
    if (r) store.setViewport(fitViewport(r, screen.w, screen.h));
    else store.setViewport({ x: screen.w / 2, y: screen.h / 2, zoom: 1 });
  };
  const nextBg = BGS[(BGS.findIndex((b) => b.id === bg) + 1) % BGS.length]!;
  return (
    <div className="lab-side" role="toolbar" aria-label="Вид" aria-orientation="vertical">
      <button type="button" className="lab-ibtn" aria-label="Во весь экран" title="Во весь экран" onClick={onFullscreen}>
        <Icon name="fullscreen" />
      </button>
      {!readOnly && (
        <>
          <button type="button" className="lab-ibtn" aria-label="Отменить (Ctrl+Z)" title="Отменить (Ctrl+Z)" disabled={!canUndo} onClick={store.undo}>
            <Icon name="undo" />
          </button>
          <button type="button" className="lab-ibtn" aria-label="Повторить (Ctrl+Shift+Z)" title="Повторить (Ctrl+Shift+Z)" disabled={!canRedo} onClick={store.redo}>
            <Icon name="redo" />
          </button>
          <button
            type="button"
            className="lab-ibtn"
            aria-label={`Фон: ${BGS.find((b) => b.id === bg)!.label}. Сменить на «${nextBg.label}»`}
            title={`Фон: ${BGS.find((b) => b.id === bg)!.label}`}
            onClick={() => store.setSettings({ background: nextBg.id })}
          >
            <Icon name="grid" />
          </button>
          <button type="button" className="lab-ibtn" aria-label="Привязка к сетке" title="Привязка к сетке" aria-pressed={snap} onClick={() => store.setSettings({ snap: !snap })}>
            <Icon name="magnet" />
          </button>
        </>
      )}
      <button type="button" className="lab-ibtn" aria-label="Приблизить" title="Приблизить" onClick={() => zoomBy(1.25)}>
        <Icon name="zoomIn" />
      </button>
      <span className="lab-zoom" aria-live="polite">
        {Math.round(zoom * 100)}%
      </span>
      <button type="button" className="lab-ibtn" aria-label="Отдалить" title="Отдалить" onClick={() => zoomBy(0.8)}>
        <Icon name="zoomOut" />
      </button>
      <button type="button" className="lab-ibtn" aria-label="Показать всё" title="Показать всё" onClick={fit}>
        <Icon name="fit" />
      </button>
    </div>
  );
}
