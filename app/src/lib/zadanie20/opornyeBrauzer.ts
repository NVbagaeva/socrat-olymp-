/**
 * Опорные задачи для браузера: ответ — отпечатком, разбор (в нём есть
 * ответ) — закрыт.
 */

import type { BlokOpornyh20 } from '@/content/teoriya20/tipy';
import { BLOKI_OPORNYH20 } from './opornye';
import { sealAnswer, sealText } from './secret';

export function blokPoSlugu20(slug: string): BlokOpornyh20 | undefined {
  return BLOKI_OPORNYH20.find((b) => b.slug === slug);
}

export function opornyeDlyaBrauzera20(b: BlokOpornyh20) {
  return b.zadachi.map(({ id, uslovie, podskazka, razbor, answer }) => ({
    id,
    uslovie,
    podskazka,
    razbor: sealText(JSON.stringify(razbor), id),
    seal: sealAnswer(answer),
  }));
}
