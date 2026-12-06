'use client';

import type { ReactNode } from 'react';
import { VIDY, ZUM_MAX, ZUM_MIN, zum, type Rakurs } from '../../math/kamera';

/**
 * Кнопки вида выделенной 3D-фигуры: крупнее, мельче, сбросить вид и
 * стандартные виды. Нажатие не уходит ни в доску, ни во вращение.
 */
function Knopka({ title, onClick, disabled, children }: { title: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      className="lab-chip"
      title={title}
      aria-label={title}
      disabled={disabled}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {children}
    </button>
  );
}

const Ik = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function VidTela({ zoom, onVid }: { zoom: number; onVid: (v: Partial<Rakurs>) => void }) {
  return (
    <div className="lab-solid3d__vid" role="group" aria-label="Вид фигуры">
      <Knopka title="Крупнее" disabled={zoom >= ZUM_MAX} onClick={() => onVid({ zoom: zum(zoom * 1.25) })}>
        <Ik d="M12 5v14M5 12h14" />
      </Knopka>
      <Knopka title="Мельче" disabled={zoom <= ZUM_MIN} onClick={() => onVid({ zoom: zum(zoom / 1.25) })}>
        <Ik d="M5 12h14" />
      </Knopka>
      <Knopka title="Сбросить вид" onClick={() => onVid({ ...VIDY.sbros })}>
        <Ik d="M4 12a8 8 0 1 0 2.3-5.6M4 4v5h5" />
      </Knopka>
      <Knopka title="Вид спереди" onClick={() => onVid({ ...VIDY.speredi })}>
        Спереди
      </Knopka>
      <Knopka title="Вид сверху" onClick={() => onVid({ ...VIDY.sverhu })}>
        Сверху
      </Knopka>
      <Knopka title="Вид сбоку" onClick={() => onVid({ ...VIDY.sboku })}>
        Сбоку
      </Knopka>
    </div>
  );
}
