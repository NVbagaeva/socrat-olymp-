/**
 * Лист генератора → элемент корзины ДЗ (docs/kabinet-dz2.md, «Где / Что
 * кладёт»: генератор).
 *
 * Как вариант из «Собрать вариант» (lib/dz2/variant.ts), лист идёт в ДЗ
 * набором задач с ответами — элементом вида opornye: база сверяет каждый
 * ответ, ученик решает задачи по очереди в экране ДЗ. Нового вида
 * элемента в базе нет.
 *
 * Ответ берётся не из HTML листа: движок раздела кладёт в задачу ключ
 * (GenTask.klyuch) из того же значения, из которого набирает ответ.
 * Задача без ключа, который сверяет база (выбор варианта, ответ не
 * числом, «Определи тип»), в ДЗ не идёт — учитель видит, сколько таких.
 *
 * spec элемента хранит всё, чтобы собрать тот же лист заново: раздел
 * (источник движка, lab/bank/istochniki.ts), ссылку на набор (seed,
 * состав, уровни, источник, замены, фильтр — то же, что hrefs.link) и
 * вариант. Из него лист пересобирается при выдаче: при «индивидуальных
 * числах» — со своим seed у каждого ученика, в «Повторить ДЗ» — тот же.
 * Чистые функции, без браузера: проверяет scripts/check-dz2.mjs.
 */

import { DZ2 } from '@/content/dz2';
import type { GenEngine, GenSheet, GenState, GenTask, GenBezKlyucha } from '@/lib/generator/obshchiy/types';
import { typeset } from '@/lib/tex';
import type { HintStep } from '@/lib/variant/types';
import { urovenZadachi } from '@/lib/zhurnal/uroven';
import {
  klyuchDz,
  normalnayaZapis,
  specGeneratora,
  type ElementKorziny,
  type SpecGeneratora,
  type ZadachaDz,
} from './model';

export { izGeneratora, specGeneratora, type SpecGeneratora } from './model';
import { sChertezhom } from './zadachi';

/** Генераторы с ключом ответа у задач — по области комплекта (GenConfig.scope). */
const PROFIL: ReadonlySet<string> = new Set(['1', '2', '3', '4', '5', '7', '8', '9', '10', '11', '12', '13', '21']);
/*
 * Нет кнопки: №6 (вне экзамена, в ДЗ не выдаётся); вторая часть №14, 16,
 * 18, 20 — ответ развёрнутый (корни с отбором, промежуток, доказательство
 * и число в пункте б), пункты а–в): одного числа, которое сверяет база,
 * у задачи нет.
 */

export interface GeneratorDz {
  /** Источник движка доски (lab/bank/istochniki.ts): «p11», «b-7». */
  istochnik: string;
  /** Номер хранения раздела; у базы — номер задания базы. */
  taskNo: number;
  baza: boolean;
}

/** Генератор раздела в ДЗ; null — у раздела кнопки нет. */
export function generatorDz(scope: string): GeneratorDz | null {
  if (scope.startsWith('baza-')) {
    const slug = scope.slice(5);
    const no = Number(slug);
    return Number.isInteger(no) && no >= 1 && no <= 21 ? { istochnik: `b-${slug}`, taskNo: no, baza: true } : null;
  }
  return PROFIL.has(scope) ? { istochnik: `p${scope}`, taskNo: Number(scope), baza: false } : null;
}

/* ── Задача листа → задача ДЗ ──────────────────────────────────── */

/** Больше знаков после запятой — ответ не конечная дробь (1/3 округлилась). */
const ZNAKOV_MAX = 6;

