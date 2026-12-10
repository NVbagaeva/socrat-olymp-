/**
 * Лист генератора → элемент корзины ДЗ (docs/kabinet-dz2.md, «Генератор
 * листов»). Как вариант из «Собрать вариант» (variant.ts): элемент вида
 * opornye с готовыми задачами — база сверяет каждый ответ, новой схемы
 * не нужно. Ключ задачи — ответ, как его знает движок раздела
 * (GenTask.klyuch), а не HTML ответа.
 *
 * spec хранит набор целиком (адрес «ссылки на набор» — engine.parse его
 * понимает, — плюс те же поля открыто): «Повторить ДЗ», копия и
 * «индивидуальные числа» пересобирают тот же лист (тот же состав, свой
 * seed у ученика). Чистые функции, без браузера: проверяет
 * scripts/check-dz2.mjs.
 */

import type {
  GenBezKlyucha,
  GenConfig,
  GenEngine,
  GenState,
  GenTask,
} from '@/lib/generator/obshchiy/types';
import { newKitId } from '@/lib/komplekt';
import { zerno } from '@/lib/vychisleniya/rng';
import { urovenZadachi } from '@/lib/zhurnal/uroven';
import { klyuchDz, normalnayaZapis, type ElementKorziny, type ZadachaDz } from './model';
import { razborIzShagov, sChertezhom } from './zadachi';

/**
 * Генераторы профиля (номер хранения), чьи движки отдают ключ: у №6
 * ДЗ нет никогда (dz2_razdel_ok); у №14, 16, 18, 20 ответ развёрнутый —
 * кнопки нет. №13 — числовой ответ экономической задачи.
 */
export const GENERATORY_PROFILYA_DZ: readonly number[] = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 21];

/** Раздел генератора для ДЗ: номер хранения или задания базы. null — у генератора кнопки нет. */
export function razdelGeneratora(scope: string): { taskNo: number; baza: boolean } | null {
  if (scope.startsWith('baza-')) {
    const no = Number(scope.slice(5));
    return Number.isInteger(no) && no > 0 ? { taskNo: no, baza: true } : null;
  }
  const no = Number(scope);
  return GENERATORY_PROFILYA_DZ.includes(no) ? { taskNo: no, baza: false } : null;
}

/** Номер в реестре движков доски (lab/bank/istochniki.ts): «p11», «b-12». */
export function idIstochnika(scope: string): string {
  return scope.startsWith('baza-') ? `b-${scope.slice(5)}` : `p${scope}`;
}

/** Набор листа в элементе ДЗ. */
export interface SpecGeneratora {
  /** Область генератора: «11», «baza-12». */
  generator: string;
  /** Строка параметров ссылки на набор (hrefs.link): по ней engine.parse собирает тот же лист. */
  nabor: string;
  /**
   * Вариант листа с 1; 0 — каждому ученику свой (по кругу). Не «variant»:
   * это поле у spec значит вариант «Собрать вариант» (папка «Варианты»).
   */
  variantLista: number;
  variantov: number;
  /* Для чтения и «Моих ДЗ» — то же, что в наборе. */
  seed: string;
  plan: string[];
  levels: number[];
  source: string;
  zameny: Record<string, number>;
  filtr?: string;
}

export function specGeneratora(
  scope: string,
  link: string,
  st: GenState & { seed: string },
  variant: number,
): SpecGeneratora {
  return {
    generator: scope,
    nabor: link.split('?')[1] ?? '',
    variantLista: variant,
    variantov: st.variants,
    seed: st.seed,
    plan: st.plan.map((s) => `${s.id}_${s.k}`),
    levels: [...st.levels],
    source: st.source,
    zameny: st.zameny,
    ...(st.filtr === undefined ? {} : { filtr: st.filtr }),
  };
}

