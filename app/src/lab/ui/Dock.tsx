'use client';

import { useEffect, useRef, useState } from 'react';
import { LC } from '../core/colors';
import { ERASER_SIZES, type DockSide, type GeoTool, type Mode } from '../core/store';
import { useLab, useStore } from '../core/useLab';
import { SWATCHES } from './Bars';
import { Icon } from './icons';
import { insertImages, pasteFromClipboard } from './insertImage';
import type { Brush } from './strokes';

/**
 * Панель рисования — плавающая «таблетка», как набор инструментов в
 * заметках на iPhone/iPad. Её берут за хват и переносят к любому краю
 * холста (у боковых краёв она вертикальная), можно свернуть в кружок.
 * Четыре инструмента: ручка, карандаш, текстовыделитель, ластик;
 * повторный тап по выбранному открывает его настройки — вид кисти,
 * толщину и прозрачность (свои у каждой кисти), у ластика — режим
 * («Точный» / «Объектом») и размер.
 */
type Slot = 'pen' | 'pencil' | 'highlighter' | 'eraser';
const SLOTS: { id: Slot; title: string; brushes: Brush[] }[] = [
  { id: 'pen', title: 'Ручка', brushes: ['gel', 'ballpoint', 'fountain'] },
  { id: 'pencil', title: 'Карандаш', brushes: ['pencil', 'pastel'] },
  { id: 'highlighter', title: 'Текстовыделитель', brushes: ['highlighter'] },
  { id: 'eraser', title: 'Ластик', brushes: [] },
];
const BRUSH_TITLE: Record<Brush, string> = {
  gel: 'Гелевая',
  ballpoint: 'Шариковая',
  fountain: 'Перо',
  pencil: 'Карандаш',
  pastel: 'Пастель',
  highlighter: 'Текстовыделитель',
};
const WIDTHS = [1.5, 3, 5, 8, 13];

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

const MORE: { mode: Mode; icon: string; label: string }[] = [
  { mode: 'fill', icon: 'fill', label: 'Заливка' },
  { mode: 'line', icon: 'line', label: 'Отрезок' },
  { mode: 'arrow', icon: 'arrow', label: 'Стрелка' },
  { mode: 'text', icon: 'text', label: 'Текст' },
  { mode: 'formula', icon: 'formula', label: 'Формула' },
];

/**
 * Рисунок инструмента: белый корпус с объёмом (блик и тени по краям),
 * кольцо и кончик — выбранного цвета. Каждая деталь рисуется дважды:
 * цвет и поверх — общая «цилиндрическая» растушёвка (PenDefs).
 */
function Part({ d, fill, flat }: { d: string; fill: string; flat?: boolean }) {
  return (
    <>
      <path d={d} fill={fill} />
      {!flat && <path d={d} fill="url(#lab-pen-shade)" />}
    </>
  );
}
const METAL = LC.silver;
const BODY = LC.white;

