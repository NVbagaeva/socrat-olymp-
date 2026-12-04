/**
 * Школы включены в сборке (docs/shkoly.md): нужен адрес сервера и флаг
 * NEXT_PUBLIC_SHKOLY=1 — его ставят после миграции …_shkoly.sql и
 * выкладки рассыльщика. Без флага страница «Для школ» показывает почту
 * вместо формы, а ссылок на неё и на школьный кабинет нет.
 */

import { SUPABASE_URL } from '@/lib/auth/config';

export const SHKOLY_VKL = process.env.NEXT_PUBLIC_SHKOLY === '1' && SUPABASE_URL !== '';

export { SHKOLY_HREF } from './links';
