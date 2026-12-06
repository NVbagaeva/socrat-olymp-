/**
 * Лист для печати задания 19 «Задачи на числа»: адрес → задачи →
 * описание листа для общего шаблона lib/sheet/.
 *
 * Адрес — схема общего генератора (ps=2, как у №21): состав по методам
 * («M03» — задача метода 3) с ключами позиций, варианты, замены, вид
 * работы, дата, учитель, QR. Задача позиции выбирается по seed листа,
 * варианту и ключу из проверенных вариаций семейств (semeystva.ts,
 * pnpm test:zadanie20): один адрес — один и тот же набор, листы ученика
 * и учителя по одному адресу — одни и те же задачи.
 *
 * На листе ученика — условие, пункты и строка ответа, без пометок
 * «банк/новая». На листе учителя — полное оформление каждого пункта
 * (слой «Как записать на экзамене») и ответы. У номера — плашка «4 балла».
 */

import type { SheetLayoutId, SheetThemeId } from '@/content/generator';
import type { Etap20, Zadacha20 } from '@/content/teoriya20/tipy';
import { SHEET_20 } from '@/content/zadanie20';
import {
  klyuchSlota,
  razobratSostav,
  slotySostava,
  sostavIzSlotov,
  sostavStroka,
} from '@/lib/generator/obshchiy/klyuchi';
import answers from '@/lib/sheet/answers.js';
import { rngOf } from '@/lib/vychisleniya/rng';
import { typeset } from '../tex';
import { SEMEYSTVA_20, type Semeystvo20 } from './semeystva';

export interface SheetParams20 {
  sostav: { id: string; n: number; k?: number }[];
  variants: number;
  seed: string;
  theme: SheetThemeId;
  layout: SheetLayoutId;
  kind: string;
  date: string;
  zameny: Record<string, number>;
  uchitel?: string;
  qr?: boolean;
}

export const VARIANTS_MAX = 4;

/** Код позиции метода: 3 → «M03». */
export const kodMetoda20 = (m: number) => `M${String(m).padStart(2, '0')}`;

/** Вариации метода — все проверенные наборы параметров его семейств. */
export function vypuskiMetoda20(kod: string): { s: Semeystvo20; p: Record<string, number> }[] {
  const m = Number(kod.slice(1));
  return SEMEYSTVA_20.filter((s) => s.metod === m).flatMap((s) => s.params.map((p) => ({ s, p })));
}

const est = (id: string) => vypuskiMetoda20(id).length > 0;

export function sheetQuery20(params: SheetParams20): string {
  const q = new URLSearchParams();
  q.set('ps', '2');
  q.set('s', sostavStroka(params.sostav));
  if (params.variants > 1) q.set('v', String(params.variants));
  q.set('seed', params.seed);
  q.set('t', params.theme);
  q.set('c', params.layout === 'double' ? '2' : '1');
  if (params.kind !== '') q.set('k', params.kind);
  if (params.date !== '') q.set('d', params.date);
  if (params.uchitel !== undefined && params.uchitel !== SHEET_20.head.author) {
    q.set('uch', params.uchitel);
  }
  if (params.qr === true) q.set('qr', '1');
  const z = Object.entries(params.zameny).filter(([, k]) => k > 0);
  if (z.length > 0) q.set('z', z.map(([pos, k]) => `${pos}:${k}`).join(','));
  return q.toString();
}

export function parseSheetQuery20(query: URLSearchParams): SheetParams20 {
  const sostav = sostavIzSlotov(
    slotySostava(razobratSostav(query.get('s') ?? '', true, /M\d{2}/, est)),
  );
  const variants = Number(query.get('v'));
  const zameny: Record<string, number> = {};
  for (const item of (query.get('z') ?? '').split(',')) {
    const [pos = '', k = ''] = item.split(':');
    if (/^\d+\.M\d{2}_\d{1,3}$/.test(pos) && Number(k) > 0) zameny[pos] = Math.min(50, Number(k));
  }
  return {
    sostav,
    variants:
      Number.isFinite(variants) && variants > 1 ? Math.min(VARIANTS_MAX, Math.floor(variants)) : 1,
    seed: (query.get('seed') ?? 'variant').slice(0, 24),
    theme: query.get('t') === 'print' ? 'print' : 'color',
    layout: query.get('c') === '2' ? 'double' : 'single',
    kind: (query.get('k') ?? '').slice(0, 60),
    date: /^\d{4}-\d{2}-\d{2}$/.test(query.get('d') ?? '') ? (query.get('d') as string) : '',
    zameny,
    ...(query.has('uch')
      ? {
          uchitel: (query.get('uch') ?? '')
            .replace(/[\u0000-\u001f<>]/g, '')
            .trim()
            .slice(0, 40),
        }
      : {}),
    ...(query.get('qr') === '1' ? { qr: true } : {}),
  };
}

