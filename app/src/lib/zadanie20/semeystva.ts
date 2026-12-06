/** Семейства задач генератора задания 19 — заглушка: семейства пишутся. */
import type { Zadacha20 } from '@/content/teoriya20/tipy';

export interface Semeystvo20<P = Record<string, number>> {
  id: string;
  /** Главный метод (1–12): по нему генератор группирует типы. */
  metod: number;
  nazvanie: string;
  /** Проверенные наборы параметров. */
  params: readonly P[];
  sobrat: (p: P) => Zadacha20;
}

export const SEMEYSTVA_20: Semeystvo20[] = [];
