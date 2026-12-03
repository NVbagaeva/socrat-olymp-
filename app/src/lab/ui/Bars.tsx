'use client';

import { LC } from '../core/colors';

import { useState } from 'react';
import { fitViewport, unionRect, itemBounds, zoomAt } from '../core/transform';
import type { Background } from '../core/types';
import { pageId } from '../core/pages';
import { useLab, useStore } from '../core/useLab';
import { Icon } from './icons';
import { usePhone } from './usePhone';

export const SWATCHES = [LC.ink, LC.navy, LC.blue, LC.teal, LC.green, LC.lime, LC.yellow, LC.amber, LC.red, LC.pink, LC.violet, LC.brown, LC.silver, LC.white];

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
  const zoomLock = useLab((s) => s.zoomLock);
  const lockHost = useLab((s) => s.zoomLockHost);
  const canBack = useLab((s) => s.canViewBack);
  const [ask, setAsk] = useState(false);
  const phone = usePhone();
  const [menu, setMenu] = useState(false);
  const zoomBy = (k: number) => {
    const { screen, board } = store.getState();
    store.setViewport(zoomAt(board.viewport, { x: screen.w / 2, y: screen.h / 2 }, k));
  };
  const fit = () => {
    const { screen, board } = store.getState();
    const r = unionRect(board.items.map(itemBounds));
    store.flyTo(r ? fitViewport(r, screen.w, screen.h) : { x: screen.w / 2, y: screen.h / 2, zoom: 1 });
  };
  /** 100 % — вокруг центра экрана. */
  const actual = () => {
    const { screen, board } = store.getState();
    store.flyTo(zoomAt(board.viewport, { x: screen.w / 2, y: screen.h / 2 }, 1 / board.viewport.zoom));
  };
  const lockLabel = lockHost ? 'Масштаб закрепил учитель' : zoomLock ? 'Масштаб закреплён. Нажмите — открепить' : 'Закрепить масштаб: щипок только двигает доску';
  const lockBtn = (
    <button
      type="button"
      className="lab-ibtn"
      aria-label={lockLabel}
      data-tip={lockLabel}
      aria-pressed={zoomLock || lockHost}
      disabled={lockHost}
      onClick={() => {
        store.setZoomLock(!zoomLock);
        store.toast(zoomLock ? 'Масштаб открепён' : 'Масштаб закреплён: двумя пальцами доска только двигается. + и − работают');
      }}
    >
      <Icon name={zoomLock || lockHost ? 'lock' : 'unlock'} />
    </button>
  );
  const backBtn = (
    <button type="button" className="lab-ibtn" aria-label="Назад: прежний вид доски" data-tip="Назад: прежний вид доски" disabled={!canBack} onClick={store.viewBack}>
      <Icon name="viewBack" />
    </button>
  );
  const pct = (
    <button type="button" className="lab-zoom" aria-label={`Масштаб ${Math.round(zoom * 100)} %. Нажмите — 100 %`} data-tip="Нажмите — 100 %" onClick={actual}>
      {Math.round(zoom * 100)}%
    </button>
  );
  const nextBg = BGS[(BGS.findIndex((b) => b.id === bg) + 1) % BGS.length]!;
  /* Телефон: в углу только отмена, повтор и меню вида — вертикальная панель съедала бы полосу письма. */
  if (phone)
    return (
      <div className="lab-side lab-side--phone" role="toolbar" aria-label="Отмена и вид">
        {!readOnly && (
          <>
            <button type="button" className="lab-ibtn" aria-label="Отменить" disabled={!canUndo} onClick={store.undo}>
              <Icon name="undo" />
            </button>
            <button type="button" className="lab-ibtn" aria-label="Повторить" disabled={!canRedo} onClick={store.redo}>
              <Icon name="redo" />
            </button>
          </>
        )}
        <button type="button" className="lab-ibtn" aria-label="Вид доски" aria-expanded={menu} onClick={() => setMenu(!menu)}>
          <Icon name="view" />
        </button>
        {menu && (
          <div className="lab-side__menu" role="menu" aria-label="Вид доски">
            <button type="button" className="lab-ibtn" aria-label="Приблизить" onClick={() => zoomBy(1.25)}>
              <Icon name="zoomIn" />
            </button>
            <button type="button" className="lab-ibtn" aria-label="Отдалить" onClick={() => zoomBy(0.8)}>
              <Icon name="zoomOut" />
            </button>
            <button type="button" className="lab-ibtn" aria-label="Показать всё" onClick={() => { fit(); setMenu(false); }}>
              <Icon name="fit" />
            </button>
            {pct}
            {lockBtn}
            {backBtn}
            <button type="button" className="lab-ibtn" aria-label="Во весь экран" onClick={() => { onFullscreen(); setMenu(false); }}>
              <Icon name="fullscreen" />
            </button>
            {!readOnly && (
              <>
                <button type="button" className="lab-ibtn" aria-label={`Фон: ${BGS.find((b) => b.id === bg)!.label}. Сменить на «${nextBg.label}»`} onClick={() => store.setSettings({ background: nextBg.id })}>
                  <Icon name="grid" />
                </button>
                <button type="button" className="lab-ibtn" aria-label="Привязка к сетке" aria-pressed={snap} onClick={() => store.setSettings({ snap: !snap })}>
                  <Icon name="magnet" />
                </button>
                <button
                  type="button"
                  className="lab-ibtn lab-clear__btn"
                  aria-label="Очистить доску"
                  disabled={!count}
                  onClick={() => {
                    store.clearBoard();
                    setMenu(false);
                    store.toast('Доска чистая. Вернуть — «Отменить»');
                  }}
                >
                  <Icon name="broom" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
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
      {pct}
      <button type="button" className="lab-ibtn" aria-label="Отдалить" data-tip="Отдалить" onClick={() => zoomBy(0.8)}>
        <Icon name="zoomOut" />
      </button>
      <button type="button" className="lab-ibtn" aria-label="Показать всё" data-tip="Показать всё" onClick={fit}>
        <Icon name="fit" />
      </button>
      {lockBtn}
      {backBtn}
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

/**
 * «Вернуться к записи»: место, где закончилась последняя своя запись, ушло
 * с экрана или масштаб с тех пор изменился больше чем на четверть.
 */
export function InkBack() {
  const store = useStore();
  const lastInk = useLab((s) => s.lastInk);
  const vp = useLab((s) => s.board.viewport);
  const screen = useLab((s) => s.screen);
  const page = useLab((s) => pageId(s.board));
  const readOnly = useLab((s) => s.readOnly);
  if (!lastInk || readOnly || lastInk.page !== page) return null;
  const sx = lastInk.x * vp.zoom + vp.x;
  const sy = lastInk.y * vp.zoom + vp.y;
  const pad = 40;
  const off = sx < pad || sy < pad || sx > screen.w - pad || sy > screen.h - pad;
  const rescaled = Math.abs(Math.log(vp.zoom / lastInk.zoom)) > Math.log(1.25);
  if (!off && !rescaled) return null;
  return (
    <button type="button" className="lab-inkback" onClick={() => store.goToInk()}>
      <Icon name="toInk" size={18} />
      Вернуться к записи
    </button>
  );
}
