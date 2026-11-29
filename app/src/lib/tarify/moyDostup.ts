'use client';

/**
 * Доступ по тарифу из базы (moy_dostup, docs/tarify-oplata.md): свой
 * тариф, пробный или от учителя с тарифом «Учитель». Конец срока
 * закрывает доступ сразу: время конца хранится и сверяется здесь же,
 * без перезагрузки страницы.
 *
 * Пока флаг оплаты выключен (PAYMENTS_ENABLED), запросов нет и доступа
 * по тарифу нет — сайт работает как раньше.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { getClient } from '@/lib/auth/client';
import { useSessionUser } from '@/lib/auth/session';
import { PAYMENTS_ENABLED, type Srok } from './config';

export type TarifDostupa = 'probnyy' | 'uchenik' | 'repetitor';

export interface MoyDostup {
  est: boolean;
  tarif?: TarifDostupa;
  /** Конец доступа, ISO. */
  do?: string;
  cherez?: 'sam' | 'uchitel';
  /** Имя учителя, если доступ за его счёт. */
  uchitel?: string;
  probnyy_mozhno: boolean;
  admin?: boolean;
}

export class TarifError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error !== null) {
    const message = error.message ?? 'unknown';
    throw new TarifError(/^([a-z_]+)/.exec(message)?.[1] ?? 'unknown', message);
  }
  return data as T;
}

export const zagruzitDostup = () => rpc<MoyDostup>('moy_dostup');
export const nachatProbnyy = () => rpc<MoyDostup>('probnyy_nachat');
export const vydatDostup = (email: string, srok: Srok) =>
  rpc<MoyDostup>('admin_vydat_dostup', { p_email: email, p_srok: srok });

/* ── Общее состояние на странице ──────────────────────────────── */

const EVENT = 'budetege:dostup';
let sostoyanie: { userId: string; dostup: MoyDostup } | null = null;
let zapros: { userId: string; promise: Promise<void> } | null = null;

function soobshchit(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

/** Перечитать доступ (после оплаты, пробного или выдачи). */
export function obnovitDostup(userId: string): Promise<void> {
  const promise = zagruzitDostup()
    .then((dostup) => {
      sostoyanie = { userId, dostup };
    })
    .catch(() => {
      /* Нет сети или сервера — доступа по тарифу нет, сайт работает как без входа. */
      sostoyanie = { userId, dostup: { est: false, probnyy_mozhno: false } };
    })
    .finally(() => {
      if (zapros?.promise === promise) zapros = null;
      soobshchit();
    });
  zapros = { userId, promise };
  return promise;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

const snapshot = () => sostoyanie;

/** Действует ли доступ сейчас: есть и срок не кончился. */
export function dostupDeystvuet(d: MoyDostup | null | undefined, now = Date.now()): boolean {
  return d?.est === true && typeof d.do === 'string' && new Date(d.do).getTime() > now;
}

/**
 * Доступ вошедшего человека. null — ещё не знаем (нет входа, флаг
 * выключен, идёт запрос, сервер и гидратация).
 */
export function useMoyDostup(): MoyDostup | null {
  const user = useSessionUser();
  const s = useSyncExternalStore(subscribe, snapshot, () => null);
  const userId = PAYMENTS_ENABLED ? (user?.id ?? null) : null;
  const [, tik] = useState(0);

  useEffect(() => {
    if (userId === null) return;
    if (sostoyanie?.userId === userId || zapros?.userId === userId) return;
    void obnovitDostup(userId);
  }, [userId]);

  const dostup = userId !== null && s?.userId === userId ? s.dostup : null;

  /* Срок кончился, пока страница открыта, — перерисовать сразу. */
  const konets = dostup?.do ? new Date(dostup.do).getTime() : null;
  useEffect(() => {
    if (konets === null) return undefined;
    const ostalos = konets - Date.now();
    if (ostalos <= 0 || ostalos > 2 ** 31 - 1) return undefined;
    const t = window.setTimeout(() => tik((n) => n + 1), ostalos + 500);
    return () => window.clearTimeout(t);
  }, [konets]);

  return dostup;
}

/** Открыт ли платный доступ сейчас (тариф, пробный или от учителя). */
export function useTarifOtkryt(): boolean {
  return dostupDeystvuet(useMoyDostup());
}
