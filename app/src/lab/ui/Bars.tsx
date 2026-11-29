'use client';

import { LC } from '../core/colors';

import { useRef, useState } from 'react';
import { fitViewport, unionRect, itemBounds, zoomAt } from '../core/transform';
import type { Background } from '../core/types';
import type { GeoTool, Mode } from '../core/store';
import { useLab, useStore } from '../core/useLab';
import type { Brush } from './strokes';
import { Icon } from './icons';
import { insertImage, pasteFromClipboard } from './insertImage';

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


export const SWATCHES = [LC.ink, LC.navy, LC.blue, LC.teal, LC.green, LC.lime, LC.yellow, LC.amber, LC.red, LC.pink, LC.violet, LC.brown, LC.silver, LC.white];


/* ── Нижняя панель как в iPad: ручки с кончиком текущего цвета ── */
type PenId = Brush | 'eraser' | 'objeraser' | 'lasso';
const PENS: { id: PenId; title: string }[] = [
  { id: 'gel', title: 'Гелевая ручка' },
  { id: 'ballpoint', title: 'Шариковая ручка' },
  { id: 'fountain', title: 'Перо' },
  { id: 'pencil', title: 'Карандаш' },
  { id: 'pastel', title: 'Пастель' },
  { id: 'highlighter', title: 'Текстовыделитель' },
  { id: 'eraser', title: 'Ластик' },
  { id: 'objeraser', title: 'Ластик объектов' },
  { id: 'lasso', title: 'Лассо' },
];
const WIDTHS = [1.5, 3, 5, 8, 13];
const PEN_TIPS: Record<PenId, string> = {"gel": "Гелевая ручка — ровная линия с нажимом стилуса. Ещё раз — толщина и прозрачность", "ballpoint": "Шариковая ручка — тонкая, почти без нажима", "fountain": "Перо — каллиграфия: тонко вдоль среза, широко поперёк", "pencil": "Карандаш — с зерном, как на бумаге", "pastel": "Пастель — широкая мягкая линия", "highlighter": "Текстовыделитель — полупрозрачная заливка поверх", "eraser": "Ластик — стирает только то, где провели: часть линии", "objeraser": "Ластик объектов — касание убирает линию, фигуру или картинку целиком", "lasso": "Лассо — обведите написанное, чтобы выделить и перенести"};

/** Рисунок ручки: корпус, кончик и цветной поясок, как в наборе инструментов iPad. */
function PenArt({ id, color }: { id: PenId; color: string }) {
  const body = (
    <>
      <rect x="7" y="24" width="16" height="64" rx="2" className="lab-pen__body" />
      <rect x="7" y="24" width="4" height="64" className="lab-pen__shine" />
    </>
  );
  const band = (y: number) => <rect x="7" y={y} width="16" height="5" fill={color} />;
  switch (id) {
    case 'gel':
      return (
        <>
          {body}
          <path d="M7 24L13 9h4l6 15z" className="lab-pen__cone" />
          <path d="M13 9l2-6 2 6z" fill={color} />
          {band(34)}
        </>
      );
    case 'ballpoint':
      return (
        <>
          {body}
          <path d="M7 24L14 6h2l7 18z" className="lab-pen__cone" />
          <circle cx="15" cy="5" r="1.6" fill={color} />
          {band(44)}
        </>
      );
    case 'fountain':
      return (
        <>
          {body}
          <path d="M8 24C8 16 15 2 15 2s7 14 7 22z" fill={color} />
          <path d="M15 6v12" stroke="var(--color-surface)" strokeWidth="1" />
          <circle cx="15" cy="18" r="1.4" fill="var(--color-surface)" />
        </>
      );
    case 'pencil':
      return (
        <>
          {body}
          <path d="M7 24L15 6l8 18z" className="lab-pen__wood" />
          <path d="M12 13l3-7 3 7z" fill={color} />
          {band(24)}
        </>
      );
    case 'pastel':
      return (
        <>
          {body}
          <path d="M8 24V12c0-5 14-5 14 0v12z" fill={color} />
          <path d="M8 26h14" stroke="var(--color-surface)" strokeWidth="1.5" />
        </>
      );
    case 'highlighter':
      return (
        <>
          {body}
          <path d="M7 24l3-12h10l3 12z" className="lab-pen__cone" />
          <path d="M10 12l1-7h9l-1 7z" fill={color} fillOpacity={0.75} />
          {band(36)}
        </>
      );
    case 'eraser':
      return (
        <>
          {body}
          <rect x="7" y="6" width="16" height="20" rx="3" className="lab-pen__eraser" />
          <path d="M11 13l8 8M19 13l-8 8" className="lab-pen__x" />
        </>
      );
    case 'objeraser':
      return (
        <>
          {body}
          <rect x="7" y="6" width="16" height="20" rx="3" className="lab-pen__eraser" />
          <rect x="11" y="12" width="8" height="8" rx="1" className="lab-pen__x" fill="none" />
        </>
      );
    case 'lasso':
      return (
        <>
          {body}
          <path d="M7 24L15 8l8 16z" className="lab-pen__cone" />
          <ellipse cx="15" cy="14" rx="9" ry="6" className="lab-pen__lasso" />
        </>
      );
  }
}

