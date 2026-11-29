'use client';

import { LC } from '../core/colors';

import { useRef, useState } from 'react';
import { fitViewport, unionRect, itemBounds, zoomAt } from '../core/transform';
import type { Background } from '../core/types';
import type { GeoTool, Mode } from '../core/store';
import { useLab, useStore } from '../core/useLab';
import { BRUSHES, type Brush } from './strokes';
import { Icon } from './icons';

const LEFT: { mode: Mode; icon: string; label: string }[] = [
  { mode: 'select', icon: 'select', label: 'Выделение (V)' },
  { mode: 'lasso', icon: 'lasso', label: 'Лассо: обвести и выделить написанное' },
  { mode: 'pan', icon: 'hand', label: 'Рука (пробел)' },
];
const RIGHT: { mode: Mode; icon: string; label: string }[] = [
  { mode: 'eraser', icon: 'eraser', label: 'Ластик' },
  { mode: 'fill', icon: 'fill', label: 'Заливка: тап по фигуре или замкнутому штриху' },
  { mode: 'line', icon: 'line', label: 'Отрезок' },
  { mode: 'arrow', icon: 'arrow', label: 'Стрелка' },
  { mode: 'text', icon: 'text', label: 'Текст' },
  { mode: 'formula', icon: 'formula', label: 'Формула (LaTeX)' },
];
const GEO: { id: GeoTool; title: string; icon: React.ReactNode }[] = [
  { id: 'point', title: 'Точка', icon: <circle cx="12" cy="12" r="3.5" fill="currentColor" /> },
  { id: 'segment', title: 'Отрезок', icon: <><path d="M5 18L19 6" /><circle cx="5" cy="18" r="2" fill="currentColor" /><circle cx="19" cy="6" r="2" fill="currentColor" /></> },
  { id: 'ray', title: 'Луч', icon: <><path d="M5 18L22 4" /><circle cx="5" cy="18" r="2" fill="currentColor" /><circle cx="13" cy="11.5" r="2" fill="currentColor" /></> },
  { id: 'line', title: 'Прямая', icon: <><path d="M2 21L22 3" /><circle cx="8" cy="15.5" r="2" fill="currentColor" /><circle cx="16" cy="8.5" r="2" fill="currentColor" /></> },
  { id: 'circle', title: 'Окружность', icon: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="1.8" fill="currentColor" /><circle cx="20" cy="12" r="1.8" fill="currentColor" /></> },
  { id: 'perp', title: 'Перпендикуляр', icon: <><path d="M3 18h18M12 18V3" /><path d="M12 14h4v4" /></> },
  { id: 'par', title: 'Параллельная', icon: <path d="M3 9L21 5M3 19L21 15" /> },
  { id: 'angle', title: 'Угол', icon: <><path d="M20 19H4l12-12" /><path d="M10 19a6 6 0 0 0-1.8-4.3" /></> },
  { id: 'midpoint', title: 'Середина', icon: <><path d="M4 12h16" /><circle cx="4" cy="12" r="2" fill="currentColor" /><circle cx="20" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2.5" /></> },
];

const BRUSH_ICON: Record<Brush, string> = { gel: 'gel', ballpoint: 'ballpoint', fountain: 'fountain', pencil: 'pencil', pastel: 'pastel', highlighter: 'marker' };

export const SWATCHES = [LC.ink, LC.navy, LC.blue, LC.teal, LC.green, LC.lime, LC.yellow, LC.amber, LC.red, LC.pink, LC.violet, LC.brown, LC.silver, LC.white];

function ModeBtn({ m, mode, onClick }: { m: { mode: Mode; icon: string; label: string }; mode: Mode; onClick: () => void }) {
  return (
    <button type="button" className="lab-ibtn" aria-pressed={mode === m.mode} aria-label={m.label} title={m.label} onClick={onClick}>
      <Icon name={m.icon} />
    </button>
  );
}

/** Нижняя плавающая панель: режимы и кисти. Цвет — ColorPanel. */
export function BottomBar() {
  const store = useStore();
  const mode = useLab((s) => s.mode);
  const color = useLab((s) => s.color);
  const brush = useLab((s) => s.brush);
  const file = useRef<HTMLInputElement>(null);
  const drawing = mode === 'pen' || mode === 'marker';
  const geo = useLab((s) => s.geo);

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
    <div className="lab-dock">
      {drawing && (
        <div className="lab-brushes" role="radiogroup" aria-label="Кисть">
          {BRUSHES.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={(mode === 'marker' ? 'highlighter' : brush) === b.id} className="lab-brush" onClick={() => store.setBrush(b.id)}>
              <span className="lab-brush__ico" style={{ color }}>
                <Icon name={BRUSH_ICON[b.id]} size={22} />
              </span>
              <span>{b.title}</span>
            </button>
          ))}
        </div>
      )}
      {mode === 'geo' && (
        <div className="lab-brushes" role="radiogroup" aria-label="Построения">
          {GEO.map((g) => (
            <button key={g.id} type="button" role="radio" aria-checked={geo === g.id} className="lab-brush" onClick={() => store.setGeo(g.id)}>
              <span className="lab-brush__ico">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                  {g.icon}
                </svg>
              </span>
              <span>{g.title}</span>
            </button>
          ))}
        </div>
      )}
      <div className="lab-bottom" role="toolbar" aria-label="Рисование">
        {LEFT.map((m) => (
          <ModeBtn key={m.mode} m={m} mode={mode} onClick={() => store.setMode(m.mode)} />
        ))}
        <span className="lab-sep" aria-hidden="true" />
        <button type="button" className="lab-ibtn lab-ibtn--brush" aria-pressed={mode === 'pen'} aria-label="Перо и кисти" title="Перо и кисти" onClick={() => store.setBrush(brush === 'highlighter' ? 'gel' : brush)}>
          <Icon name={BRUSH_ICON[brush === 'highlighter' ? 'gel' : brush]} />
          <span className="lab-ibtn__ink" style={{ background: color }} />
        </button>
        <button type="button" className="lab-ibtn" aria-pressed={mode === 'marker'} aria-label="Текстовыделитель" title="Текстовыделитель" onClick={() => store.setBrush('highlighter')}>
          <Icon name="marker" />
        </button>
        <button type="button" className="lab-ibtn" aria-pressed={mode === 'geo'} aria-label="Построения: точка, отрезок, луч, прямая, окружность" title="Построения (как в GeoGebra)" onClick={() => store.setGeo(geo)}>
          <Icon name="geo" />
        </button>
        {RIGHT.map((m) => (
          <ModeBtn key={m.mode} m={m} mode={mode} onClick={() => store.setMode(m.mode)} />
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
      </div>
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

/** Цвет и толщина — отдельной панелью слева: на телефоне нижняя панель и так длинная. */
export function ColorPanel() {
  const store = useStore();
  const color = useLab((s) => s.color);
  const width = useLab((s) => s.width);
  const recent = useLab((s) => s.recent);
  const [palette, setPalette] = useState(false);
  const pick = (c: string) => {
    store.setColor(c);
    for (const id of store.getState().selection) {
      const it = store.itemById(id);
      if (it && 'color' in it.props) store.updateProps(id, { color: c });
    }
  };
  return (
    <div className="lab-colors">
      <div className="lab-colors__bar" role="radiogroup" aria-label="Цвет">
        {SWATCHES.slice(0, 6).map((c) => (
          <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`Цвет ${c}`} className="lab-swatch" style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
        ))}
        <button type="button" className="lab-ibtn lab-ibtn--palette" aria-expanded={palette} aria-label="Палитра и толщина" title="Палитра и толщина" onClick={() => setPalette(!palette)}>
          <span className="lab-palette-cur" style={{ background: color }} />
        </button>
      </div>
      {palette && (
        <div className="lab-palette-pop lab-colors__pop" role="dialog" aria-label="Палитра">
          <div className="lab-palette-grid">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className="lab-swatch lab-swatch--big" aria-label={`Цвет ${c}`} aria-checked={color === c} role="radio" style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
            ))}
          </div>
          <label className="lab-custom-color">
            <input type="color" value={color} onChange={(e) => pick(e.target.value)} />
            <span>Свой цвет</span>
          </label>
          {recent.length > 0 && (
            <div className="lab-palette-recent">
              <span>Недавние</span>
              {recent.map((c) => (
                <button key={c} type="button" className="lab-swatch" aria-label={`Цвет ${c}`} style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
              ))}
            </div>
          )}
          <label className="lab-width lab-width--pop">
            <span>Толщина</span>
            <input type="range" min={1} max={16} value={width} onChange={(e) => store.setWidth(Number(e.target.value))} />
            <span className="lab-width__dot" style={{ width: width + 4, height: width + 4, background: color }} aria-hidden="true" />
          </label>
        </div>
      )}
    </div>
  );
}
