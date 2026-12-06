'use client';

import { newKitId } from '@/lib/komplekt';
import {
  defaultExtras,
  subtypeById,
  topicOfSubtype,
  urovniPodtipa,
} from '@/lib/generator/obshchiy/state';
import type { GenConfig, GenState, GenTask, Level } from '@/lib/generator/obshchiy/types';
import { istochnik } from './istochniki';
import { shagiResheniya, tekstUsloviya } from './razbor';
import type { SobrannayaZadacha, SsylkaZadachi } from './types';

/**
 * Одна задача генератора по ссылке с доски: лист из одной позиции и
 * одного варианта, тем же движком, что у вкладки «Генератор». Одна и
 * та же ссылка даёт ту же задачу у всех участников.
 */

/** Состояние генератора для одной задачи ссылки. */
export function sostoyanie(
  config: GenConfig,
  s: SsylkaZadachi,
  zameny: Record<string, number> = {},
): GenState & { seed: string } {
  const sub = subtypeById(config, s.t);
  const urovni: Level[] = s.l.length > 0 ? s.l : sub === undefined ? [1, 2, 3] : urovniPodtipa(sub);
  return {
    source: s.s,
    levels: urovni,
    variants: 1,
    plan: [{ id: s.t, k: s.k }],
    seed: s.seed,
    zameny,
    extras: { ...defaultExtras(config), theory: false, examples: 0, qr: false },
    ...(config.filtr === undefined ? {} : { filtr: s.f ?? config.filtr.options[0]?.id ?? '' }),
  };
}

/** В выбранном источнике задач этого типа нет (так и в генераторе). */
export class NetZadachi extends Error {
  constructor(note: string | null) {
    super(note ?? 'нет в этом источнике');
    this.name = 'NetZadachi';
  }
}

async function postroit(s: SsylkaZadachi): Promise<GenTask> {
  const { config, engine } = await istochnik(s.n);
  if (topicOfSubtype(config, s.t) === undefined) throw new Error(`нет подтипа ${s.t} в ${s.n}`);
  let sheet = await engine.build(sostoyanie(config, s));
  let t = sheet.variants[0]?.[0];
  if (t !== undefined && s.z > 0) {
    /* Замена — по ключу позиции из самого листа, как в генераторе. */
    sheet = await engine.build(sostoyanie(config, s, { [t.pos]: s.z }));
    t = sheet.variants[0]?.[0];
  }
  if (t === undefined) throw new NetZadachi(sheet.note);
  return t;
}

export function izGenTask(t: GenTask): SobrannayaZadacha {
  const shagi = shagiResheniya(t.solutionHtml);
  return {
    questionHtml: t.questionHtml,
    answerHtml: t.answerHtml,
    solutionHtml: t.solutionHtml,
    /* Ученическая сторона: чертёж без вспомогательных построений. */
    figureSvg: t.figureSvg ?? null,
    figureZhivoy: t.figureZhivoy ?? null,
    shagi,
    /* Подсказка — только своя система вопросов раздела, не кусок решения
       (docs/math-lab/BANK-NA-DOSKE.md, п. 3). Движки генераторов своих
       подсказок наружу пока не отдают, поэтому кнопки «Подсказка» нет. */
    podskazka: '',
    tekst: tekstUsloviya(t.questionHtml),
  };
}

export const klyuchSsylki = (s: SsylkaZadachi): string =>
  [s.n, s.t, s.s, s.l.join(''), s.f ?? '', s.seed, s.k, s.z].join('|');

const KESH_MAX = 80;
const kesh = new Map<string, Promise<SobrannayaZadacha>>();

/** Задача по ссылке (с кешем: доска перерисовывается часто). */
export function zadacha(s: SsylkaZadachi): Promise<SobrannayaZadacha> {
  const key = klyuchSsylki(s);
  let p = kesh.get(key);
  if (p === undefined) {
    p = postroit(s).then(izGenTask);
    p.catch(() => kesh.delete(key));
    kesh.set(key, p);
    if (kesh.size > KESH_MAX) kesh.delete(kesh.keys().next().value as string);
  }
  return p;
}

/** Новый код листа: «случайная этого типа» (как «Перегенерировать»). */
export const novyySeed = (): string => newKitId();
