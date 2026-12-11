'use client';

/**
 * Рейтинг класса (supabase/migrations/20261217120000_klass_reyting.sql):
 * места, аватарки и число верно решённых задач. Ученику база не отдаёт
 * ни имён, ни идентификаторов одноклассников.
 */

import { parseAvatarConfig, type AvatarConfig } from '@/lib/avatar';
import { getClient } from './client';

export type ReytingPeriod = 'nedelya' | 'vse';

export interface ReytingRow {
  mesto: number;
  avatar: AvatarConfig | null;
  verno: number;
  ya: boolean;
}

interface RawRow {
  mesto?: unknown;
  avatar?: unknown;
  verno?: unknown;
  ya?: unknown;
}

const num = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0;

/** Строки рейтинга; null — не загрузился (нет миграции, нет сети). */
export async function loadKlassReyting(
  classId: string,
  period: ReytingPeriod,
): Promise<ReytingRow[] | null> {
  try {
    const supabase = await getClient();
    const { data, error } = await supabase.rpc('klass_reyting', {
      p_class: classId,
      p_period: period,
    });
    if (error || data === null || typeof data !== 'object') return null;
    const rows = (data as { rows?: unknown }).rows;
    if (!Array.isArray(rows)) return null;
    return (rows as RawRow[]).map((row) => ({
      mesto: num(row.mesto),
      avatar: parseAvatarConfig(row.avatar),
      verno: num(row.verno),
      ya: row.ya === true,
    }));
  } catch {
    return null;
  }
}
