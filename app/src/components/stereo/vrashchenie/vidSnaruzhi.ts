'use client';

import { createContext } from 'react';

/**
 * Вид чертежа, которым управляют снаружи (онлайн-доска: учитель крутит
 * фигуру — у учеников она поворачивается так же). Нет провайдера —
 * чертёж вращается сам по себе, как везде на сайте.
 */
export interface VidSnaruzhi {
  /** Ракурс, к которому повернуть чертёж; null — свой. */
  vid: { az: number; el: number } | null;
  /** Чертёж повернули руками или кнопками — новый ракурс. */
  onPovorot: (az: number, el: number) => void;
}

export const VidSnaruzhiContext = createContext<VidSnaruzhi | null>(null);
