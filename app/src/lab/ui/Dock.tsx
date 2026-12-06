'use client';

import { useEffect, useRef, useState } from 'react';
import { assetUrl } from '@/lib/assetUrl';
import { ERASER_SIZES, type DockSide, type GeoTool, type Mode } from '../core/store';
import { useLab, useStore } from '../core/useLab';
import { SWATCHES } from './Bars';
import { Icon } from './icons';
import { insertImages, pasteFromClipboard } from './insertImage';
import { insertPdf, isPdf } from './insertPdf';
import type { Brush } from './strokes';
import { usePhone } from './usePhone';
import { getTool } from '../core/registry';
import type { ShapeKind } from '../tools/shapes/shape';
import { DASH_OPTIONS, dashArray, type Dash } from '../tools/kit';

/** Фигуры, которые рисуют протяжкой (из «Ещё»). Остальные — в панели инструментов. */
const DRAG_SHAPES: { kind: ShapeKind; label: string }[] = [
  { kind: 'rect', label: 'Прямоугольник' },
  { kind: 'ellipse', label: 'Эллипс, круг' },
  { kind: 'triangle', label: 'Треугольник' },
  { kind: 'rightTriangle', label: 'Прямоугольный треугольник' },
  { kind: 'rhombus', label: 'Ромб' },
  { kind: 'trapezoid', label: 'Трапеция' },
  { kind: 'parallelogram', label: 'Параллелограмм' },
];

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
  { mode: 'laser', icon: 'laser', label: 'Указка' },
];

/**
 * Картинка инструмента — фотография (public/images/lab/pens, собирает
 * scripts/build-lab-pens.mjs) в три слоя: сам инструмент, выбранный цвет
 * по маске кольца и кончика, поверх — их свет и тень, чтобы кольцо
 * оставалось объёмным при любом цвете. У ластика красить нечего.
 */
const PHOTO: Record<Brush | 'eraser', string> = {
  gel: 'ruchka',
  ballpoint: 'sharik',
  fountain: 'pero',
  pencil: 'karandash',
  pastel: 'karandash',
  highlighter: 'marker',
  eraser: 'lastik',
};

function PenArt({ id, color }: { id: Brush | 'eraser'; color: string }) {
  const url = (tail: string) => assetUrl(`/images/lab/pens/${PHOTO[id]}${tail}`);
  const mask = `url("${url('-mask.png')}")`;
  return (
    <span className="lab-pen__art" aria-hidden="true">
      <img src={url('.webp')} alt="" draggable={false} />
      {id !== 'eraser' && (
        <>
          <span className="lab-pen__tint" style={{ background: color, maskImage: mask, WebkitMaskImage: mask }} />
              <img src={url('-shade.webp')} alt="" draggable={false} />
        </>
      )}
    </span>
  );
}

type Pop = null | 'tool' | 'palette' | 'more' | 'image';

