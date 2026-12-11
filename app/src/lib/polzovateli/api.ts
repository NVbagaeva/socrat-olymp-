'use client';

/**
 * Раздел «Пользователи» администратора
 * (миграция …_admin_polzovateli.sql). Права решает база.
 */

export type PolzovatelRol = 'student' | 'tutor' | 'admin';

export interface Polzovatel {
  id: string;
  imya: string;
  email: string;
  rol: PolzovatelRol;
  klass?: number;
  zaregistrirovan: string;
  pochta_podtverzhdena: boolean;
  posledniy_zahod?: string;
}

export class PolzovateliError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function adminPolzovateli(): Promise<Polzovatel[]> {
  const { getClient } = await import('@/lib/auth/client');
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('admin_polzovateli');
  if (error !== null) {
    throw new PolzovateliError(/^([a-z_]+)/.exec(error.message)?.[1] ?? 'oshibka');
  }
  return (data ?? []) as Polzovatel[];
}
