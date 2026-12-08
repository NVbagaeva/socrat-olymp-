/**
 * Код варианта базы — как у профиля (lib/variant/code.ts): Crockford
 * base32, читается с бумаги, вставили — получили ту же партию.
 *
 *   K7M2-B1Z0GHX            seed · «B» · состав (6 знаков)
 *   K7M2-B1Z0GHX.S8A1.ZB01  + подтипы (S…) и замены (Z…)
 *
 * От кода профиля отличается второй частью: «B» и шесть знаков (у
 * профиля — пять знаков и версия через дефис), поэтому коды не
 * путаются. Состав (26 бит), от младших: задания 1–21 маской (биты
 * 0–20), число вариантов − 1 (21–24), параллельность (25). Подтипы —
 * группы задания: знак номера задания и маска групп (по знаку на пять групп), по
 * порядку групп индекса банка (indeks.ts). Замены — тройки знаков
 * «вариант − 1, задание, сколько раз». Место для решения (P…) — хвост,
 * как у профиля (codeWithSpace).
 */

import { dec, enc, normalizeCode } from '../code';
import { MAX_VARIANTS, type EgeNo, type VariantConfig } from '../types';
import type { IndeksBazy } from './tipy';

/** Версия сборщика базы: банк детерминирован, задачи по коду те же. */
export const VERSIYA_BAZY = 'B1';

const GLAVNAYA = /^([0-9A-Z]{4})-B([0-9A-Z]{6})$/;

/** Код варианта базы (а не профиля). */
export function kodBazy(code: string): boolean {
  return GLAVNAYA.test(normalizeCode(code).split('.')[0] ?? '');
}

export interface KodBazy {
  seed: string;
  config: VariantConfig;
  zameny: Record<string, number>;
  /** Хвост места для решения (знаки encodeSpace) или ''. */
  space: string;
}

/** Знаков маски групп: по пять групп на знак, как у подтипов профиля. */
function dlinaMaski(grupp: number): number {
  return Math.max(1, Math.ceil(grupp / 5));
}

function gruppy(indeks: IndeksBazy, no: number): string[] {
  return indeks.zadaniya.find((z) => z.no === no)?.gruppy.map((g) => g.id) ?? [];
}

export function zashifrovat(d: Omit<KodBazy, 'space'>, indeks: IndeksBazy): string {
  const c = d.config;
  let mask = 0;
  for (const n of new Set(c.tasks)) if (n >= 1 && n <= 21) mask += 2 ** (n - 1);
  const packed =
    mask +
    2 ** 21 * (Math.min(MAX_VARIANTS, Math.max(1, c.count)) - 1) +
    2 ** 25 * (c.parallel ? 1 : 0);
  let code = `${d.seed}-B${enc(packed, 6)}`;
  const sub = [...c.tasks]
    .sort((a, b) => a - b)
    .flatMap((n) => {
      const chosen = c.subtypes[n];
      const ids = gruppy(indeks, n);
      if (chosen === undefined || ids.length === 0) return [];
      const bits = ids.reduce((m, id, i) => (chosen.includes(id) ? m + 2 ** i : m), 0);
      if (bits === 2 ** ids.length - 1 || bits === 0) return [];
      return [enc(n, 1) + enc(bits, dlinaMaski(ids.length))];
    })
    .join('');
  if (sub !== '') code += `.S${sub}`;
  const zam = Object.entries(d.zameny)
    .map(([key, k]) => {
      const [v = 0, n = 0] = key.split('.').map(Number);
      return { v, n, k };
    })
    .filter((z) => z.v >= 1 && z.v <= MAX_VARIANTS && z.n >= 1 && z.n <= 21 && z.k > 0)
    .sort((a, b) => a.v - b.v || a.n - b.n)
    .map((z) => enc(z.v - 1, 1) + enc(z.n, 1) + enc(Math.min(31, z.k), 1))
    .join('');
  if (zam !== '') code += `.Z${zam}`;
  return code;
}

export function rasshifrovat(raw: string, indeks: IndeksBazy): KodBazy | null {
  const [main = '', ...tails] = normalizeCode(raw).split('.');
  const m = GLAVNAYA.exec(main);
  if (m === null) return null;
  const [, seed = '', cfg = ''] = m;
  const packed = dec(cfg);
  if (packed === null) return null;
  const est = new Set(indeks.zadaniya.map((z) => z.no));
  const tasks: EgeNo[] = [];
  for (let n = 1; n <= 21; n += 1) {
    if (Math.floor(packed / 2 ** (n - 1)) % 2 === 1 && est.has(n)) tasks.push(n as EgeNo);
  }
  const config: VariantConfig = {
    tasks,
    subtypes: {},
    source: 'own',
    stars: [],
    count: (Math.floor(packed / 2 ** 21) % 16) + 1,
    parallel: Math.floor(packed / 2 ** 25) % 2 === 1,
  };
  if (config.count > MAX_VARIANTS) return null;
  const zameny: Record<string, number> = {};
  let space = '';
  for (const tail of tails) {
    const vid = tail[0];
    const body = tail.slice(1);
    if (vid === 'S') {
      for (let i = 0; i < body.length;) {
        const n = dec(body[i] ?? '');
        if (n === null) return null;
        const vse = gruppy(indeks, n);
        const dl = dlinaMaski(vse.length);
        const bits = dec(body.slice(i + 1, i + 1 + dl));
        if (bits === null || vse.length === 0) return null;
        i += 1 + dl;
        const ids = vse.filter((_, k) => Math.floor(bits / 2 ** k) % 2 === 1);
        if (ids.length > 0) config.subtypes[n as EgeNo] = ids;
      }
    } else if (vid === 'Z') {
      for (let i = 0; i + 3 <= body.length; i += 3) {
        const v = dec(body[i] ?? '');
        const n = dec(body[i + 1] ?? '');
        const k = dec(body[i + 2] ?? '');
        if (v === null || n === null || k === null) return null;
        zameny[`${v + 1}.${n}`] = k;
      }
    } else if (vid === 'P') {
      space = body;
    }
  }
  return { seed, config, zameny, space };
}
