/**
 * Уровень экзамена для экрана «Собрать вариант» (VariantScreen): плитки
 * заданий, настройки по умолчанию, сборка и чтение кода. Профиль —
 * генераторы разделов (lib/variant/session.ts), база — банк базы
 * (lib/variant/baza). Экран, окна, предпросмотр и листы — общие.
 */

import { loadConfig, saveConfig } from '@/lib/variant/handoff';
import { SECTIONS } from '@/lib/variant/sections';
import { VARIANT_NUMBERS, podpis1 } from '@/lib/variant/struktura';
import {
  buildSet,
  currentVersion,
  defaultConfig,
  readCode,
  sanitizeConfig,
} from '@/lib/variant/session';
import { kodBazy, rasshifrovat, VERSIYA_BAZY } from '@/lib/variant/baza/kod';
import type { IndeksBazy } from '@/lib/variant/baza/tipy';
import { MAX_VARIANTS, type EgeNo, type VariantConfig, type VariantSet } from '@/lib/variant/types';
import { VARIANT_SCREEN as T } from '@/content/variant';

export interface PlitkaUrovnya {
  n: EgeNo;
  /** Номер на плитке: «1», «13», у профиля — номер ЕГЭ. */
  podpis: string;
  /** Короткое имя на плитке. */
  name: string;
  /** Полное название (подсказка, окно подтипов). */
  title: string;
  subtypes: readonly { id: string; label: string }[];
  /** Есть ли у задач уровень сложности и задачи ФИПИ (метки окна подтипов). */
  difficulty: boolean;
  fipi: boolean;
}

export interface ProchitanKod {
  seed: string;
  config: VariantConfig;
  zameny: Record<string, number>;
  version: string;
  space?: string;
}

export interface Uroven {
  baza: boolean;
  plitki: readonly PlitkaUrovnya[];
  /** Все задания уровня по порядку. */
  vse: readonly EgeNo[];
  podpis(n: EgeNo): string;
  defaultConfig(): VariantConfig;
  /** Настройки из прошлого раза — только то, что проходит проверку. */
  load(): VariantConfig;
  save(c: VariantConfig): void;
  build(
    config: VariantConfig,
    seed: string,
    zameny: Record<string, number>,
  ): Promise<{ set: VariantSet; failed: EgeNo[] }>;
  readCode(text: string): ProchitanKod | null;
  version(): string;
}

/* ── Профиль ─────────────────────────────────────────────────────── */

export const PROFIL: Uroven = {
  baza: false,
  plitki: SECTIONS.filter((s) => VARIANT_NUMBERS.includes(s.egeNumber)).map((s) => ({
    n: s.egeNumber,
    podpis: podpis1(s.egeNumber),
    name: T.short[s.egeNumber] ?? s.title,
    title: s.title,
    subtypes: s.subtypes,
    difficulty: s.capabilities.difficulty,
    fipi: s.capabilities.fipi,
  })),
  vse: VARIANT_NUMBERS,
  podpis: podpis1,
  defaultConfig,
  load: () => sanitizeConfig(loadConfig()),
  save: (c) => saveConfig(c),
  build: buildSet,
  readCode: (text) => readCode(text),
  version: currentVersion,
};

/* ── База ────────────────────────────────────────────────────────── */

const CONFIG_BAZY = 'variant:config:baza';

export function urovenBazy(indeks: IndeksBazy): Uroven {
  const plitki: PlitkaUrovnya[] = indeks.zadaniya.map((z) => ({
    n: z.no as EgeNo,
    podpis: String(z.no),
    name: z.korotko,
    title: z.nazvanie,
    subtypes: z.gruppy.map((g) => ({ id: g.id, label: g.nazvanie })),
    difficulty: true,
    fipi: true,
  }));
  const vse = plitki.map((p) => p.n);
  const defaultBazy = (): VariantConfig => ({
    tasks: [...vse],
    subtypes: {},
    source: 'own',
    stars: [],
    count: 1,
    parallel: true,
  });
  const sanitize = (raw: Partial<VariantConfig> | null): VariantConfig => {
    const d = defaultBazy();
    if (raw === null) return d;
    const tasks = Array.isArray(raw.tasks)
      ? vse.filter((n) => (raw.tasks as unknown[]).includes(n))
      : d.tasks;
    const subtypes: VariantConfig['subtypes'] = {};
    if (typeof raw.subtypes === 'object' && raw.subtypes !== null) {
      for (const p of plitki) {
        const v = (raw.subtypes as Record<string, unknown>)[String(p.n)];
        if (!Array.isArray(v)) continue;
        const ok = p.subtypes.map((s) => s.id).filter((id) => v.includes(id));
        if (ok.length > 0 && ok.length < p.subtypes.length) subtypes[p.n] = ok;
      }
    }
    const count = Number(raw.count);
    return {
      ...d,
      tasks: tasks.length > 0 ? tasks : d.tasks,
      subtypes,
      count: Number.isInteger(count) && count >= 1 && count <= MAX_VARIANTS ? count : 1,
      parallel: raw.parallel !== false,
    };
  };
  return {
    baza: true,
    plitki,
    vse,
    podpis: (n) => String(n),
    defaultConfig: defaultBazy,
    load: () => sanitize(loadConfig(CONFIG_BAZY)),
    save: (c) => saveConfig(c, CONFIG_BAZY),
    build: async (config, seed, zameny) => {
      const { sobratVariantBazy } = await import('@/lib/variant/baza/sborka');
      return sobratVariantBazy(config, seed, zameny);
    },
    readCode: (text) => {
      if (!kodBazy(text)) return null;
      const d = rasshifrovat(text, indeks);
      return d === null ? null : { ...d, version: VERSIYA_BAZY };
    },
    version: () => VERSIYA_BAZY,
  };
}
