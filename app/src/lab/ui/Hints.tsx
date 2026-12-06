'use client';

import { Dialog } from './Dialogs';

const KEY = 'lab:hints:v1';

/** Показывать ли подсказки при открытии: только в первый раз. */
export function hintsFirstTime(): boolean {
  try {
    return !localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

const TOUCH: [string, string][] = [
  ['Два пальца', 'двигают и приближают доску; на объекте — двигают, крутят и масштабируют его'],
  ['Тап двумя пальцами', 'отменить; тремя — повторить'],
  ['Задержите перо в конце линии', 'она выпрямится, а круг, треугольник и квадрат станут ровными'],
  ['Долгий тап по пустому месту', 'рамка выделения'],
  ['Палец по 3D-фигуре', 'вращает её, даже когда выбрано перо; перо и мышь пишут поверх'],
  ['Удержание линейки', 'сдвинуть её, не рисуя; двумя пальцами — повернуть'],
  ['Панель внизу', 'тащите за полоску к любому краю; смахните — свернётся в кружок'],
];
const MOUSE: [string, string][] = [
  ['Пробел + мышь, колёсико', 'двигать и приближать доску'],
  ['Ctrl+Z / Ctrl+Shift+Z', 'отменить / повторить своё действие'],
  ['Shift при протяжке', 'ровная фигура, угол через 15°'],
  ['Ctrl+G', 'сгруппировать выделенное; Ctrl+D — дублировать'],
  ['PageUp / PageDown', 'соседняя страница доски'],
];

/** Жесты и сочетания клавиш: в первый раз сами, потом — «Ещё → Жесты и клавиши». */
export function HintsDialog({ onClose }: { onClose: () => void }) {
  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* покажем ещё раз — не беда */
    }
    onClose();
  };
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const groups: [string, [string, string][]][] = touch ? [['Пальцем и стилусом', TOUCH], ['С клавиатурой', MOUSE]] : [['Мышью и клавиатурой', MOUSE], ['Пальцем и стилусом', TOUCH]];
  return (
    <Dialog title="Жесты и клавиши" onClose={close}>
      {groups.map(([title, rows]) => (
        <section key={title} className="lab-hints">
          <h3>{title}</h3>
          <dl>
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      <button type="button" className="lab-btn" onClick={close}>
        Понятно
      </button>
    </Dialog>
  );
}