/* ── Задачи позиций ───────────────────────────────────────────────── */

/**
 * Задача позиции по seed: вариация метода, которой ещё нет в варианте.
 * Вариаций у метода конечное число — при нехватке допускается повтор.
 */
function zadachaPozicii(kod: string, seed: string, zanyato: ReadonlySet<string>): Zadacha20 {
  const vse = vypuskiMetoda20(kod);
  const svobodnye = vse.filter(({ s, p }) => !zanyato.has(s.sobrat(p).id));
  const pul = svobodnye.length > 0 ? svobodnye : vse;
  const { s, p } = rngOf(seed).pick(pul);
  return s.sobrat(p);
}

/** Набор варианта: задачи позиций по порядку состава. */
export function zadachiVarianta20(
  params: SheetParams20,
  variant: number,
): { pos: string; z: Zadacha20 }[] {
  const out: { pos: string; z: Zadacha20 }[] = [];
  const zanyato = new Set<string>();
  for (const slot of slotySostava(params.sostav)) {
    const key = `${variant}.${klyuchSlota(slot)}`;
    const base = `${params.seed}|${variant}|${klyuchSlota(slot)}`;
    const zamen = params.zameny[key] ?? 0;
    let z = zadachaPozicii(slot.id, base, zanyato);
    for (let j = 1; j <= zamen; j += 1) {
      z = zadachaPozicii(slot.id, `${base}|z${j}`, new Set([...zanyato, z.id]));
    }
    zanyato.add(z.id);
    out.push({ pos: key, z });
  }
  return out;
}

/* ── Вёрстка ──────────────────────────────────────────────────────── */

const abzacy = (text: string) =>
  text
    .split('\n')
    .map((s) => `<p>${typeset(s)}</p>`)
    .join('');

/** Условие и пункты задачи. */
export function uslovieHtml20(z: Zadacha20): string {
  const punkty = z.punkty.map((p) => `<li><b>${p.bukva})</b> ${typeset(p.vopros)}</li>`).join('');
  return `<div class="z20-sheet-uslovie">${abzacy(z.uslovie)}</div><ol class="z20-sheet-punkty">${punkty}</ol>`;
}

/** Этапы решения: подзаголовок, строки, крупные формулы, список. */
export function etapyHtml20(etapy: readonly Etap20[]): string {
  return etapy
    .map((e) => {
      const title =
        e.title === undefined ? '' : `<p class="z20-sheet-etap"><i>${typeset(e.title)}</i></p>`;
      const lines = e.lines.map((l) => `<p>${typeset(l)}</p>`).join('');
      const tex = (e.tex ?? [])
        .map((t) => `<p class="z20-sheet-formula">${typeset(`$\\displaystyle ${t}$`)}</p>`)
        .join('');
      const spisok =
        e.spisok === undefined
          ? ''
          : `<ul>${e.spisok.map((s) => `<li>${typeset(s)}</li>`).join('')}</ul>`;
      const posle = (e.posle ?? []).map((l) => `<p>${typeset(l)}</p>`).join('');
      return title + lines + tex + spisok + posle;
    })
    .join('');
}

/** Короткий ответ задачи: «а) да; б) нет; в) 14». */
export function otvetStroka20(z: Zadacha20): string {
  return z.punkty.map((p) => `${p.bukva}) ${typeset(p.otvetTekst)}`).join('; ');
}

/** Запись пункта уже кончается строкой «Ответ: …» (так у семейств генератора). */
function estOtvet20(zapis: readonly Etap20[]): boolean {
  const e = zapis[zapis.length - 1];
  if (e === undefined) return false;
  const posl = [...e.lines, ...(e.posle ?? [])].at(-1) ?? '';
  return /^\s*(\*\*)?Ответ/.test(posl);
}

