'use client';

import { useEffect, useState } from 'react';
import { pageCount, pageIndex, pageList } from '../core/pages';
import { useLab, useStore } from '../core/useLab';
import { Icon } from './icons';
import { isTyping } from './Canvas';

/**
 * Страницы доски: ‹ 2 / 5 › и «+». У каждой страницы свои объекты, вид и
 * история отмены. PageUp / PageDown — соседняя страница.
 */
export function PageBar() {
  const store = useStore();
  const n = useLab((s) => pageCount(s.board));
  const k = useLab((s) => pageIndex(s.board));
  const readOnly = useLab((s) => s.readOnly);
  const [menu, setMenu] = useState(false);
  const go = (d: number) => {
    const list = pageList(store.getState().board);
    const to = list[pageIndex(store.getState().board) + d];
    if (to) store.goPage(to.id);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'PageDown' && e.key !== 'PageUp') return;
      e.preventDefault();
      const list = pageList(store.getState().board);
      const to = list[pageIndex(store.getState().board) + (e.key === 'PageDown' ? 1 : -1)];
      if (to) store.goPage(to.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);
  const remove = () => {
    setMenu(false);
    const b = store.getState().board;
    if (b.items.length && !window.confirm(`Удалить страницу ${pageIndex(b) + 1} вместе со всем, что на ней?`)) return;
    store.dropPage(pageList(b)[pageIndex(b)]!.id);
  };
  // В режиме просмотра одностраничной доске листать нечего
  if (readOnly && n < 2) return null;
  return (
    <nav className="lab-pages" aria-label="Страницы доски">
      {n > 1 && (
        <button type="button" className="lab-ibtn" aria-label="Предыдущая страница" disabled={k === 0} onClick={() => go(-1)}>
          <span className="lab-flip" aria-hidden="true">
            <Icon name="chevron" size={18} />
          </span>
        </button>
      )}
      <button type="button" className="lab-pages__num" aria-label={`Страница ${k + 1} из ${n}`} aria-expanded={menu} disabled={readOnly} onClick={() => setMenu(!menu)}>
        {k + 1} / {n}
      </button>
      {n > 1 && (
        <button type="button" className="lab-ibtn" aria-label="Следующая страница" disabled={k === n - 1} onClick={() => go(1)}>
          <Icon name="chevron" size={18} />
        </button>
      )}
      {!readOnly && (
        <button type="button" className="lab-ibtn" aria-label="Новая страница" onClick={() => { setMenu(false); store.newPage(); }}>
          <Icon name="plus" size={18} />
        </button>
      )}
      {menu && !readOnly && (
        <div className="lab-pages__menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { setMenu(false); store.newPage(); }}>
            Новая страница после этой
          </button>
          {n > 1 && (
            <button type="button" role="menuitem" onClick={remove}>
              Удалить эту страницу
            </button>
          )}
        </div>
      )}
    </nav>
  );
}