/** spec элемента — генератора? Тогда его поля. */
export function specIzElementa(e: Pick<ElementKorziny, 'spec'>): SpecGeneratora | null {
  const s = e.spec;
  return typeof s.generator === 'string' &&
    typeof s.nabor === 'string' &&
    typeof s.variantLista === 'number' &&
    typeof s.variantov === 'number' &&
    typeof s.seed === 'string'
    ? (s as unknown as SpecGeneratora)
    : null;
}

/** Почему задача в ДЗ не пошла. */
export type PrichinaVypada = GenBezKlyucha | 'ne_chislo' | 'net';

export interface ZadachiLista {
  zadachi: ZadachaDz[];
  vypali: Partial<Record<PrichinaVypada, number>>;
}

/** Самое длинное условие, которое примет база (homework2_tasks.question_html). */
const USLOVIE_MAX = 200000;

/** Ключ позиции без варианта: «2.PR-04_0» → «PR-04_0». Состав у вариантов один. */
export function klyuchPozicii(pos: string): string {
  const i = pos.indexOf('.');
  return i < 0 ? pos : pos.slice(i + 1);
}

/** Подтип задачи из ключа позиции: «PR-04_0» → «PR-04». */
function podtip(pos: string): string {
  return klyuchPozicii(pos).replace(/_\d+$/, '');
}

function urovenPodtipa(config: GenConfig, id: string): 1 | 2 | 3 {
  for (const t of config.topics) for (const s of t.subtypes) if (s.id === id) return s.level;
  return 1;
}

/** Задача листа → задача ДЗ. Строка — причина, почему не идёт. */
export function zadachaIzLista(
  t: GenTask,
  o: { config: GenConfig; taskNo: number; baza: boolean; seed: string },
): ZadachaDz | PrichinaVypada {
  if (t.klyuch === undefined) return t.bezKlyucha ?? 'net';
  const k = o.baza
    ? klyuchDz(t.klyuch)
    : t.klyuch.tip === 'chislo'
      ? (() => {
          const answer = normalnayaZapis(t.klyuch.otvet);
          return answer === null ? null : { answer };
        })()
      : null;
  if (k === null) return 'ne_chislo';
  /* Условие — как на листе ученика: с его чертежом, без построений и
     ответа; рамки теории и разобранные примеры (lead) не идут. */
  const question_html = sChertezhom(t.questionHtml, t.figureSvg);
  if (question_html.trim() === '' || question_html.length > USLOVIE_MAX) return 'net';
  const id = podtip(t.pos);
  return {
    kind: (id === '' ? o.config.id : id).slice(0, 40),
    task_ref: `g${o.config.scope}:${t.pos}@${o.seed}`.slice(0, 160),
    question_html,
    level: o.baza ? 1 : urovenZadachi(o.taskNo, urovenPodtipa(o.config, id) > 1),
    ...k,
    ...razborIzShagov(t.shagi, t.solutionHtml, t.voprosy),
  };
}

/** Задачи варианта листа для ДЗ и сколько выпало по причинам. */
export function zadachiVarianta(
  tasks: readonly GenTask[],
  o: { config: GenConfig; taskNo: number; baza: boolean; seed: string },
): ZadachiLista {
  const zadachi: ZadachaDz[] = [];
  const vypali: Partial<Record<PrichinaVypada, number>> = {};
  for (const t of tasks) {
    const z = zadachaIzLista(t, o);
    if (typeof z === 'string') vypali[z] = (vypali[z] ?? 0) + 1;
    else zadachi.push(z);
  }
  return { zadachi, vypali };
}

/** Ключ элемента в корзине: тот же набор и вариант — тот же элемент. */
export function klyuchElementa(scope: string, seed: string, variant: number): string {
  return `generator:${scope}:${seed}:${variant}`;
}

/**
 * Элемент корзины из собранного листа. variant — с 1; 0 — каждому свой:
 * в корзине — задачи первого варианта (для выбора задач), при выдаче
 * ученик получает свой вариант. null — ни одной задачи с ключом.
 */