/** Полное решение для учителя: заготовка и оформление каждого пункта. */
export function reshenieHtml20(z: Zadacha20): string {
  const zag =
    z.zagotovka === undefined
      ? ''
      : `<div class="z20-sheet-punkt">${etapyHtml20(z.zagotovka.zapis)}</div>`;
  const punkty = z.punkty
    .map(
      (p) =>
        `<div class="z20-sheet-punkt"><p class="z20-sheet-bukva"><b>${p.bukva})</b></p>${etapyHtml20(p.zapis)}` +
        (estOtvet20(p.zapis)
          ? ''
          : `<p class="z20-sheet-otvet">Ответ: <b>${typeset(p.otvetTekst)}</b></p>`) +
        '</div>',
    )
    .join('');
  return `<div class="z20-sheet-reshenie">${zag}${punkty}</div>`;
}

export interface SheetTask20 {
  pos: string;
  no: number;
  id: string;
  questionHtml: string;
  options: null;
  figureSvg: null;
  answer: string;
  answerHtml: null;
  solutionHtml: string | null;
  badge: string;
}

export interface SheetBlock20 {
  id: string;
  title: string;
  note: string;
  set: string;
  tasks: SheetTask20[];
}

export function sheetBlocks20(
  params: SheetParams20,
  withAnswers: boolean,
  variant = 1,
): SheetBlock20[] {
  return zadachiVarianta20(params, variant).map(({ pos, z }, i) => ({
    id: pos,
    title: '',
    note: '',
    set: pos,
    tasks: [
      {
        pos,
        no: i + 1,
        id: z.id,
        questionHtml: uslovieHtml20(z),
        options: null,
        figureSvg: null,
        answer: withAnswers ? otvetStroka20(z) : '',
        answerHtml: null,
        solutionHtml: withAnswers ? reshenieHtml20(z) : null,
        badge: SHEET_20.ball,
      },
    ],
  }));
}

export function sheetVariants20(params: SheetParams20, withAnswers: boolean): SheetBlock20[][] {
  return Array.from({ length: params.variants }, (_, i) =>
    sheetBlocks20(params, withAnswers, i + 1),
  );
}

/* ── Блоки листа печати ───────────────────────────────────────────── */

/** Кусок потока листа: шаблон переносит такие куски между страницами. */
const kusok = (cls: string, html: string, dalshe = false) =>
  `<div class="sheet-item ${cls}"${dalshe ? ' data-keep-with-next="1"' : ''}>${html}</div>`;

/** Решение задачи кусками: заготовка, затем пункт за пунктом, этап за этапом. */
function kuskiResheniya20(z: Zadacha20, no: number): string[] {
  const out = [
    kusok('z20-sheet-sol z20-sheet-sol--head', `<p><b>Решение задачи ${no}</b></p>`, true),
  ];
  if (z.zagotovka !== undefined) out.push(kusok('z20-sheet-sol', etapyHtml20(z.zagotovka.zapis)));
  for (const p of z.punkty) {
    out.push(kusok('z20-sheet-sol', `<p class="z20-sheet-bukva"><b>${p.bukva})</b></p>`, true));
    for (const e of p.zapis) out.push(kusok('z20-sheet-sol', etapyHtml20([e])));
    if (!estOtvet20(p.zapis))
      out.push(
        kusok(
          'z20-sheet-sol',
          `<p class="z20-sheet-otvet">Ответ: <b>${typeset(p.otvetTekst)}</b></p>`,
        ),
      );
  }
  return out;
}

/**
 * Блоки листа: без полосы с названием метода (метод — подсказка, на листе
 * его нет). У учителя за карточкой задачи — её решение кусками, чтобы
 * длинная запись переносилась со страницы на страницу.
 */
function listBlocks20(
  blocks: SheetBlock20[],
  withAnswers: boolean,
  variant: number,
  params: SheetParams20,
) {
  const zadachi = zadachiVarianta20(params, variant);
  return blocks.flatMap((b, i) => {
    const t = b.tasks[0]!;
    const z = zadachi[i]!.z;
    const card = {
      head: false as const,
      id: '',
      title: '',
      note: '',
      set: b.set,
      tasks: [{ ...t, solutionHtml: null }],
    };
    if (!withAnswers) return [card];
    return [
      card,
      {
        head: false as const,
        id: '',
        title: '',
        note: '',
        set: b.set,
        leadItems: kuskiResheniya20(z, t.no),
        tasks: [],
      },
    ];
  });
}

