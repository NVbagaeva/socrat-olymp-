/**
 * Подпись номера у элемента ДЗ: профиль — «№7» (номер ЕГЭ по номеру
 * хранения), база — «база №7», вариант базы — «база». null — номера
 * нет (устный счёт).
 */

import { DZ2 } from '@/content/dz2';
import { nomerEgeRazdela } from '@/lib/zhurnal/vid';

export function nomerElementa(e: {
  task_no: number | null;
  uroven?: 'profile' | 'base';
  baza_no?: number | null;
}): string | null {
  if (e.uroven === 'base') return DZ2.nomerElementa(e.baza_no ?? null, true);
  return e.task_no === null ? null : DZ2.nomerElementa(nomerEgeRazdela(e.task_no), false);
}
