'use client';

/** Своя ссылка и итоги приглашений (функция базы moya_ssylka). */

export interface MoyaSsylka {
  kod: string;
  dney: number;
  limit: number;
  priglasheno: number;
  oplatili: number;
  bonusov: number;
  dney_polucheno: number;
  menya_priglasili: boolean;
  moy_bonus: boolean;
}

export async function moyaSsylka(): Promise<MoyaSsylka | null> {
  const { getClient } = await import('@/lib/auth/client');
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('moya_ssylka');
  if (error !== null) throw new Error(error.message);
  return (data as MoyaSsylka | null) ?? null;
}
