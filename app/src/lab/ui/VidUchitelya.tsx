'use client';

import type { ReactNode } from 'react';

/**
 * Кнопка поверх 3D-фигуры. Нажатие не должно уходить в доску (перо,
 * выделение) и во вращение — останавливаем его здесь.
 */
function KnopkaFigury({ onClick, title, children }: { onClick: () => void; title: string; children: ReactNode }) {
  return (
    <button
      type="button"
      className="lab-chip lab-vid-uchitelya"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={title}
    >
      {children}
    </button>
  );
}

/** Ученик повернул фигуру у себя: вернуть ракурс, общий для всех (его задаёт учитель). */
export function VidUchitelya({ onClick }: { onClick: () => void }) {
  return (
    <KnopkaFigury onClick={onClick} title="Фигура повёрнута только у вас. Вернуть ракурс, как у учителя">
      Вид учителя
    </KnopkaFigury>
  );
}

/** Картинка 3D-чертежа задачи: оживить её, чтобы крутить. Живой бывает одна. */
export function Vrashchat({ onClick }: { onClick: () => void }) {
  return (
    <KnopkaFigury
      onClick={onClick}
      title="Оживить чертёж: выделите задачу и крутите фигуру. Живой бывает одна фигура — остальные станут картинками"
    >
      Вращать
    </KnopkaFigury>
  );
}
