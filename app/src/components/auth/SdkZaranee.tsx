'use client';

import { AUTH_ENABLED } from '@/lib/auth/config';
import { currentUser } from '@/lib/auth/session';

/*
 * SDK входа — заранее, ещё до гидрации (perf/kabinet.md, № 6).
 *
 * Экраны кабинета просят SDK в эффектах, то есть после гидрации: на
 * слабом телефоне это 2,5–3 с, и ещё ~1,3 с SDK (44 КБ) качается вместе
 * с остальным, прежде чем уйдёт первый запрос в базу. Код ниже
 * выполняется, когда браузер исполняет модуль страницы, — раньше
 * гидрации, — и только у того, кто вошёл (сессия в хранилище): гостю SDK
 * не качается. Клиент один на страницу (getClient), повторной загрузки нет.
 */
if (typeof window !== 'undefined' && AUTH_ENABLED && currentUser() !== null) {
  void import('@/lib/auth/client')
    .then(({ getClient }) => getClient())
    .catch(() => {
      /* Не вышло заранее — экран попросит SDK сам, как раньше. */
    });
}

/** Ставится в оболочку экранов кабинета; ничего не рисует. */
export function SdkZaranee() {
  return null;
}
