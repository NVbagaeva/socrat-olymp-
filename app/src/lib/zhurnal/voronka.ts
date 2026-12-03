/**
 * Событие воронки task_solved (docs/voronka-analitika.md) из записи
 * задачи: верная попытка любого посетителя — гостя тоже, — один раз на
 * задачу за загрузку страницы. Остальное уходит в журнал, если он
 * пишется (zapis не null). Карточки — самооценка «знаю», а не решённая
 * задача: не считаются.
 *
 * Отдельный модуль без React — проверка: scripts/check-voronka-zadachi.mjs.
 */

import { nomerDlyaPodpisi } from '@/lib/tarify/config';
import { trackOdinRaz } from '@/lib/voronka/track';
import type { NovayaZadacha } from './model';
import type { ZapisZadachiApi } from './zapis';

type Otmetit = typeof trackOdinRaz;

export function sVoronkoy(
  zapis: ZapisZadachiApi | null,
  meta: NovayaZadacha,
  otmetit: Otmetit = trackOdinRaz,
): ZapisZadachiApi {
  const reshena = () => {
    if (meta.place === 'kartochki') return;
    otmetit(`task_solved:${meta.id}`, 'task_solved', {
      nomer: nomerDlyaPodpisi(String(meta.task_no)),
      mesto: meta.place,
    });
  };
  return {
    popytka(answer, ok, vid) {
      if (ok) reshena();
      zapis?.popytka(answer, ok, vid);
    },
    shagPodskazki: (shag) => zapis?.shagPodskazki(shag),
    oshibkaPodskazki: (shag) => zapis?.oshibkaPodskazki(shag),
    fakt: () => zapis?.fakt(),
    reshenie: () => zapis?.reshenie(),
    zakryt(verno, answerKey) {
      if (verno) reshena();
      zapis?.zakryt(verno, answerKey);
    },
    zakrytKak: (iskhod, answerKey) => zapis?.zakrytKak(iskhod, answerKey),
    propustit: (answerKey) => zapis?.propustit(answerKey),
  };
}
