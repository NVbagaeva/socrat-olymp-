'use client';

/**
 * Блок опорных, открытый сейчас на экране, — для кнопки «В домашку» на
 * отдельной задаче (components/dz2/VDomashkuZadacha.tsx). Блочная кнопка
 * VDomashku регистрирует здесь, как собрать элемент блока; кнопка задачи
 * кладёт в корзину тот же элемент, но с отмеченной одной задачей
 * (ElementKorziny.vybrany), а повторное нажатие задачу снимает. Так
 * отдельные задачи выдаются тем же путём, что и блок, — без нового вида
 * элемента в базе.
 */

import { useSyncExternalStore } from 'react';
import type { ElementKorziny } from './model';

export interface AktivnyyBlok {
  taskNo: number;
  klyuch: string;
  element: () => ElementKorziny | Promise<ElementKorziny>;
}

let tekushchiy: AktivnyyBlok | null = null;
const slushateli = new Set<() => void>();

export function zaregistrirovat(b: AktivnyyBlok): () => void {
  tekushchiy = b;
  slushateli.forEach((f) => f());
  return () => {
    if (tekushchiy === b) {
      tekushchiy = null;
      slushateli.forEach((f) => f());
    }
  };
}

function podpiska(cb: () => void): () => void {
  slushateli.add(cb);
  return () => slushateli.delete(cb);
}

export function useAktivnyyBlok(): AktivnyyBlok | null {
  return useSyncExternalStore(
    podpiska,
    () => tekushchiy,
    () => null,
  );
}

/** task_ref задачи блока: id задачи или «id@seed» у задач генератора. */
export function svoyaZadacha(taskRef: string, zadachaId: string): boolean {
  return taskRef === zadachaId || taskRef.startsWith(`${zadachaId}@`);
}