export function Dock({ onBank }: { onBank?: () => void } = {}) {
  const store = useStore();
  const mode = useLab((s) => s.mode);
  const shapeKind = useLab((s) => s.shapeKind);
  const hasRuler = useLab((s) => s.board.items.some((i) => i.type === 'ruler'));
  const color = useLab((s) => s.color);
  const brush = useLab((s) => s.brush);
  const width = useLab((s) => s.width);
  const opacity = useLab((s) => s.opacity);
  const dash = useLab((s) => s.dash);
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
  const phone = usePhone();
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
    // Смахнули панель к её же краю — свернуть в кружок: вся доска свободна
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const out = side === 'bottom' ? dy : side === 'top' ? -dy : side === 'left' ? -dx : dx;
    if (!min && out > 28 && Math.abs(out) >= Math.max(Math.abs(dx), Math.abs(dy))) {
      store.setDockMin(true);
      return true;
    }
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
        accept="image/*,application/pdf,.pdf"
        multiple
        hidden
        onChange={(e) => {
          const list = [...(e.target.files ?? [])];
          const pdf = list.find(isPdf);
          // PDF — подложкой на страницы доски; картинки — как раньше
          if (pdf) void insertPdf(store, pdf);
          else void insertImages(store, list);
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
            <PenArt id={cur} color={color} />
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
        <div className="lab-penpop" role="dialog" aria-label={`${slot.title}: вид, толщина, линия и прозрачность`}>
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
                  <path d="M10 28c4-12 8-14 10-6s6 6 10-10" fill="none" stroke="currentColor" strokeWidth={Math.min(9, w * (slot.id === 'highlighter' ? 1.6 : 0.9))} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashArray(dash, Math.min(9, w * (slot.id === 'highlighter' ? 1.6 : 0.9)))} />
                </svg>
              </button>
            ))}
          </div>
          <div className="lab-penpop__widths" role="radiogroup" aria-label="Линия">
            {DASH_OPTIONS.map((d) => (
              <button key={d.value} type="button" role="radio" aria-checked={dash === d.value} aria-label={d.label} data-tip={d.label} className="lab-penpop__w" onClick={() => store.setDash(d.value as Dash)}>
                <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
                  <path d="M7 20h26" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeDasharray={dashArray(d.value as Dash, 3)} />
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
              <button key={c} type="button" className="lab-swatch lab-swatch--big" aria-label={`Цвет ${c}`} aria-checked={color === c} role="radio" style={{ ['--sw' as string]: c }} onClick={() => { pick(c); setPop(null); }} />
            ))}
          </div>
          <label className="lab-custom-color">
            <input type="color" value={color} onChange={(e) => pick(e.target.value)} onBlur={() => setPop(null)} />
            <span>Свой цвет</span>
          </label>
          {recent.length > 0 && (
            <div className="lab-palette-recent">
              <span>Недавние</span>
              {recent.map((c) => (
                <button key={c} type="button" className="lab-swatch" aria-label={`Цвет ${c}`} style={{ ['--sw' as string]: c }} onClick={() => { pick(c); setPop(null); }} />
              ))}
            </div>
          )}
        </div>
      )}
      {pop === 'image' && (
        <div className="lab-brushes lab-more" role="group" aria-label="Картинка на доску">
          <button type="button" className="lab-brush" onClick={() => { file.current?.click(); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="image" size={22} /></span>
            <span>Из файлов, PDF</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { camera.current?.click(); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="camera" size={22} /></span>
            <span>Снять камерой</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { void pasteFromClipboard(store); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="paste" size={22} /></span>
            <span>Из буфера</span>
          </button>
        </div>
      )}
      {pop === 'more' && (
        <div className="lab-brushes lab-more" role="group" aria-label="Ещё инструменты">
          {phone && (
            <>
              <button type="button" className="lab-brush" aria-pressed={mode === 'select'} onClick={() => setMode('select')}>
                <span className="lab-brush__ico"><Icon name="select" size={22} /></span>
                <span>Выделение</span>
              </button>
              <button type="button" className="lab-brush" aria-pressed={mode === 'pan'} onClick={() => setMode('pan')}>
                <span className="lab-brush__ico"><Icon name="hand" size={22} /></span>
                <span>Рука</span>
              </button>
              <button type="button" className="lab-brush" aria-pressed={mode === 'lasso'} onClick={() => setMode('lasso')}>
                <span className="lab-brush__ico"><Icon name="lasso" size={22} /></span>
                <span>Лассо</span>
              </button>
              <button type="button" className="lab-brush" onClick={() => setPop('image')}>
                <span className="lab-brush__ico"><Icon name="image" size={22} /></span>
                <span>Картинка</span>
              </button>
            </>
          )}
          {onBank && (
            <button type="button" className="lab-brush" onClick={() => { setPop(null); onBank(); }}>
              <span className="lab-brush__ico"><Icon name="tasks" size={22} /></span>
              <span>Задача из банка</span>
            </button>
          )}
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
          <div className="lab-more__group" role="group" aria-label="Фигура протяжкой">
            <span className="lab-more__title">Фигура протяжкой (Shift — ровная)</span>
            <div className="lab-more__shapes">
              {DRAG_SHAPES.map((sh) => (
                <button key={sh.kind} type="button" className="lab-shape-btn" aria-label={sh.label} title={sh.label} aria-pressed={mode === 'shape' && shapeKind === sh.kind} onClick={() => { store.setShapeKind(sh.kind); setPop(null); }}>
                  <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round" aria-hidden="true">
                    {getTool(`shape:${sh.kind}`)?.icon}
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="lab-brush" aria-pressed={hasRuler} data-tip="Нажали — появилась, ещё раз — убрали. Провели линию вдоль неё — убирается сама" onClick={() => { store.toggleTool('ruler'); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="ruler" size={22} /></span>
            <span>Линейка</span>
          </button>
          <button type="button" className="lab-brush" aria-pressed={mode === 'compass'} data-tip="Коснитесь — игла, тяните — раствор; ведите у окружности — дуга. Ещё раз — убрать циркуль" onClick={() => { store.toggleCompass(); setPop(null); }}>
            <span className="lab-brush__ico"><Icon name="compass" size={22} /></span>
            <span>Циркуль</span>
          </button>
          <button type="button" className="lab-brush" aria-pressed={fingerDraw} data-tip="Выключено — палец только двигает доску, рисует стилус" onClick={() => store.setFingerDraw(!fingerDraw)}>
            <span className="lab-brush__ico"><Icon name="finger" size={22} /></span>
            <span>Рисовать пальцем</span>
          </button>
          <button type="button" className="lab-brush" onClick={() => { setPop(null); store.setDockMin(true); }}>
            <span className="lab-brush__ico"><Icon name="minimize" size={22} /></span>
            <span>Свернуть в кружок</span>
          </button>
        </div>
      )}
      <div className={phone ? 'lab-tray lab-tray--phone' : 'lab-tray'} role="toolbar" aria-label="Рисование" aria-orientation={side === 'left' || side === 'right' ? 'vertical' : 'horizontal'}>
        <div className="lab-tray__grip" role="separator" aria-label="Перетащите панель к другому краю" title="Перетащите панель к другому краю" {...grip}>
          <span />
        </div>
        {!phone && (
          <div className="lab-tray__nav">
            <button type="button" className="lab-round" aria-label="Отменить" data-tip="Отменить (или тап двумя пальцами)" disabled={!canUndo} onClick={store.undo}>
              <Icon name="undo" size={18} />
            </button>
            <button type="button" className="lab-round" aria-label="Повторить" data-tip="Повторить (или тап тремя пальцами)" disabled={!canRedo} onClick={store.redo}>
              <Icon name="redo" size={18} />
            </button>
            <button type="button" className="lab-round" aria-pressed={mode === 'select'} aria-label="Выделение (V)" data-tip="Выделение (V)" onClick={() => setMode('select')}>
              <Icon name="select" size={18} />
            </button>
            <button type="button" className="lab-round" aria-pressed={mode === 'pan'} aria-label="Рука (пробел)" data-tip="Рука (пробел)" onClick={() => setMode('pan')}>
              <Icon name="hand" size={18} />
            </button>
            <button type="button" className="lab-round" aria-pressed={mode === 'lasso'} aria-label="Лассо: обвести и выделить написанное" data-tip="Лассо: обвести и выделить написанное" onClick={() => setMode('lasso')}>
              <Icon name="lasso" size={18} />
            </button>
            <button type="button" className="lab-round" aria-expanded={pop === 'image'} aria-label="Картинка" data-tip="Картинка: из файлов, с камеры, из буфера" onClick={() => toggle('image')}>
              <Icon name="image" size={18} />
            </button>
          </div>
        )}
        <div className="lab-pens" role="radiogroup" aria-label="Инструменты">
          {SLOTS.map((p) => {
            const b = brushOf(p.id);
            const name = b === 'eraser' ? 'Ластик' : p.brushes.length > 1 ? `${p.title}: ${BRUSH_TITLE[b].toLowerCase()}` : p.title;
            return (
              <button key={p.id} type="button" role="radio" aria-checked={active === p.id} aria-label={name} aria-expanded={active === p.id ? pop === 'tool' : undefined} data-tip={active === p.id ? `${name} — настройки: ещё раз` : name} className="lab-pen" onClick={() => choose(p.id)}>
                <span className="lab-pen__clip">
                  <PenArt id={b} color={color} />
                </span>
              </button>
            );
          })}
        </div>
        {!phone && (
          <div className="lab-tray__colors" role="radiogroup" aria-label="Цвет">
            {SWATCHES.slice(0, 6).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`Цвет ${c}`} className="lab-swatch" style={{ ['--sw' as string]: c }} onClick={() => pick(c)} />
            ))}
          </div>
        )}
        <div className="lab-tray__tail">
          <button type="button" className="lab-round lab-round--wheel" aria-expanded={pop === 'palette'} aria-label="Палитра" data-tip="Палитра" style={{ ['--sw' as string]: color }} onClick={() => toggle('palette')} />
          {phone && (
            <button
              type="button"
              className="lab-round"
              aria-expanded={pop === 'tool'}
              aria-label="Толщина"
              onClick={() => {
                // Толщина — у пишущего инструмента: если выбран не он, берём ручку
                if (!active) store.setBrush(held.pen);
                toggle('tool');
              }}
            >
              <Icon name="width" size={20} />
            </button>
          )}
          <button type="button" className="lab-round" aria-expanded={pop === 'more'} aria-label="Ещё инструменты" data-tip="Ещё: построения, текст, формула, заливка, линейка" onClick={() => toggle('more')}>
            <Icon name="more" size={18} />
          </button>
        </div>
        {files}
      </div>
    </div>
  );
}
