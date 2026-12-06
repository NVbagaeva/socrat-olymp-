/**
 * Подключение задания 19 «Задачи на числа» к общему генератору: темы —
 * группы методов, типы — методы («M01» … «M12»), задачи — проверенные
 * перебором вариации семейств (semeystva.ts). Адрес набора — тот же,
 * что у листа печати (ps=2). Онлайн-решение — страница nabor/ с тем же
 * адресом.
 */

import { GEN_UI } from '@/content/generatorUi';
import { METODY_20 } from '@/content/teoriya20/metody';
import { GENERATOR20_TEXTS, SHEET_20 } from '@/content/zadanie20';
import { slotySostava, sostavIzSlotov } from '@/lib/generator/obshchiy/klyuchi';
import { defaultExtras, vidRabotyIz, vidRabotyText } from '@/lib/generator/obshchiy/state';
import type {
  GenConfig,
  GenEngine,
  GenExtras,
  GenPreset,
  GenSheet,
  GenState,
} from '@/lib/generator/obshchiy/types';
import {
  kodMetoda20,
  parseSheetQuery20,
  sheetQuery20,
  subtitleOf20,
  type SheetParams20,
} from './sheet20';
import { SEMEYSTVA_20 } from './semeystva';

const VIDY = GEN_UI.vidyRaboty as Record<string, string>;

/** Группы методов — темы генератора. */
export const GRUPPY_20 = [
  { id: 'G1', title: 'Пример и оценка', metody: [1, 2, 3] },
  { id: 'G2', title: 'Целые числа и делимость', metody: [4, 5, 6, 12] },
  { id: 'G3', title: 'Суммы и неравенства', metody: [7, 8, 9] },
  { id: 'G4', title: 'Перебор и расстановки', metody: [10, 11] },
] as const;

/** Методы, у которых есть хотя бы одна проверенная вариация. */
const estMetod = (m: number) => SEMEYSTVA_20.some((s) => s.metod === m && s.params.length > 0);

const PRESETS: GenPreset[] = [
  {
    id: 'ege',
    title: 'Как на ЕГЭ',
    sub: '1 задача · 4 варианта',
    variants: 4,
    levels: [],
    sostav: { G1: 1 },
    kind: 'kr',
  },
  {
    id: 'dz',
    title: 'Домашка',
    sub: '3 задачи · 1 вариант',
    variants: 1,
    levels: [],
    sostav: { G1: 1, G2: 1, G3: 1 },
    kind: 'dz',
  },
  {
    id: 'sr',
    title: 'Самостоятельная',
    sub: '2 задачи · 2 варианта',
    variants: 2,
    levels: [],
    sostav: { G2: 1, G3: 1 },
    kind: 'sr',
  },
  {
    id: 'one',
    title: 'Один метод',
    sub: 'отработать · 3 задачи',
    variants: 1,
    levels: [],
    sostav: { G1: 3 },
    pickTopic: 3,
  },
];

export function config20(slot: string): GenConfig {
  return {
    id: '20',
    scope: '20',
    slot,
    section: GENERATOR20_TEXTS.section,
    sheet: GENERATOR20_TEXTS.sheet,
    topics: GRUPPY_20.map((g) => ({
      id: g.id,
      title: g.title,
      subtypes: g.metody.filter(estMetod).map((m) => ({
        id: kodMetoda20(m),
        code: String(m),
        title: METODY_20[m - 1] ?? '',
        level: 1 as const,
        bank: 0,
      })),
    })).filter((t) => t.subtypes.length > 0),
    levels: [],
    sources: [
      {
        id: 'new' as const,
        title: 'Проверенные задачи',
        short: 'проверенные',
        note: 'Каждая задача и каждый набор чисел проверены перебором на компьютере: ответы всех трёх пунктов и примеры из решения.',
      },
    ],
    presets: PRESETS,
    limits: { variantsMax: 4 },
    extras: {
      kinds: Object.entries(VIDY).map(([id, title]) => ({ id, title })),
      theory: false,
      examples: false,
    },
  };
}

export function paramsIzSostoyaniya(
  state: GenState & { seed: string },
  config: GenConfig,
): SheetParams20 {
  const e = state.extras;
  return {
    sostav: sostavIzSlotov(state.plan),
    variants: state.variants,
    seed: state.seed,
    theme: 'color',
    layout: 'single',
    kind: vidRabotyText(config, e),
    date: e.date,
    zameny: state.zameny,
    ...(e.teacher === config.sheet.teacher ? {} : { uchitel: e.teacher }),
    ...(e.qr ? { qr: true } : {}),
  };
}

function extrasIzParams(p: SheetParams20, config: GenConfig): GenExtras {
  return {
    ...defaultExtras(config),
    ...vidRabotyIz(config, p.kind),
    date: p.date,
    teacher: p.uchitel ?? config.sheet.teacher,
    qr: p.qr === true,
  };
}

export function engine20(config: GenConfig, base: string): GenEngine {
  const query = (state: GenState & { seed: string }) =>
    sheetQuery20(paramsIzSostoyaniya(state, config));
  return {
    async build(state) {
      const { sheetVariants20 } = await import('./sheet20');
      const variants = sheetVariants20(paramsIzSostoyaniya(state, config), true);
      const sheet: GenSheet = {
        variants: variants.map((blocks) =>
          blocks
            .flatMap((b) => b.tasks)
            .map((t) => ({
              pos: t.pos,
              no: t.no,
              questionHtml: t.questionHtml,
              answerHtml: t.answer,
              solutionHtml: t.solutionHtml ?? '',
              fromBank: false,
              figureSvg: null,
            })),
        ),
        note: null,
      };
      return sheet;
    },
    hrefs(state) {
      const q = query(state);
      return {
        student: `${base}/pechat/?${q}`,
        teacher: `${base}/pechat/otvety/?${q}`,
        all: `${base}/pechat/vse/?${q}`,
        link: `${base}/generator/?${q}`,
        online: `${base}/nabor/?${q}`,
      };
    },
    subtitle(state) {
      return (
        subtitleOf20(paramsIzSostoyaniya({ ...state, seed: '' }, config)) || SHEET_20.title.subtitle
      );
    },
    parse(q) {
      if (q.get('ps') !== '2' || !q.has('s')) return null;
      const p = parseSheetQuery20(q);
      const plan = slotySostava(p.sostav);
      if (plan.length === 0) return null;
      return {
        source: 'new',
        levels: [],
        variants: p.variants,
        plan,
        seed: p.seed,
        zameny: p.zameny,
        extras: extrasIzParams(p, config),
      };
    },
  };
}
