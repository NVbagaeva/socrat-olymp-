'use client';

import type { GenConfig, GenEngine } from '@/lib/generator/obshchiy/types';
import { href, LAB, LAB_BANK } from '@/lib/paths';
import type { NomerBanka } from './types';

/**
 * Источник задач доски — генератор листов. Для каждого номера здесь
 * собираются те же конфиг и движок, что у вкладки «Генератор»
 * (components/tasks/…/Generator*.tsx), из тех же данных сборки
 * (/lab/bank/<id>.json ← lib/dannyeGeneratorov.ts). Код
 * номера грузится отдельным куском, только когда номер открыли.
 */

export interface Istochnik {
  nomer: NomerBanka;
  config: GenConfig;
  engine: GenEngine;
}

const fayl = (id: string) => `${href(LAB, LAB_BANK)}${id}.json`;

async function json<T>(id: string): Promise<T> {
  const r = await fetch(fayl(id));
  if (!r.ok) throw new Error(`банк доски: ${id} — ${r.status}`);
  return (await r.json()) as T;
}

/* Данные сборки — как у страницы генератора (dannyeGeneratorov.ts). */
/* eslint-disable @typescript-eslint/no-explicit-any -- форма у каждого номера своя, проверяет страница генератора */
type D = any;

const SBORKA: Record<string, (d: D) => Promise<{ config: GenConfig; engine: GenEngine }>> = {
  async p1(d) {
    const m = await import('@/lib/planimetriya/generator1');
    const config = m.config1(d.razdely, d.base);
    return { config, engine: m.engine1(config, d.razdely, d.bank, d.base) };
  },
  async p2(d) {
    const m = await import('@/lib/vektory/generator2');
    const config = m.config2(d.base);
    return { config, engine: m.engine2(config, d.base) };
  },
  async p3(d) {
    const [m, p] = await Promise.all([
      import('@/lib/zadanie3/gen/generator3'),
      import('@/lib/zadanie3/gen/params3'),
    ]);
    const config = m.config3(d.razdely, `${d.base}/generator/`);
    return { config, engine: m.engine3(config, d.razdely, d.base, p.zagruzitDannye3) };
  },
  async p4(d) {
    const m = await import('@/lib/veroyatnost/engine45');
    return { config: d.config, engine: m.engine45(d.config, d.base, d.zadanie) };
  },
  async p5(d) {
    return SBORKA.p4!(d);
  },
  async p6(d) {
    const m = await import('@/lib/zadanie6/engine6');
    return { config: d.config, engine: m.engine6(d.config, d.base) };
  },
  async p7(d) {
    const m = await import('@/lib/zadanie7/engine7');
    return { config: d.config, engine: m.engine7(d.config, d.base) };
  },
  async p8(d) {
    const m = await import('@/lib/vychisleniya/generator8');
    const config = m.config8(d.base);
    return { config, engine: m.engine8(config, d.base) };
  },
  async p9(d) {
    const m = await import('@/lib/proizvodnaya/generator9');
    const config = m.config9(d.base);
    return { config, engine: m.engine9(config, d.base) };
  },
  async p10(d) {
    const m = await import('@/lib/zadanie10/engine10');
    return { config: d.config, engine: m.engine10(d.config, d.base, d.ill) };
  },
  async p11(d) {
    /* Картинки к задачам у генератора — флаг «Дополнительно», по умолчанию
       выключен; без него движок тот же. */
    const m = await import('@/lib/zadanie11/generator11');
    const config = m.config11(d.razdely, d.base);
    return { config, engine: m.engine11(config, d.razdely, d.bank, d.base) };
  },
  async p12(d) {
    const m = await import('@/lib/ves12/engine12');
    return { config: d.config, engine: m.engine12(d.config, d.base, (q) => `${d.ekran}${q}`) };
  },
  async p13() {
    const m = await import('@/lib/zadanie13/gen/generator13');
    const config = m.config13();
    return { config, engine: m.engine13(config) };
  },
  async p14(d) {
    const m = await import('@/lib/zadanie14/generator14');
    return { config: d.config, engine: m.engine14(d.config) };
  },
  async p16(d) {
    const m = await import('@/lib/zadanie16/generator16');
    return { config: d.config, engine: m.engine16(d.config) };
  },
  async p18(d) {
    const m = await import('@/lib/zadanie18/gen/generator18');
    const config = m.config18(d.temy, d.tipy, `${d.base}/generator/`);
    return { config, engine: m.engine18(config, d.bank, d.base) };
  },
  async p20(d) {
    const m = await import('@/lib/zadanie20/generator20');
    const config = m.config20(d.base);
    return { config, engine: m.engine20(config, d.base) };
  },
  async p21(d) {
    const m = await import('@/lib/zadanie21/generator21');
    const config = m.config21(d.base);
    return { config, engine: m.engine21(config, d.base) };
  },
  async baza(d) {
    const m = await import('@/lib/baza/engineBazy');
    return { config: d.config, engine: m.engineBazy(d.config, d.base, d.ekran) };
  },
};
/* eslint-enable @typescript-eslint/no-explicit-any */

let katalogP: Promise<NomerBanka[]> | null = null;

/** Весь каталог: номера с генератором и номера экзамена, где его пока нет. */
export function katalogVes(): Promise<NomerBanka[]> {
  katalogP ??= json<NomerBanka[]>('katalog').catch((e: unknown) => {
    katalogP = null;
    throw e;
  });
  return katalogP;
}

/** Номера с генератором: профиль, затем база. */
export async function katalog(): Promise<NomerBanka[]> {
  return (await katalogVes()).filter((n) => !n.pozzhe);
}

const kesh = new Map<string, Promise<Istochnik>>();

/** Конфиг и движок номера (один раз на вкладку). */
export function istochnik(id: string): Promise<Istochnik> {
  let p = kesh.get(id);
  if (p === undefined) {
    p = (async () => {
      const nomer = (await katalog()).find((n) => n.id === id);
      if (nomer === undefined) throw new Error(`банк доски: нет номера ${id}`);
      const sobrat = SBORKA[id.startsWith('b-') ? 'baza' : id];
      if (sobrat === undefined) throw new Error(`банк доски: нет движка ${id}`);
      const d: unknown = await json(id);
      return { nomer, ...(await sobrat(d)) };
    })();
    p.catch(() => kesh.delete(id));
    kesh.set(id, p);
  }
  return p;
}

/** Номера, у которых на доске есть движок (для проверки каталога). */
export const ID_S_DVIZHKOM = Object.keys(SBORKA);
