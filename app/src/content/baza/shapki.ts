/**
 * Шапки заданий базы — та же вёрстка, что у разделов профиля
 * (components/baza/ShapkaBazy.tsx): стеклянная картинка в кольце
 * прогресса, по первому касанию она оживает.
 *
 * Картинка — стеклянная плашка задания (tools/plashki_bazy.py) в
 * размерах шапки: images/shapki/baza-NN-560/280.webp
 * (`pnpm build:shapki-bazy`).
 *
 * Живой чертёж берётся у раздела профиля той же композиции (kod): весы
 * у уравнений, кость у вероятности, числовая прямая у неравенств. Где
 * такого нет, чертежа нет: по нажатию картинка поворачивается и
 * покачивается, как на странице «Как пользоваться сайтом».
 */

import type { VidZhivogo } from '@/content/shapki';
import { shapkaRazdela } from '@/content/shapki';
import type { RazdelKod } from '@/content/struktura';

export interface ShapkaBazy {
  src560: string;
  src280: string;
  /** Раздел профиля, чей живой чертёж встаёт на место картинки. */
  kod?: RazdelKod;
  podskazka: string;
  vid: VidZhivogo;
  obyomnaya: boolean;
  /** Описание картинки или живого чертежа для скринридера. */
  opisanie: string;
}

/** Живые чертежи профиля, которые подходят к плашке задания базы. */
const ZHIVYE: Readonly<Record<string, RazdelKod>> = {
  '05': 'veroyatnost',
  '07': 'grafiki-funkciy',
  '11': 'chisla',
  '12': 'planimetriya',
  '13': 'stereometriya',
  '15': 'ekonomika',
  '16': 'vychisleniya',
  '17': 'uravneniya',
  '18': 'neravenstvo',
  '20': 'tekstovye-zadachi',
  '21': 'chisla',
};

export const SHAPKA_BAZY_TEKSTY = {
  uroven: 'База',
  ball: '1 балл',
  podskazka: 'Нажми на картинку',
  opisanie: (nazvanie: string) => `Стеклянная иллюстрация к заданию «${nazvanie}».`,
} as const;

export function shapkaBazy(nomer: string, nazvanie: string): ShapkaBazy {
  const nn = nomer.padStart(2, '0');
  const kartinka = `/images/shapki/baza-${nn}`;
  const src = { src560: `${kartinka}-560.webp`, src280: `${kartinka}-280.webp` };
  const kod = ZHIVYE[nn];
  if (kod === undefined) {
    return {
      ...src,
      podskazka: SHAPKA_BAZY_TEKSTY.podskazka,
      vid: 'nazhat',
      obyomnaya: false,
      opisanie: SHAPKA_BAZY_TEKSTY.opisanie(nazvanie),
    };
  }
  const p = shapkaRazdela(kod);
  return {
    ...src,
    kod,
    podskazka: p.podskazka,
    vid: p.vid,
    obyomnaya: p.obyomnaya,
    opisanie: p.opisanie,
  };
}
