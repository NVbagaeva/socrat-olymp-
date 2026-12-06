/**
 * Печатный лист генератора №16 для lib/sheet: тот же набор задач, что в
 * предпросмотре генератора (устроен как у №14). Ученику — условия, перед
 * первой задачей главы — «Запомни» и образец, если они включены.
 * Учителю — сводка ответов, затем решения: у опорных задач — полная
 * схема с прямыми, у заданий работ — ответ.
 */

import answers from '../sheet/answers.js';
import { SHEET_16 } from '@/content/generator16';
import {
  leadPozicii16,
  otvetHtml16,
  planLista16,
  resheniyeHtml16,
  uslovieHtml16,
  zagolovok16,
  type Params16,
  type Poziciya16,
} from './generator16';

export type VidPechati16 = 'uchenik' | 'uchitel' | 'vse';

interface SheetTask {
  no: number;
  id: string;
  questionHtml: string;
  options: null;
  figureSvg: null;
  solutionHtml: string | null;
}

interface SheetBlock {
  title: string;
  note: string;
  head?: boolean;
  leadItems?: string[];
  tasks: SheetTask[];
}

function dataNaListe(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m === null ? iso : `${m[3]}.${m[2]}.${m[1]}`;
}

function uchenikBloki(p: Params16, ryad: Poziciya16[]): SheetBlock[] {
  return ryad.map((poz, i) => {
    const lead = leadPozicii16(p, ryad, i);
    return {
      title: '',
      note: '',
      head: false,
      leadItems: lead === '' ? [] : [`<div class="sheet-item">${lead}</div>`],
      tasks: [
        {
          no: poz.no,
          id: poz.pos,
          questionHtml: uslovieHtml16(poz.z),
          options: null,
          figureSvg: null,
          solutionHtml: null,
        },
      ],
    };
  });
}

/**
 * Лист учителя: условие и начало решения — одна карточка (ответ к
 * заданию работы целиком в ней), поэтому условие не отрывается от
 * ответа. Остальные пункты длинного решения — следом, переносятся
 * между страницами по пунктам.
 */
function uchitelBloki(ryad: Poziciya16[]): SheetBlock[] {
  return ryad.flatMap((poz) => {
    const [pervaya = '', ...dalshe] = resheniyeHtml16(poz.z);
    const zadacha: SheetBlock = {
      title: '',
      note: '',
      head: false,
      tasks: [
        {
          no: poz.no,
          id: poz.pos,
          questionHtml: uslovieHtml16(poz.z),
          options: null,
          figureSvg: null,
          solutionHtml: `<div class="z16-list-reshenie">${pervaya}</div>`,
        },
      ],
    };
    if (dalshe.length === 0) return [zadacha];
    return [
      zadacha,
      {
        title: '',
        note: '',
        head: false,
        leadItems: dalshe.map(
          (chast) => `<div class="sheet-item z16-list-reshenie">${chast}</div>`,
        ),
        tasks: [],
      },
    ];
  });
}

export function sheetSpec16(p: Params16, vid: VidPechati16) {
  const plan = planLista16(p);
  const nV = plan.length;
  const zag = zagolovok16(p) || SHEET_16.text;
  const title = (variant: number | null, uchitel: boolean) => ({
    chip: SHEET_16.chip,
    text: uchitel ? `${zag} · ${SHEET_16.resheniya}` : zag,
    subtitle: SHEET_16.text,
    ...(variant === null || nV === 1 ? {} : { variant: `Вариант ${variant + 1}` }),
  });
  const uchenik = (ryad: Poziciya16[], i: number) => ({
    title: title(i, false),
    blocks: uchenikBloki(p, ryad),
  });
  const uchitel = (ryad: Poziciya16[], i: number) => {
    const b = uchitelBloki(ryad);
    const svodka = answers.table(
      nV > 1 ? `${SHEET_16.svodka}. Вариант ${i + 1}` : SHEET_16.svodka,
      ryad.map((poz) => ({ no: poz.no, answer: poz.z.id, html: otvetHtml16(poz.z) })),
      1,
    );
    if (b[0] !== undefined) b[0] = { ...b[0], leadItems: [svodka, ...(b[0].leadItems ?? [])] };
    return { title: title(i, true), blocks: b };
  };
  const variants =
    vid === 'uchenik'
      ? plan.map(uchenik)
      : vid === 'uchitel'
        ? plan.map(uchitel)
        : [...plan.map(uchenik), ...plan.map(uchitel)];
  const one = variants.length === 1 ? variants[0] : undefined;
  return {
    theme: 'color' as const,
    layout: 'single' as const,
    documentTitle: `${SHEET_16.chip}. ${zag}`,
    head: { ...SHEET_16.head, author: p.teacher || SHEET_16.uchitel },
    runner: SHEET_16.runner,
    title: one?.title ?? title(null, vid === 'uchitel'),
    recap: null,
    blocks: one?.blocks ?? [],
    ...(vid === 'uchitel' ? {} : { fields: { date: dataNaListe(p.date) } }),
    ...(one === undefined ? { variants } : {}),
    withAnswerLine: false,
    extraItems: [] as string[],
    foot: SHEET_16.foot,
  };
}
