'use client';

import { useEffect } from 'react';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { otmetitZahod } from '@/lib/polzovateli/api';

/**
 * Отметка «последний заход» для раздела «Пользователи» администратора:
 * вошедший человек открыл сайт — база запоминает время (не чаще раза в
 * 10 минут).
 */
export function PosledniyZahod() {
  const user = useSessionUser();
  const id = user?.id ?? null;
  useEffect(() => {
    if (AUTH_ENABLED && id !== null) void otmetitZahod(id);
  }, [id]);
  return null;
}
