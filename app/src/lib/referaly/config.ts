/**
 * Рекомендации включены в сборке (docs/referaly.md): нужна оплата
 * (бонус выдаётся после первой оплаты приглашённого), адрес сервера и
 * флаг NEXT_PUBLIC_REFERALY=1 — его ставят после миграции
 * …_referaly.sql и выкладки рассыльщика. Без флага нет карточки в
 * кабинете, а /druzyam/ просто рассказывает о сайте.
 */

import { SUPABASE_URL } from '@/lib/auth/config';
import { PAYMENTS_ENABLED } from '@/lib/tarify/config';

export const REFERALY_VKL =
  process.env.NEXT_PUBLIC_REFERALY === '1' && PAYMENTS_ENABLED && SUPABASE_URL !== '';

/** Сколько дней получают оба; повторяет referal_bonus_dney() в базе. */
export const BONUS_DNEY = 14;
/** Сколько бонусов может получить пригласивший; повторяет referal_limit(). */
export const BONUS_LIMIT = 10;

export { REFERALY_HREF, lichnayaSsylka } from './links';
