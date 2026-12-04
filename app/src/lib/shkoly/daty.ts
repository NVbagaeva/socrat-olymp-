/**
 * Даты пилота. Конец пилота в базе — полночь по Москве после последнего
 * дня (pilot_do), поэтому показываем день перед ней: «по 17 декабря».
 */

const MSK = 'Europe/Moscow';

export function posledniyDen(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 1000);
  return d.toLocaleDateString('ru-RU', { timeZone: MSK, day: 'numeric', month: 'long' });
}

/** «4 декабря» — для дат выдачи и сроков. */
export function den(iso: string | undefined | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ru-RU', { timeZone: MSK, day: 'numeric', month: 'long' });
}

export const pilotIdet = (iso: string) => new Date(iso).getTime() > Date.now();

/** «62 %»; null — прочерк. */
export const protsent = (x: number | null | undefined, net = '—') =>
  x === null || x === undefined ? net : `${x} %`;