/** Нижняя панель: отменить/повторить, ручки, цвета, остальные режимы. */
export function BottomBar() {
  const store = useStore();
  const mode = useLab((s) => s.mode);
  const color = useLab((s) => s.color);
  const brush = useLab((s) => s.brush);
  const width = useLab((s) => s.width);
  const opacity = useLab((s) => s.opacity);
  const recent = useLab((s) => s.recent);
  const canUndo = useLab((s) => s.canUndo);
  const canRedo = useLab((s) => s.canRedo);
  const geo = useLab((s) => s.geo);
  const file = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [pic, setPic] = useState(false);
  const [penPop, setPenPop] = useState(false);
  const [palette, setPalette] = useState(false);
  const [more, setMore] = useState(false);

  const eraseKind = useLab((s) => s.eraseKind);
  const active: PenId | null = mode === 'eraser' ? (eraseKind === 'object' ? 'objeraser' : 'eraser') : mode === 'lasso' ? 'lasso' : mode === 'marker' ? 'highlighter' : mode === 'pen' ? brush : null;
  const choose = (id: PenId) => {
    if (active === id) {
      // Повторный тап — окно толщины и прозрачности
      if (id !== 'lasso' && id !== 'objeraser') setPenPop(!penPop);
      return;
    }
    setPenPop(false);
    if (id === 'eraser' || id === 'objeraser') store.setEraser(id === 'eraser' ? 'part' : 'object');
    else if (id === 'lasso') store.setMode(id);
    else store.setBrush(id);
  };
  const pick = (c: string) => {
    store.setColor(c);
    for (const id of store.getState().selection) {
      const it = store.itemById(id);
      if (it && 'color' in it.props) store.updateProps(id, { color: c });
    }
  };
  const close = () => {
    setPenPop(false);
    setPalette(false);
    setMore(false);
    setPic(false);
  };

  return (
    <div className="lab-dock">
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
      {penPop && active && active !== 'lasso' && (
        <div className="lab-penpop" role="dialog" aria-label="Толщина и прозрачность">
          <div className="lab-penpop__widths" role="radiogroup" aria-label="Толщина">
            {WIDTHS.map((w) => (
              <button
                key={w}
                type="button"
                role="radio"
                aria-checked={Math.abs(width - w) < 0.6}
                aria-label={`Толщина ${w}`}
                className="lab-penpop__w"
                onClick={() => store.setWidth(w)}
              >
                <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                  <path d="M10 28c4-12 8-14 10-6s6 6 10-10" fill="none" stroke="currentColor" strokeWidth={Math.min(9, w * (active === 'highlighter' ? 1.6 : 0.9))} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
          {active !== 'eraser' && (
            <label className="lab-penpop__op" style={{ ['--c' as string]: color }}>
              <span className="lab-sr">Прозрачность</span>
              <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => store.setOpacity(Number(e.target.value))} />
              <output>{Math.round(opacity * 100)}%</output>
            </label>
          )}
        </div>
      )}
      {palette && (
        <div className="lab-palette-pop" role="dialog" aria-label="Палитра">
          <div className="lab-palette-grid">
            {SWATCHES.map((c) => (
              <button key={c} type="button" className="lab-swatch lab-swatch--big" aria-label={`Цвет ${c}`} aria-checked={color === c} role="radio" style={{ ['--sw' as string]: c }} onClick={() => { pick(c); setPalette(false); }} />
            ))}
          </div>
          <label className="lab-custom-color">
            <input type="color" value={color} onChange={(e) => pick(e.target.value)} onBlur={() => setPalette(false)} />
            <span>Свой цвет</span>
          </label>
          {recent.length > 0 && (
            <div className="lab-palette-recent">
              <span>Недавние</span>
              {recent.map((c) => (
                <button key={c} type="button" className="lab-swatch" aria-label={`Цвет ${c}`} style={{ ['--sw' as string]: c }} onClick={() => { pick(c); setPalette(false); }} />
              ))}
            </div>
          )}
        </div>
      )}
      {more && (
        <div className="lab-brushes lab-more" role="group" aria-label="Ещё инструменты">
          {[
            { label: 'Построения', icon: 'geo', on: () => store.setGeo(geo), pressed: mode === 'geo' },
            ...RIGHT.filter((m) => m.mode !== 'eraser').map((m) => ({ label: m.label, icon: m.icon, on: () => store.setMode(m.mode), pressed: mode === m.mode })),
            { label: 'Линейка', icon: 'ruler', on: () => store.addTool('ruler'), pressed: false },
            { label: 'Картинка', icon: 'image', on: null, pressed: false },
          ].map((m) => (
            <button
              key={m.label}
              type="button"
              className="lab-brush"
              aria-pressed={m.pressed}
              onClick={() => {
                if (m.on) m.on();
                else file.current?.click();
                setMore(false);
              }}
            >
              <span className="lab-brush__ico">
                <Icon name={m.icon} size={22} />
              </span>
              <span>{m.label.split(':')[0]!.replace(' (LaTeX)', '')}</span>
            </button>
          ))}
        </div>
      )}
      {pic && (
        <div className="lab-brushes lab-more" role="group" aria-label="Картинка">
          {[
            { id: 'file', label: 'Фото или файл', icon: 'image' },
            { id: 'camera', label: 'Снять камерой', icon: 'camera' },
            { id: 'paste', label: 'Из буфера', icon: 'paste' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              className="lab-brush"
              onClick={() => {
                setPic(false);
                if (m.id === 'file') file.current?.click();
                else if (m.id === 'camera') camera.current?.click();
                else void pasteFromClipboard(store);
              }}
            >
              <span className="lab-brush__ico">
                <Icon name={m.icon} size={22} />
              </span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="lab-tray" role="toolbar" aria-label="Рисование">
        <div className="lab-tray__undo">
          <button type="button" className="lab-round" aria-label="Отменить" data-tip="Отменить последнее действие (Ctrl+Z)" disabled={!canUndo} onClick={store.undo}>
            <Icon name="undo" size={18} />
          </button>
          <button type="button" className="lab-round" aria-label="Повторить" data-tip="Вернуть отменённое (Ctrl+Shift+Z)" disabled={!canRedo} onClick={store.redo}>
            <Icon name="redo" size={18} />
          </button>
        </div>
        <div className="lab-tray__mini">
          {LEFT.filter((m) => m.mode !== 'lasso').map((m) => (
            <button key={m.mode} type="button" className="lab-round" aria-pressed={mode === m.mode} aria-label={m.label} data-tip={m.mode === 'select' ? 'Выделение: тап — выбрать, тянуть — двигать, рамкой — несколько' : 'Рука: двигать доску (или пробел, или два пальца)'} onClick={() => { close(); store.setMode(m.mode); }}>
              <Icon name={m.icon} size={18} />
            </button>
          ))}
        </div>
        <div className="lab-pens" role="radiogroup" aria-label="Ручки">
          {PENS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={active === p.id} aria-label={p.title} data-tip={PEN_TIPS[p.id]} className="lab-pen" onClick={() => choose(p.id)}>
              <svg viewBox="0 0 30 92" width="30" height="92" aria-hidden="true">
                <PenArt id={p.id} color={color} />
              </svg>
            </button>
          ))}
        </div>
        <div className="lab-tray__colors" role="radiogroup" aria-label="Цвет">
          {SWATCHES.slice(0, 6).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`Цвет ${c}`} className="lab-swatch" style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
          ))}
        </div>
        <div className="lab-tray__mini">
          <button type="button" className="lab-round lab-round--wheel" aria-expanded={palette} aria-label="Палитра" data-tip="Все цвета и свой цвет" onClick={() => { setPalette(!palette); setMore(false); setPic(false); setPenPop(false); }} />
          <button type="button" className="lab-round" aria-expanded={pic} aria-label="Вставить картинку" data-tip="Картинка: фото, файл, камера или скриншот из буфера" onClick={() => { setPic(!pic); setMore(false); setPalette(false); setPenPop(false); }}>
            <Icon name="image" size={18} />
          </button>
          <button type="button" className="lab-round" aria-expanded={more} aria-label="Ещё инструменты" data-tip="Ещё: построения, текст, формула, заливка, линейка, картинка" onClick={() => { setMore(!more); setPic(false); setPalette(false); setPenPop(false); }}>
            <Icon name="more" size={18} />
          </button>
        </div>
        <input
          ref={file}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void insertImage(store, f);
            e.target.value = '';
          }}
        />
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void insertImage(store, f);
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
  const count = useLab((s) => s.board.items.length);
  const [ask, setAsk] = useState(false);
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
    <div className="lab-side" data-tip-side="left" role="toolbar" aria-label="Вид" aria-orientation="vertical">
      <button type="button" className="lab-ibtn" aria-label="Во весь экран" data-tip="Во весь экран" onClick={onFullscreen}>
        <Icon name="fullscreen" />
      </button>
      {!readOnly && (
        <>
          <button type="button" className="lab-ibtn" aria-label="Отменить (Ctrl+Z)" data-tip="Отменить (Ctrl+Z)" disabled={!canUndo} onClick={store.undo}>
            <Icon name="undo" />
          </button>
          <button type="button" className="lab-ibtn" aria-label="Повторить (Ctrl+Shift+Z)" data-tip="Повторить (Ctrl+Shift+Z)" disabled={!canRedo} onClick={store.redo}>
            <Icon name="redo" />
          </button>
          <button
            type="button"
            className="lab-ibtn"
            aria-label={`Фон: ${BGS.find((b) => b.id === bg)!.label}. Сменить на «${nextBg.label}»`}
            data-tip={`Фон: ${BGS.find((b) => b.id === bg)!.label}. Нажмите — сменить`}
            onClick={() => store.setSettings({ background: nextBg.id })}
          >
            <Icon name="grid" />
          </button>
          <button type="button" className="lab-ibtn" aria-label="Привязка к сетке" data-tip="Привязка к сетке" aria-pressed={snap} onClick={() => store.setSettings({ snap: !snap })}>
            <Icon name="magnet" />
          </button>
        </>
      )}
      <button type="button" className="lab-ibtn" aria-label="Приблизить" data-tip="Приблизить" onClick={() => zoomBy(1.25)}>
        <Icon name="zoomIn" />
      </button>
      <span className="lab-zoom" aria-live="polite">
        {Math.round(zoom * 100)}%
      </span>
      <button type="button" className="lab-ibtn" aria-label="Отдалить" data-tip="Отдалить" onClick={() => zoomBy(0.8)}>
        <Icon name="zoomOut" />
      </button>
      <button type="button" className="lab-ibtn" aria-label="Показать всё" data-tip="Показать всё" onClick={fit}>
        <Icon name="fit" />
      </button>
      {!readOnly && (
        <div className="lab-clear">
          <button type="button" className="lab-ibtn lab-clear__btn" aria-label="Очистить доску" data-tip="Очистить доску" aria-expanded={ask} disabled={!count} onClick={() => setAsk(!ask)}>
            <Icon name="broom" />
          </button>
          {ask && (
            <div className="lab-clear__pop" role="dialog" aria-label="Очистить доску?">
              <div className="lab-clear__ico" aria-hidden="true">
                <Icon name="broom" size={26} />
              </div>
              <strong>Очистить доску?</strong>
              <p>
                Уберём все объекты: {count}. Передумаете — кнопка <span aria-hidden="true">↶</span> «Отменить» вернёт всё.
              </p>
              <div className="lab-clear__btns">
                <button type="button" className="lab-btn lab-btn--ghost" onClick={() => setAsk(false)}>
                  Оставить
                </button>
                <button
                  type="button"
                  className="lab-btn lab-btn--danger"
                  onClick={() => {
                    store.clearBoard();
                    setAsk(false);
                    store.toast('Доска чистая. Вернуть — «Отменить»');
                  }}
                >
                  Очистить
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