/** Ключ задачи для ДЗ или причина, почему её не выдать. */
export function klyuchZadachi(
  t: GenTask,
  baza: boolean,
): Pick<ZadachaDz, 'answer' | 'tip' | 'dopustimye'> | GenBezKlyucha {
  const k = t.klyuch;
  if (k === undefined) return 'ne_chislo';
  if (typeof k === 'string') return k;
  if (k.tip !== 'chislo') {
    if (!baza) return 'ne_chislo';
    const z = klyuchDz({ tip: k.tip, otvet: k.otvet, ...(k.dopustimye === undefined ? {} : { dopustimye: k.dopustimye }) });
    return z ?? 'ne_chislo';
  }
  const answer = normalnayaZapis(k.otvet);
  if (answer === null || (answer.split('.')[1] ?? '').length > ZNAKOV_MAX) return 'ne_chislo';
  return { answer };
}

/** Ключ позиции без варианта: «2.PR-04_0» → «PR-04_0»; прежний лист — номер. */
export function klyuchPozicii(pos: string): string {
  return pos.slice(pos.indexOf('.') + 1);
}

/** task_ref задачи листа: позиция и код набора. Выбор учителя держится за позицию. */
export function refZadachi(pos: string, seed: string): string {
  return `${pos}@${seed}`.slice(0, 120);
}

/** Позиция по task_ref (без варианта): выбор учителя → задачи другого набора. */
export function poziciyaIzRef(ref: string): string {
  return klyuchPozicii(ref.split('@')[0] ?? '');
}

function voprosyDz(t: GenTask): HintStep[] {
  return (t.voprosy ?? []).map((h) => ({
    question: typeset(h.question),
    options: h.options.map((o) => typeset(o)),
    correct: h.correct,
    comment: h.comment === undefined ? null : typeset(h.comment),
  }));
}

/**
 * Разбор для ключа: этапы решения движка (GenTask.shagi), нет этапов —
 * решение одним шагом; подсказки-вопросы — для «Работы над ошибками».
 */
function razborDz(t: GenTask): Pick<ZadachaDz, 'razbor'> {
  const shagi =
    t.shagi !== undefined && t.shagi.length > 0
      ? t.shagi.map((s) => ({ chto: s.zagolovok === '' ? s.html : `<p><b>${s.zagolovok}</b></p>${s.html}` }))
      : t.solutionHtml.trim() === ''
        ? []
        : [{ chto: t.solutionHtml }];
  const voprosy = voprosyDz(t);
  if (shagi.length === 0 && voprosy.length === 0) return {};
  return { razbor: { shagi, ...(voprosy.length > 0 ? { voprosy } : {}) } };
}

/** Тип задачи ДЗ — подтип генератора из ключа позиции («PR-04_0» → «PR-04»). */
function vidZadachi(pos: string, zapas: string): string {
  const m = /^(.+)_\d+$/.exec(klyuchPozicii(pos));
  return (m?.[1] ?? zapas).slice(0, 64);
}

export interface Vypali {
  vybor: number;
  ne_chislo: number;
  tip: number;
}

export const NICHEGO_NE_VYPALO: Vypali = { vybor: 0, ne_chislo: 0, tip: 0 };

export interface ZadachiLista {
  tasks: ZadachaDz[];
  vypali: Vypali;
}

/**
 * Задачи варианта листа (номер с 1) для ДЗ: условие ученика с его
 * чертежом, без рамок теории и разобранных примеров (GenTask.lead не
 * берётся), ключ, разбор. Задачи без ключа — в счёт «выпали».
 */
export function zadachiVarianta(sheet: GenSheet, nomer: number, seed: string, g: GeneratorDz): ZadachiLista {
  const vypali = { ...NICHEGO_NE_VYPALO };
  const tasks: ZadachaDz[] = [];
  for (const t of sheet.variants[nomer - 1] ?? []) {
    const k = klyuchZadachi(t, g.baza);
    if (typeof k === 'string') {
      vypali[k] += 1;
      continue;
    }
    tasks.push({
      kind: vidZadachi(t.pos, g.istochnik),
      task_ref: refZadachi(t.pos, seed),
      question_html: sChertezhom(t.questionHtml, t.figureSvg ?? null),
      level: g.baza ? 1 : urovenZadachi(g.taskNo),
      ...k,
      ...razborDz(t),
    });
  }
  return { tasks, vypali };
}