export function elementIzLista(
  o: {
    config: GenConfig;
    state: GenState & { seed: string };
    link: string;
    variants: readonly (readonly GenTask[])[];
    variant: number;
    nazvanie: (n: number) => string;
  },
): ElementKorziny | null {
  const r = razdelGeneratora(o.config.scope);
  if (r === null) return null;
  const tasks = o.variants[Math.max(0, o.variant - 1)] ?? [];
  const { zadachi } = zadachiVarianta(tasks, { config: o.config, ...r, seed: o.state.seed });
  if (zadachi.length === 0) return null;
  return {
    key: klyuchElementa(o.config.scope, o.state.seed, o.variant),
    vid: 'opornye',
    task_no: r.taskNo,
    ...(r.baza ? { uroven: 'base' as const } : {}),
    title: o.nazvanie(zadachi.length),
    spec: specGeneratora(o.config.scope, o.link, o.state, o.variant) as unknown as Record<string, unknown>,
    tasks: zadachi,
  };
}

/** Состояние набора из spec: тот же лист; seed — свой, если дан (индивидуальные числа). */
export function sostoyanieIzSpec(
  engine: GenEngine,
  spec: SpecGeneratora,
  seed?: string,
): (GenState & { seed: string }) | null {
  const st = engine.parse(new URLSearchParams(spec.nabor));
  if (st === null) return null;
  /* Свой seed — новые числа того же состава; замены прежнего набора к нему не относятся. */
  return seed === undefined || seed === st.seed ? st : { ...st, seed, zameny: {} };
}

/**
 * Пересобрать задачи элемента из spec: тот же состав и уровни, seed —
 * набора или свой (индивидуальные числа). nomer — вариант листа с 1.
 * Выбор учителя (vybrany) сохраняется по ключам позиций.
 */
export async function zadachiIzSpec(
  ist: { config: GenConfig; engine: GenEngine },
  spec: SpecGeneratora,
  o: { seed?: string; nomer: number; vybrany?: readonly string[] },
): Promise<ZadachaDz[]> {
  const r = razdelGeneratora(spec.generator);
  if (r === null) throw new Error('generator');
  const st = sostoyanieIzSpec(ist.engine, spec, o.seed);
  if (st === null) throw new Error('nabor');
  const sheet = await ist.engine.build(st);
  const tasks = sheet.variants[(o.nomer - 1) % Math.max(1, sheet.variants.length)] ?? [];
  const { zadachi } = zadachiVarianta(tasks, { config: ist.config, ...r, seed: st.seed });
  const out =
    o.vybrany === undefined
      ? zadachi
      : (() => {
          const nuzhny = new Set(o.vybrany.map(poziciyaZadachi));
          return zadachi.filter((z) => nuzhny.has(poziciyaZadachi(z.task_ref)));
        })();
  if (out.length === 0) throw new Error('pusto');
  return out;
}

/** Позиция задачи ДЗ из task_ref «g11:1.PR-04_0@seed» без варианта: «PR-04_0». */
export function poziciyaZadachi(taskRef: string): string {
  const bezSeed = taskRef.replace(/@[^@]*$/, '');
  const pos = bezSeed.slice(bezSeed.indexOf(':') + 1);
  return klyuchPozicii(pos);
}

/** Вариант ученика: при «каждому свой» — по кругу в порядке получателей; иначе — выбранный. */
export function variantUchenika(spec: SpecGeneratora, i: number): number {
  return spec.variantLista > 0 ? spec.variantLista : (i % Math.max(1, spec.variantov)) + 1;
}

/**
 * Seed листа ученика при «индивидуальных числах»: свой у каждого ученика,
 * в формате кода набора (четыре знака), от seed выдачи — повторная
 * сборка той же выдачи даёт те же числа.
 */
export function seedUchenika(vydacha: string, uchenik: string): string {
  let h = zerno(`${vydacha}|${uchenik}`);
  return newKitId(() => {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return h / 2 ** 32;
  });
}