function PenArt({ id, color }: { id: Brush | 'eraser'; color: string }) {
  /** Корпус от y вниз и цветное кольцо на нём. */
  const barrel = (y: number, band: number, x = 6.5, w = 17) => (
    <>
      <Part d={`M${x} ${y}h${w}V92h${-w}z`} fill={BODY} />
      <Part d={`M${x - 0.4} ${band}h${w + 0.8}v4.6h${-w - 0.8}z`} fill={color} />
    </>
  );
  switch (id) {
    case 'gel':
      // Ручка: металлический конус и тонкий пишущий узел
      return (
        <>
          {barrel(26, 38)}
          <Part d="M8 26.5L13 9.5h4l5 17z" fill={METAL} />
          <Part d="M13.6 9.6L14.4 4.4a0.6 0.6 0 0 1 1.2 0l0.8 5.2z" fill={color} />
        </>
      );
    case 'ballpoint':
      // Шариковая: белый носик, металл только у самого кончика
      return (
        <>
          {barrel(28, 44)}
          <Part d="M6.5 28.5C7 22 11 15 12.6 11h4.8C19 15 23 22 23.5 28.5z" fill={BODY} />
          <Part d="M12.6 11.2L14 5.6h2l1.4 5.6z" fill={METAL} />
          <circle cx="15" cy="5" r="1.5" fill={color} />
        </>
      );
    case 'fountain':
      // Перо: стальное, с прорезью и отверстием; цвет — на кончике и кольце
      return (
        <>
          {barrel(40, 42, 7.5, 15)}
          <Part d="M7.5 40.5C7.6 36 9.5 33 10.5 30h9c1 3 2.9 6 3 10.5z" fill={BODY} />
          <Part d="M10.2 27h9.6v3.4h-9.6z" fill={METAL} />
          <Part d="M15 1.5C14.4 6 9.6 11.5 9.2 16.5c-.2 2.6 2 6.5 2.6 10.5h6.4c.6-4 2.800-7.900 2.600-10.500C20.400 11.500 15.600 6 15 1.500z" fill={METAL} />
          <path d="M15 4.500V15" stroke={LC.ink} strokeWidth="0.45" fill="none" />
          <circle cx="15" cy="15.6" r="1.05" fill={LC.ink} />
          <path d="M15 1.5c-.3 1.200-.6 2-.9 2.700h1.800c-.3-.7-.6-1.500-.9-2.700z" fill={color} />
        </>
      );
    case 'pencil':
      // Карандаш: гранёный корпус, дерево и грифель выбранного цвета
      return (
        <>
          {barrel(27, 36)}
          <path d="M11.8 41V92M18.2 41V92" stroke={LC.silver} strokeOpacity="0.35" strokeWidth="0.5" fill="none" />
          <Part d="M6.800 28L15 4l8.200 24z" fill="var(--lab-c-f2b84b)" />
          <path d="M12.400 11.600L15 4l2.600 7.600c-.9.500-1.700-.3-2.600.2-.9-.5-1.700.3-2.600-.2z" fill={color} />
          <path d="M6.500 31V27.600q1.400-2 2.800 0 1.400-2 2.800 0 1.450-2 2.900 0 1.450-2 2.900 0 1.400-2 2.800 0 1.400-2 2.800 0V31z" fill={BODY} />
        </>
      );
    case 'pastel':
      // Пастель: цветной мелок в белой обёртке
      return (
        <>
          {barrel(30, 40)}
          <Part d="M8 30.500V10.500c0-5.500 14-5.500 14 0v20z" fill={color} />
        </>
      );
    case 'highlighter':
      // Маркер: плечи корпуса и скошенный наконечник
      return (
        <>
          {barrel(42, 50)}
          <Part d="M6.500 42.500C6.500 34 10 33 10 25.500V23h10v2.500C20 33 23.500 34 23.500 42.500z" fill={BODY} />
          <path d="M11 23.200V13.800L18.300 7.300a.8.8 0 0 1 1.300.6V23.200z" fill={color} />
          <path d="M11 13.800L18.300 7.300a.8.8 0 0 1 1.300.6V9.600L11 17z" fill={LC.white} fillOpacity="0.28" />
        </>
      );
    case 'eraser':
      // Ластик: мягкая резинка в металлическом кольце
      return (
        <>
          {barrel(30, 200, 6, 18)}
          <Part d="M8 21V10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v11z" fill="var(--lab-pen-rubber)" />
          <Part d="M6 20.500h18v10H6z" fill={METAL} />
        </>
      );
  }
}

/** Общая растушёвка инструментов: тень по краям и блик слева от середины. Один раз на панель. */
function PenDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <linearGradient id="lab-pen-shade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={LC.grey} stopOpacity="0.42" />
          <stop offset="0.16" stopColor={LC.grey} stopOpacity="0.12" />
          <stop offset="0.36" stopColor={LC.white} stopOpacity="0.6" />
          <stop offset="0.6" stopColor={LC.grey} stopOpacity="0.04" />
          <stop offset="1" stopColor={LC.grey} stopOpacity="0.36" />
        </linearGradient>
      </defs>
    </svg>
  );
}

type Pop = null | 'tool' | 'palette' | 'more' | 'image';

