'use client';

import { useEffect } from 'react';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';

/**
 * Отметка «последний заход» для раздела «Пользователи» администратора:
 * вошедший человек открыл сайт — база запоминает время (не чаще раза в
 * 10 минут). Код отметки грузится отдельным куском и только у вошедших —
 * общий вес страниц не растёт (pnpm test:first-load).
 */
export function PosledniyZahod() {
  const user = useSessionUser();
  const id = user?.id ?? null;
  useEffect(() => {
    if (!AUTH_ENABLED || id === null) return;
    void import('@/lib/polzovateli/zahod').then((m) => m.otmetitZahod(id));
  }, [id]);
  return null;
}
