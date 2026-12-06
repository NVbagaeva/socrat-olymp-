import { useSyncExternalStore } from 'react';

/**
 * Какая 3D-фигура задачи из банка сейчас живая. По умолчанию фигура на
 * доске — готовая картинка чертежа: код живого чертежа не грузится, кадры
 * не пересчитываются. «Вращать» оживляет фигуру, и живой одновременно
 * бывает только одна: оживили другую — первая снова картинка. Колонка
 * задач со стереометрией иначе держит несколько живых чертежей сразу —
 * это то, что тормозит Safari на iPad. Состояние своё у каждого
 * участника, в данные доски не попадает.
 */
let zhivaya: string | null = null;
const slushateli = new Set<() => void>();

function zadat(id: string | null) {
  if (id === zhivaya) return;
  zhivaya = id;
  slushateli.forEach((f) => f());
}

/** Оживить фигуру объекта id; живая до неё снова становится картинкой. */
export function ozhivit(id: string): void {
  zadat(id);
}

/** Объект id больше не держит живую фигуру (убрали с доски, скрыли чертёж). */
export function otpustit(id: string): void {
  if (zhivaya === id) zadat(null);
}

export function zhivayaFigura(): string | null {
  return zhivaya;
}

function podpisatsya(f: () => void) {
  slushateli.add(f);
  return () => {
    slushateli.delete(f);
  };
}

/** Фигура объекта id живая? (Для React.) */
export function useZhivaya(id: string): boolean {
  return useSyncExternalStore(
    podpisatsya,
    () => zhivaya === id,
    () => false,
  );
}
