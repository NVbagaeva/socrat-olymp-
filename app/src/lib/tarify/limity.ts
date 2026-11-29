'use client';

/**
 * Лимиты бесплатного доступа (docs/tarify-oplata.md): тренажёр —
 * BESPLATNO.trenazherVDen задач в день, варианты онлайн —
 * BESPLATNO.variantovOnlayn всего, опорные задачи — первый блок каждого
 * навыка. Действуют только с включённой оплатой
 * (PAYMENTS_ENABLED): без неё купить нечего.
 *
 * Счёт — в браузере (localStorage), как у пробных генераций: сайт
 * статический, это мягкая витрина, а не защита. Задача считается при
 * открытии; та же задача (тот же id) второй раз не считается. Сверх
 * лимита поверх экрана — карточка «На сегодня бесплатные задачи
 * закончились» (components/tarify/LimitStena.tsx). Карточка сама прячется,
 * если у человека тариф, пробный доступ или доступ от учителя.
 */

import besplatnye from '@/content/tarify/besplatnyeOpornye.json';
import { storage } from '@/lib/storage';
import { BESPLATNO, PAYMENTS_ENABLED, segodnya } from './config';

const KEY_TRENAZHER = 'tarif:trenazher';
const KEY_VARIANTY = 'tarif:varianty';

export type VidLimita = 'trenazher' | 'variant' | 'opornye';

interface DenTrenazhera {
  den: string;
  ids: string[];
}

/**
 * Открыта задача тренажёра. true — в пределах дневного лимита (или лимитов
 * нет), false — сверх лимита.
 */
export function zadachaTrenazhera(id: string, now: Date = new Date()): boolean {
  if (!PAYMENTS_ENABLED) return true;
  const den = segodnya(now);
  const raw = storage.get<DenTrenazhera | null>(KEY_TRENAZHER, null);
  const ids = raw !== null && raw.den === den && Array.isArray(raw.ids) ? raw.ids : [];
  if (ids.includes(id)) return ids.indexOf(id) < BESPLATNO.trenazherVDen;
  const next = [...ids, id].slice(0, BESPLATNO.trenazherVDen + 1);
  storage.set(KEY_TRENAZHER, { den, ids: next });
  return ids.length < BESPLATNO.trenazherVDen;
}

/** Открыт вариант онлайн (scope — вариант по коду). false — сверх лимита. */
export function variantOnlayn(scope: string): boolean {
  if (!PAYMENTS_ENABLED) return true;
  const raw = storage.get<unknown>(KEY_VARIANTY, []);
  const vse = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  if (vse.includes(scope)) return vse.indexOf(scope) < BESPLATNO.variantovOnlayn;
  storage.set(KEY_VARIANTY, [...vse, scope].slice(0, BESPLATNO.variantovOnlayn + 1));
  return vse.length < BESPLATNO.variantovOnlayn;
}

/**
 * Открыт ли блок опорных задач без тарифа: первый блок каждого навыка
 * (content/tarify/besplatnyeOpornye.json, pnpm build:besplatnye-opornye).
 * Разделы без навыков (№8, №14) открыты целиком.
 */
export function opornyyBlokOtkryt(taskNo: number, blok: string | undefined): boolean {
  if (!PAYMENTS_ENABLED || blok === undefined) return true;
  const spisok = (besplatnye as Record<string, readonly string[]>)[String(taskNo)];
  return spisok === undefined || spisok.includes(blok);
}

/* ── Карточка поверх экрана ────────────────────────────────────── */

let pokazano: { vid: VidLimita; ubrat: () => void } | null = null;

/** Показать карточку лимита (модуль карточки грузится только сейчас). */
export function pokazatLimit(vid: VidLimita): void {
  if (typeof window === 'undefined' || pokazano?.vid === vid) return;
  pokazano?.ubrat();
  const metka = { vid, ubrat: () => {} };
  pokazano = metka;
  void import('@/components/tarify/LimitStena').then(({ smontirovat }) => {
    if (pokazano !== metka) return;
    metka.ubrat = smontirovat(vid);
  });
}

/** Убрать карточку: экран ушёл с задачи сверх лимита. */
export function ubratLimit(): void {
  pokazano?.ubrat();
  pokazano = null;
}