export function Dock() {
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
  const eraser = useLab((s) => s.eraser);
  const eraserSize = useLab((s) => s.eraserSize);
  const fingerDraw = useLab((s) => s.fingerDraw);
  const side = useLab((s) => s.dock);
  const min = useLab((s) => s.dockMin);
  const count = useLab((s) => s.board.items.length);
  const [pop, setPop] = useState<Pop>(null);
  /** Какая кисть стоит в ячейке «Ручка» и «Карандаш» (последняя выбранная). */
  const [held, setHeld] = useState<{ pen: Brush; pencil: Brush }>({ pen: 'gel', pencil: 'pencil' });
  const root = useRef<HTMLDivElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);

  const active: Slot | null =
    mode === 'eraser' ? 'eraser' : mode === 'marker' ? 'highlighter' : mode === 'pen' ? (SLOTS[0]!.brushes.includes(brush) ? 'pen' : 'pencil') : null;

  /* Окно настроек закрывается, когда начали рисовать или тапнули мимо панели */
  useEffect(() => {
    if (!pop) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setPop(null);
    };
    window.addEventListener('pointerdown', away, true);
    return () => window.removeEventListener('pointerdown', away, true);
  }, [pop]);

  const brushOf = (slot: Slot): Brush | 'eraser' => (slot === active && slot !== 'eraser' ? brush : slot === 'pen' ? held.pen : slot === 'pencil' ? held.pencil : slot);
  const choose = (slot: Slot) => {
    if (active === slot) {
      setPop(pop === 'tool' ? null : 'tool');
      return;
    }
    setPop(null);
    const b = brushOf(slot);
    if (b === 'eraser') store.setMode('eraser');
    else store.setBrush(b);
  };
  const pick = (c: string) => {
    store.setColor(c);
    for (const id of store.getState().selection) {
      const it = store.itemById(id);
      if (it && 'color' in it.props) store.updateProps(id, { color: c });
    }
  };
  const toggle = (p: Exclude<Pop, null>) => setPop(pop === p ? null : p);
  const setMode = (m: Mode) => {
    setPop(null);
    store.setMode(m);
  };

  /* ── Перенос панели: тянем за хват, отпускаем — прилипает к ближайшему краю холста ── */
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const onGripDown = (e: React.PointerEvent) => {
    if (e.button > 0) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onGripMove = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = root.current;
    if (!d || d.id !== e.pointerId || !el) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      setPop(null);
      el.dataset.drag = '1';
    }
    el.style.setProperty('--dx', `${dx}px`);
    el.style.setProperty('--dy', `${dy}px`);
  };
  const onGripUp = (e: React.PointerEvent) => {
    const d = drag.current;
    const el = root.current;
    drag.current = null;
    if (!d || !el) return false;
    el.style.removeProperty('--dx');
    el.style.removeProperty('--dy');
    delete el.dataset.drag;
    if (!d.moved || e.type === 'pointercancel') return d.moved;
    const host = el.parentElement!.getBoundingClientRect();
    const fx = (e.clientX - host.left) / host.width;
    const fy = (e.clientY - host.top) / host.height;
    const to: [number, DockSide][] = [
      [fy, 'top'],
      [1 - fy, 'bottom'],
      [fx, 'left'],
      [1 - fx, 'right'],
    ];
    store.setDock(to.sort((a, b) => a[0] - b[0])[0]![1]);
    return true;
  };
  const grip = { onPointerDown: onGripDown, onPointerMove: onGripMove, onPointerUp: onGripUp, onPointerCancel: onGripUp };

  const files = (
    <>
      <input
        ref={file}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void insertImages(store, [...(e.target.files ?? [])]);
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
          void insertImages(store, [...(e.target.files ?? [])]);
          e.target.value = '';
        }}
      />
    </>
  );

  if (min) {
    const cur = active ? brushOf(active) : null;
    return (
      <div ref={root} className="lab-dock lab-dock--min" data-side={side}>
        <PenDefs />
        <button
          type="button"
          className="lab-dock__bubble"
          aria-label="Развернуть панель рисования"
          title="Развернуть панель рисования (можно перетащить)"
          onPointerDown={onGripDown}
          onPointerMove={onGripMove}
          onPointerUp={(e) => {
            if (!onGripUp(e)) store.setDockMin(false);
          }}
          onPointerCancel={onGripUp}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') store.setDockMin(false);
          }}
        >
          {cur ? (
            <svg viewBox="0 0 30 40" width="27" height="36" aria-hidden="true">
              <PenArt id={cur} color={color} />
            </svg>
          ) : (
            <Icon name={mode === 'pan' ? 'hand' : mode === 'lasso' ? 'lasso' : 'pen'} size={22} />
          )}
        </button>
      </div>
    );
  }

  const slot = SLOTS.find((s) => s.id === active);
  return (
    <div ref={root} className="lab-dock" data-side={side}>
      <PenDefs />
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
      {pop === 'tool' && slot && slot.id !== 'eraser' && (
        <div className="lab-penpop" role="dialog" aria-label={`${slot.title}: вид, толщина и прозрачность`}>
          {slot.brushes.length > 1 && (
            <div className="lab-seg" role="radiogroup" aria-label="Вид кисти">
              {slot.brushes.map((b) => (
                <button
                  key={b}
                  type="button"
                  role="radio"
                  aria-checked={brush === b}
                  onClick={() => {
                    store.setBrush(b);
                    setHeld((h) => (slot.id === 'pen' ? { ...h, pen: b } : { ...h, pencil: b }));
                  }}
                >
                  {BRUSH_TITLE[b]}
                </button>
              ))}
            </div>
          )}
          <div className="lab-penpop__widths" role="radiogroup" aria-label="Толщина">
            {WIDTHS.map((w) => (
              <button key={w} type="button" role="radio" aria-checked={Math.abs(width - w) < 0.6} aria-label={`Толщина ${w}`} className="lab-penpop__w" onClick={() => store.setWidth(w)}>
                <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                  <path d="M10 28c4-12 8-14 10-6s6 6 10-10" fill="none" stroke="currentColor" strokeWidth={Math.min(9, w * (slot.id === 'highlighter' ? 1.6 : 0.9))} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
          <label className="lab-penpop__op" style={{ ['--c' as string]: color }}>
            <span className="lab-sr">Прозрачность</span>
            <input type="range" min={0.1} max={1} step={0.05} value={opacity} onChange={(e) => store.setOpacity(Number(e.target.value))} />
            <output>{Math.round(opacity * 100)}%</output>
          </label>
        </div>
      )}
      {pop === 'tool' && slot?.id === 'eraser' && (
        <div className="lab-penpop" role="dialog" aria-label="Ластик: режим и размер">
          <div className="lab-seg" role="radiogroup" aria-label="Режим ластика">
            <button type="button" role="radio" aria-checked={eraser === 'precise'} onClick={() => store.setEraser('precise')}>
              Точный
            </button>
            <button type="button" role="radio" aria-checked={eraser === 'object'} onClick={() => store.setEraser('object')}>
              Объектом
            </button>
          </div>
          <p className="lab-penpop__hint">{eraser === 'precise' ? 'Стирает часть линии — как резинка.' : 'Убирает линию или рисунок целиком.'}</p>
          <div className="lab-penpop__widths" role="radiogroup" aria-label="Размер ластика">
            {ERASER_SIZES.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={eraserSize === r} aria-label={`Размер ${r}`} className="lab-penpop__w" onClick={() => store.setEraserSize(r)}>
                <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                  <circle cx="20" cy="20" r={3 + r * 0.36} fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="lab-penpop__clear"
            disabled={!count}
            onClick={() => {
              store.clearBoard();
              setPop(null);
              store.toast('Доска чистая. Вернуть — «Отменить»');
            }}
          >
            <Icon name="broom" size={18} /> Очистить всю доску
          </button>
        </div>
      )}
      {pop === 'palette' && (
        <div className="lab-palette-pop" role="dialog" aria-label="Палитра">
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
        </div>
      )}
      {pop === 'image' && (
        <div className="lab-brushes lab-more" role="group" aria-label="Картинка на доску">
          <button type="button" className="lab-brush" onClick={() => { file.current?.click(); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="image" size={22} /></span>
            <span>Из файлов</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { camera.current?.click(); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="camera" size={22} /></span>
            <span>Снять камерой</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { void pasteFromClipboard(store); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="clipboard" size={22} /></span>
            <span>Из буфера</span>
          </button>
        </div>
      )}
      {pop === 'more' && (
        <div className="lab-brushes lab-more" role="group" aria-label="Ещё инструменты">
          <button type="button" className="lab-brush" aria-pressed={mode === 'geo'} onClick={() => { store.setGeo(geo); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="geo" size={22} /></span>
            <span>Построения</span>
          </button>
          {MORE.map((m) => (
            <button key={m.mode} type="button" className="lab-brush" aria-pressed={mode === m.mode} onClick={() => setMode(m.mode)}>
              <span className="lab-brush__ico"><Icon name={m.icon} size={22} /></span>
              <span>{m.label}</span>
            </button>
          ))}
          <button type="button" className="lab-brush" onClick={() => { store.addTool('ruler'); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="ruler" size={22} /></span>
            <span>Линейка</span>
          </button>
          <button type="button" className="lab-brush" aria-pressed={fingerDraw} title="Выключено — палец только двигает доску, рисует стилус" onClick={() => store.setFingerDraw(!fingerDraw)}>
            <span className="lab-brush__ico"><Icon name="finger" size={22} /></span>
            <span>Рисовать пальцем</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { setPop(null); store.setDockMin(true); }}>
            <span className="lab-brush__ico"><Icon name="minimize" size={22} /></span>
            <span>Свернуть в кружок</span>
          </button>
        </div>
      )}
      <div className="lab-tray" role="toolbar" aria-label="Рисование" aria-orientation={side === 'left' || side === 'right' ? 'vertical' : 'horizontal'}>
        <div className="lab-tray__grip" role="separator" aria-label="Перетащите панель к другому краю" title="Перетащите панель к другому краю" {...grip}>
          <span />
        </div>
        <div className="lab-tray__nav">
          <button type="button" className="lab-round" aria-label="Отменить" title="Отменить (или тап двумя пальцами)" disabled={!canUndo} onClick={store.undo}>
            <Icon name="undo" size={18} />
          </button>
          <button type="button" className="lab-round" aria-label="Повторить" title="Повторить (или тап тремя пальцами)" disabled={!canRedo} onClick={store.redo}>
            <Icon name="redo" size={18} />
          </button>
          <button type="button" className="lab-round" aria-pressed={mode === 'select'} aria-label="Выделение (V)" title="Выделение (V)" onClick={() => setMode('select')}>
            <Icon name="select" size={18} />
          </button>
          <button type="button" className="lab-round" aria-pressed={mode === 'pan'} aria-label="Рука (пробел)" title="Рука (пробел)" onClick={() => setMode('pan')}>
            <Icon name="hand" size={18} />
          </button>
          <button type="button" className="lab-round" aria-pressed={mode === 'lasso'} aria-label="Лассо: обвести и выделить написанное" title="Лассо: обвести и выделить написанное" onClick={() => setMode('lasso')}>
            <Icon name="lasso" size={18} />
          </button>
          <button type="button" className="lab-round" aria-expanded={pop === 'image'} aria-label="Картинка" title="Картинка: из файлов, с камеры, из буфера" onClick={() => toggle('image')}>
            <Icon name="image" size={18} />
          </button>
        </div>
        <div className="lab-pens" role="radiogroup" aria-label="Инструменты">
          {SLOTS.map((p) => {
            const b = brushOf(p.id);
            const name = b === 'eraser' ? 'Ластик' : p.brushes.length > 1 ? `${p.title}: ${BRUSH_TITLE[b].toLowerCase()}` : p.title;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={active === p.id} aria-label={name} aria-expanded={active === p.id ? pop === 'tool' : undefined} title={active === p.id ? `${name} — настройки: ещё раз` : name} className="lab-pen" onClick={() => choose(p.id)}>
                <svg viewBox="0 0 30 92" width="30" height="92" aria-hidden="true">
                  <PenArt id={b} color={color} />
                </svg>
              </button>
            );
          })}
        </div>
        <div className="lab-tray__colors" role="radiogroup" aria-label="Цвет">
          {SWATCHES.slice(0, 6).map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`Цвет ${c}`} className="lab-swatch" style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
          ))}
        </div>
        <div className="lab-tray__tail">
          <button type="button" className="lab-round lab-round--wheel" aria-expanded={pop === 'palette'} aria-label="Палитра" title="Палитра" style={{ ['--sw' as string]: color }} onClick={() => toggle('palette')} />
          <button type="button" className="lab-round" aria-expanded={pop === 'more'} aria-label="Ещё инструменты" title="Ещё: построения, текст, формула, заливка, линейка" onClick={() => toggle('more')}>
            <Icon name="more" size={18} />
          </button>
        </div>
        {files}
      </div>
    </div>
  );
}