function dateText(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}.${month}.${year}`;
}

export function subtitleOf20(params: Pick<SheetParams20, 'kind' | 'date'>): string {
  return [params.kind, params.date === '' ? '' : dateText(params.date)]
    .filter((x) => x !== '')
    .join(' · ');
}

function answersItems(variants: SheetBlock20[][]): string[] {
  const items: string[] = [
    answers.sectionHead('Ответы', 'по пунктам', { section: variants.length > 1 }),
  ];
  variants.forEach((blocks, i) => {
    if (variants.length > 1) items.push(answers.subHead(`Вариант ${i + 1}`));
    items.push(
      answers.table(
        '',
        blocks.flatMap((b) => b.tasks).map((t) => ({ no: t.no, answer: t.answer, html: t.answer })),
        1,
      ),
    );
  });
  return items;
}

function titleOf(params: SheetParams20, variant?: string, qrSvg?: string) {
  return {
    chip: SHEET_20.title.chip,
    text: SHEET_20.title.text,
    subtitle: subtitleOf20(params) || SHEET_20.title.subtitle,
    ...(variant === undefined ? {} : { variant }),
    ...(params.qr === true && qrSvg !== undefined ? { qr: qrSvg } : {}),
  };
}

export function sheetSpec20(params: SheetParams20, withAnswers: boolean, qrSvg?: string) {
  const variants = sheetVariants20(params, withAnswers);
  return {
    theme: params.theme,
    layout: params.layout,
    cell: params.layout === 'double' ? 3.0 : 3.4,
    documentTitle:
      `${SHEET_20.title.chip}. ${SHEET_20.title.text}` + (params.kind ? ` — ${params.kind}` : ''),
    head:
      params.uchitel === undefined ? SHEET_20.head : { ...SHEET_20.head, author: params.uchitel },
    runner: SHEET_20.runner,
    title: titleOf(params, undefined, qrSvg),
    recap: null,
    blocks: listBlocks20(variants[0] ?? [], withAnswers, 1, params),
    fields: { date: params.date === '' ? '' : dateText(params.date) },
    ...(variants.length > 1
      ? {
          variants: variants.map((list, i) => ({
            title: titleOf(params, `Вариант ${i + 1}`, qrSvg),
            blocks: listBlocks20(list, withAnswers, i + 1, params),
          })),
        }
      : {}),
    withAnswerLine: !withAnswers,
    extraItems: withAnswers ? answersItems(variants) : [],
    foot: SHEET_20.foot,
  };
}

const STROKA_OTVETA =
  '<p class="sheet-answer-line">Ответ:<span class="sheet-answer-blank"></span></p>';

/** «Всё одним файлом»: листы ученика всех вариантов, затем листы учителя. */
export function sheetSpecVse20(params: SheetParams20, qrSvg?: string) {
  const uchenik = sheetVariants20(params, false);
  const uchitel = sheetVariants20(params, true);
  const n = uchenik.length;
  const nazvanie = (i: number, reshenie: boolean) => {
    const t = titleOf(params, n > 1 ? `Вариант ${i + 1}` : undefined, qrSvg);
    return reshenie
      ? { ...t, subtitle: [t.subtitle, SHEET_20.resheniya].filter(Boolean).join(' · ') }
      : t;
  };
  return {
    ...sheetSpec20(params, true, qrSvg),
    blocks: [],
    variants: [
      ...uchenik.map((blocks, i) => ({
        title: nazvanie(i, false),
        blocks: listBlocks20(blocks, false, i + 1, params).map((b) => ({
          ...b,
          tasks: b.tasks.map((t) => ({ ...t, solutionHtml: STROKA_OTVETA })),
        })),
      })),
      ...uchitel.map((blocks, i) => ({
        title: nazvanie(i, true),
        blocks: listBlocks20(blocks, true, i + 1, params),
      })),
    ],
    withAnswerLine: false,
  };
}
