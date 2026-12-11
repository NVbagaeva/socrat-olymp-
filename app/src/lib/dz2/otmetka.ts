'use client';

/**
 * Карточки в ДЗ (PR 2в): ученик нажимает «Открыть карточки» на экране
 * ДЗ — браузер запоминает, к какому элементу ДЗ сейчас идут карточки
 * раздела. Вкладка «Карточки» отправляет каждый ответ (dz2_kartochka:
 * карточка, «знаю / не знаю», текст — для отчёта учителя), число
 * пройденных база считает сама; на сервере без этой функции — прежний
 * dz2_mark. Запись — в localStorage, на 14 дней; чужому ученику база
 * всё равно откажет.
 */

import { useSyncExternalStore } from 'react';
import { browserStorage } from '@/lib/storage';

export interface OtmetkaKartochek {
  item: string;
  homework: string;
  title: string;
  need: number;
  ids: string[];
  at: number;
}

const KEY = (taskNo: number) => `budetege:dz2:kartochki:v1:${taskNo}`;
const SROK = 14 * 24 * 3600 * 1000;
const slushateli = new Set<() => void>();
const kesh = new Map<number, { raw: string | null; v: OtmetkaKartochek | null }>();

function razobrat(raw: string | null): OtmetkaKartochek | null {
  if (raw === null) return null;
  try {
    const x = JSON.parse(raw) as Partial<OtmetkaKartochek>;
    if (
      typeof x.item !== 'string' ||
      typeof x.homework !== 'string' ||
      typeof x.title !== 'string' ||
      typeof x.need !== 'number' ||
      typeof x.at !== 'number' ||
      !Array.isArray(x.ids) ||
      Date.now() - x.at > SROK
    ) {
      return null;
    }
    return {
      ...(x as OtmetkaKartochek),
      ids: x.ids.filter((id): id is string => typeof id === 'string').slice(0, 500),
    };
  } catch {
    return null;
  }
}

export function prochestOtmetku(taskNo: number): OtmetkaKartochek | null {
  let raw: string | null = null;
  try {
    raw = browserStorage()?.getItem(KEY(taskNo)) ?? null;
  } catch {
    raw = null;
  }
  const k = kesh.get(taskNo);
  if (k !== undefined && k.raw === raw) return k.v;
  const v = razobrat(raw);
  kesh.set(taskNo, { raw, v });
  return v;
}

function zapisat(taskNo: number, v: OtmetkaKartochek | null): void {
  try {
    if (v === null) browserStorage()?.removeItem(KEY(taskNo));
    else browserStorage()?.setItem(KEY(taskNo), JSON.stringify(v));
  } catch {
    /* Хранилище недоступно — карточки просто не засчитаются автоматически. */
  }
  slushateli.forEach((f) => f());
}

/** Экран ДЗ: «Открыть карточки» — дальше карточки раздела идут в этот элемент. */
export function nachatOtmetku(taskNo: number, o: Omit<OtmetkaKartochek, 'ids' | 'at'>): void {
  const old = prochestOtmetku(taskNo);
  zapisat(taskNo, { ...o, ids: old?.item === o.item ? old.ids : [], at: Date.now() });
}

/**
 * Текст лицевой стороны для отчёта учителя: формулы KaTeX — их TeX в
 * $…$, остальное — простым текстом, не длиннее 300 знаков. В браузере.
 */
export function tekstKarty(html: string): string {
  if (typeof DOMParser === 'undefined') return '';
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    doc.querySelectorAll('.katex').forEach((k) => {
      const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? '';
      k.replaceWith(doc.createTextNode(tex === '' ? '' : `$${tex.trim()}$`));
    });
    doc.querySelectorAll('svg, script, style').forEach((x) => x.remove());
    doc.querySelectorAll('.kart-stroka').forEach((x) => x.append(doc.createTextNode(' ')));
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  } catch {
    return '';
  }
}

/** Сервер без миграции 20261218130000_dz2_kartochki.sql: функции ответа нет. */
const NET_FUNKCII = /PGRST202|Could not find the function/i;

/**
 * Вкладка «Карточки»: ответ на карточку, пока идёт карточками из ДЗ.
 * Каждый ответ уходит в базу (dz2_kartochka: карточка, «знаю / не
 * знаю», текст) — для отчёта учителя; число разных карточек база
 * считает сама. Без функции на сервере — как раньше: dz2_mark с числом
 * разных пройденных. Запрос фоновый, ошибка базы не мешает карточкам.
 */
export function otmetitKartochku(
  taskNo: number,
  id: string,
  znayu: boolean,
  tekst: () => string,
): void {
  const o = prochestOtmetku(taskNo);
  if (o === null) return;
  const t = tekst();
  const dalshe = o.ids.includes(id) ? o : { ...o, ids: [...o.ids, id], at: Date.now() };
  if (dalshe !== o) zapisat(taskNo, dalshe);
  void import('./api')
    .then(({ dz2Kartochka, dz2Mark }) =>
      dz2Kartochka(dalshe.item, id, znayu, t).catch((e: unknown) => {
        if (!NET_FUNKCII.test(e instanceof Error ? e.message : String(e))) throw e;
        return dalshe !== o ? dz2Mark(dalshe.item, dalshe.ids.length) : null;
      }),
    )
    .catch(() => undefined);
}

export function useOtmetka(taskNo: number): OtmetkaKartochek | null {
  return useSyncExternalStore(
    (f) => {
      slushateli.add(f);
      return () => slushateli.delete(f);
    },
    () => prochestOtmetku(taskNo),
    () => null,
  );
}