/**
 * Сколько задач варианта пойдёт в ДЗ и сколько выпадет — без сборки
 * задач: для подписи под кнопкой, до добавления.
 */
export function schetVarianta(sheet: GenSheet, nomer: number, baza: boolean): { idut: number; vypali: Vypali } {
  const vypali = { ...NICHEGO_NE_VYPALO };
  let idut = 0;
  for (const t of sheet.variants[nomer - 1] ?? []) {
    const k = klyuchZadachi(t, baza);
    if (typeof k === 'string') vypali[k] += 1;
    else idut += 1;
  }
  return { idut, vypali };
}

/** Сколько задач выпало всего. */
export function skolkoVypalo(v: Vypali): number {
  return v.vybor + v.ne_chislo + v.tip;
}

/* ── Элемент корзины ───────────────────────────────────────────── */

/** Ссылка на набор → строка параметров (spec.nabor). */
export function naborIzSsylki(link: string): string {
  return link.slice(link.indexOf('?') + 1);
}

/**
 * Элемент корзины из листа. nomer — вариант с 1, 0 — «каждому свой»
 * (в корзине тогда задачи варианта 1: по ним учитель отмечает задачи).
 * vid — вид работы листа («самостоятельная»), пусто — «лист».
 */
export function elementIzLista(
  g: GeneratorDz,
  sheet: GenSheet,
  state: GenState & { seed: string },
  link: string,
  nomer: number,
  vid: string,
): { element: ElementKorziny | null; vypali: Vypali } {
  const variantov = Math.max(1, sheet.variants.length);
  const n = Math.min(Math.max(0, nomer), variantov);
  const { tasks, vypali } = zadachiVarianta(sheet, n === 0 ? 1 : n, state.seed, g);
  if (tasks.length === 0) return { element: null, vypali };
  const spec: SpecGeneratora = {
    generator: g.istochnik,
    nabor: naborIzSsylki(link),
    seed: state.seed,
    nomer: n,
    variantov,
  };
  return {
    vypali,
    element: {
      key: `generator:${g.istochnik}:${state.seed}:${n}`,
      vid: 'opornye',
      task_no: g.taskNo,
      ...(g.baza ? { uroven: 'base' as const } : {}),
      title: DZ2.generator.nazvanie(g.taskNo, g.baza, vid, tasks.length, variantov > 1 ? n : null),
      spec: { ...spec },
      tasks,
    },
  };
}

/* ── Пересборка из spec (выдача, «Повторить ДЗ») ──────────────── */

const ALFAVIT = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * Свой код набора ученика: тот же алфавит, что у кодов комплектов
 * (lib/komplekt.ts), 8 знаков — проходит разбор адреса любого раздела.
 * Детерминирован: тот же ученик и тот же лист — те же числа.
 */
export function seedUchenika(seed: string, uchenik: string): string {
  let h = 2166136261;
  for (const ch of `${seed}|${uchenik}`) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619) >>> 0;
  }
  let out = '';
  for (let i = 0; i < 4; i += 1) {
    out += ALFAVIT[h & 31];
    h >>>= 5;
  }
  return `${seed.slice(0, 4)}${out}`;
}

/**
 * Лист из spec заново: тот же набор или (seed) со своим кодом. vybrany —
 * позиции, которые учитель отметил (нет — все). null — набор не открылся.
 */
export async function sobratIzSpec(
  engine: GenEngine,
  g: GeneratorDz,
  spec: SpecGeneratora,
  nomer: number,
  seed: string = spec.seed,
  vybrany?: ReadonlySet<string>,
): Promise<ZadachaDz[] | null> {
  const st = engine.parse(new URLSearchParams(spec.nabor));
  if (st === null) return null;
  const sheet = await engine.build({ ...st, seed });
  const { tasks } = zadachiVarianta(sheet, Math.min(Math.max(1, nomer), spec.variantov), seed, g);
  return vybrany === undefined ? tasks : tasks.filter((z) => vybrany.has(poziciyaIzRef(z.task_ref)));
}

