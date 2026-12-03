/**
 * Лид-магнит включён в сборке (docs/lid-magnit.md): нужен адрес сервера
 * и флаг NEXT_PUBLIC_LID_MAGNIT=1 — его ставят после миграции
 * …_lidy.sql и выкладки рассыльщика, иначе форме некуда отправлять.
 */

import { SUPABASE_URL } from '@/lib/auth/config';

export const LID_VKL = process.env.NEXT_PUBLIC_LID_MAGNIT === '1' && SUPABASE_URL !== '';

/** Где стоит форма — пишется к лиду и в событие lead_submit. */
export type LidMesto = 'dlya-uchitelya' | 'paywall' | 'razdel' | 'tarify' | 'stranica';
export type LidRol = 'uchitel' | 'uchenik';