/** Генератор элемента по spec (для пересборки). */
export function generatorIzSpec(e: ElementKorziny, spec: SpecGeneratora): GeneratorDz {
  return { istochnik: spec.generator, taskNo: e.task_no, baza: e.uroven === 'base' };
}

/** Предел задач элемента в базе (dz2_save): больше — too_many_tasks. */
export const ZADACH_V_ELEMENTE_MAX = 600;

/** Ошибка сборки с кодом для текста мастера (lib/dz2/oshibka.ts, kodOshibki). */
function oshibka(code: 'mnogo_zadach_generatora' | 'generator_ne_sobralsya'): Error {
  return Object.assign(new Error(code), { code });
}

/**
 * Задачи элемента генератора при выдаче — из spec, тем же движком.
 * Без индивидуальных чисел — тот же лист (выбранный вариант) всем; не
 * собрался — задачи из корзины. С индивидуальными — каждому свой набор
 * по razdacha. Отмеченные учителем задачи — по позициям листа.
 */
export async function zadachiElementaGeneratora(
  e: ElementKorziny,
  engine: GenEngine | null,
  individual: boolean,
  ucheniki: readonly string[],
): Promise<{ obshchie: ZadachaDz[] } | { poUchenikam: Record<string, ZadachaDz[]> }> {
  const spec = specGeneratora(e.spec);
  const iz = (e.tasks ?? []).filter((z) => e.vybrany === undefined || e.vybrany.includes(z.task_ref));
  if (spec === null) return { obshchie: iz };
  const g = generatorIzSpec(e, spec);
  const vybrany = e.vybrany === undefined ? undefined : new Set(e.vybrany.map(poziciyaIzRef));
  if (!individual) {
    const t =
      engine === null
        ? null
        : await sobratIzSpec(engine, g, spec, spec.nomer === 0 ? 1 : spec.nomer, spec.seed, vybrany).catch(() => null);
    return { obshchie: t !== null && t.length > 0 ? t : iz };
  }
  if (engine === null) throw oshibka('generator_ne_sobralsya');
  const r = razdacha(spec, ucheniki);
  const poKodu = new Map<string, Promise<ZadachaDz[] | null>>();
  const po: Record<string, ZadachaDz[]> = {};
  let vsego = 0;
  for (const x of r) {
    const kod = `${x.seed}|${x.nomer}`;
    let p = poKodu.get(kod);
    if (p === undefined) {
      p = sobratIzSpec(engine, g, spec, x.nomer, x.seed, vybrany).catch(() => null);
      poKodu.set(kod, p);
    }
    const t = await p;
    if (t === null || t.length === 0) throw oshibka('generator_ne_sobralsya');
    vsego += t.length;
    if (vsego > ZADACH_V_ELEMENTE_MAX) throw oshibka('mnogo_zadach_generatora');
    po[x.uchenik] = t;
  }
  return { poUchenikam: po };
}

/**
 * Кому какой вариант и код набора. «Вариант N» с индивидуальными числами —
 * свой код у каждого; «каждому свой» — варианты листа по очереди (как
 * раздали бумажные), код листа. Ученики — по порядку id: повторная
 * выдача раздаёт так же.
 */
export function razdacha(spec: SpecGeneratora, ucheniki: readonly string[]): { uchenik: string; nomer: number; seed: string }[] {
  return [...ucheniki].sort().map((uchenik, i) =>
    spec.nomer === 0
      ? { uchenik, nomer: (i % spec.variantov) + 1, seed: spec.seed }
      : { uchenik, nomer: spec.nomer, seed: seedUchenika(spec.seed, uchenik) },
  );
}
