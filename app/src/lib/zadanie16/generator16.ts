/**
 * Генератор листов задания №16 «Неравенства» на общем генераторе
 * (components/generator/), устроен как у №14.
 *
 * Темы — группы глав, подтипы — главы теории. Задачи — из самих глав
 * (content/teoriya16.ts): задания тренировочных работ и их варианты с
 * другими числами (источник «bank», у учителя — разбор или ответ)
 * и опорные задачи (источник «new», у учителя — полное решение по
 * единой схеме с прямыми). Задача позиции «глава + номер» — функция
 * ключа, варианта и seed: замена одной задачи не трогает остальные.
 * Лист ученика и лист учителя — из одного набора.
 *
 * Адрес набора — тот же у экрана генератора и листов печати:
 * s (состав), src, v, seed, z (замены), k (вид работы), sv (свой
 * заголовок), d (дата), t (учитель), th (рамки «Запомни»), ex (образцы).
 */

import {
  GENERATOR16_PRESETS,
  GENERATOR16_SOURCES,
  GENERATOR16_TEXTS,
  GRUPPY_16,
  SHEET_16,
} from '@/content/generator16';
import { GEN_UI } from '@/content/generatorUi';
import { razbor16 } from '@/content/razbory16';
import { GLAVY_16, type Opornaya16, type Razbor16 } from '@/content/teoriya16';
import { varianty16 } from '@/content/varianty16';
import { ZADANIE16 } from '@/content/zadanie16';
import { katex } from '@/lib/graph/katex';
import {
  razobratSostav,
  slotySostava,
  sostavIzSlotov,
  sostavStroka,
} from '@/lib/generator/obshchiy/klyuchi';
import { defaultExtras, vidRabotyIz, vidRabotyText } from '@/lib/generator/obshchiy/state';
import type {
  GenConfig,
  GenEngine,
  GenExtras,
  GenState,
  GenTask,
  SourceId,
} from '@/lib/generator/obshchiy/types';
import { razdelBase } from '@/lib/paths';
import { zerno } from '@/lib/vychisleniya/rng';
import { typeset, typesetKrupno } from '../tex';
import { obrazecKratkoHtml16, otvetStrokaHtml16, reshenieOpornoyChasti16 } from './reshenieHtml';

export const BASE_16 = razdelBase(ZADANIE16.slug);

const VIDY = GEN_UI.vidyRaboty as Record<string, string>;

/* ── Пулы задач ─────────────────────────────────────────────────── */

/** Задача генератора: условие и ответ; у опорной — её полное решение. */
export interface Zadacha16 {
  id: string;
  /** id главы теории — подтип генератора. */
  glava: string;
  uslovie: string;
  otvet: string;
  opornaya?: Opornaya16;
  /** Разбор задания работы (content/razbory16). */
  razbor?: Razbor16;
}

const GLAVY = GLAVY_16.filter((g) => !g.skoro);

const RABOTY: Zadacha16[] = GLAVY.flatMap((g) =>
  g.raboty.flatMap((r) =>
    r.zadaniya.flatMap((z) => {
      const razbor = razbor16(z.id);
      return [
        {
          id: z.id,
          glava: g.id,
          uslovie: z.uslovie,
          otvet: z.otvet,
          ...(razbor === undefined ? {} : { razbor }),
        },
        /* Варианты с другими числами (content/varianty16): у учителя — ответ. */
        ...varianty16(z.id).map((v, k) => ({
          id: `${z.id}-v${k + 1}`,
          glava: g.id,
          uslovie: v.uslovie,
          otvet: v.otvet,
        })),
      ];
    }),
  ),
);

const OPORNYE: Zadacha16[] = GLAVY.flatMap((g) =>
  g.opornye.map((o) => ({
    id: o.id,
    glava: g.id,
    uslovie: o.uslovie,
    otvet: o.otvet,
    opornaya: o,
  })),
);

/** Задачи главы из источника. */
export function pulGlavy(glava: string, src: SourceId): Zadacha16[] {
  const pul = src === 'bank' ? RABOTY : src === 'new' ? OPORNYE : [...RABOTY, ...OPORNYE];
  return pul.filter((z) => z.glava === glava);
}

/** Перестановка пула по seed и главе — своя у каждого набора. */
function peremeshat<T>(xs: readonly T[], seed: string): T[] {
  let s = zerno(seed) >>> 0 || 1;
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export interface Params16 {
  sostav: { id: string; n: number; k: number }[];
  src: SourceId;
  variants: number;
  seed: string;
  zameny: Record<string, number>;
  kind: string | null;
  svoy: string;
  date: string;
  teacher: string;
  theory: boolean;
  examples: 0 | 1 | 2;
}

export interface Poziciya16 {
  pos: string;
  no: number;
  glava: string;
  z: Zadacha16;
}

/** Задачи листа по вариантам. */
export function planLista16(p: Params16): Poziciya16[][] {
  const sloty = slotySostava(p.sostav);
  const out: Poziciya16[][] = [];
  for (let v = 0; v < p.variants; v += 1) {
    const zanyato = new Set<string>();
    const ryad: Poziciya16[] = [];
    sloty.forEach((s, i) => {
      const pul = peremeshat(pulGlavy(s.id, p.src), `${p.seed}|${s.id}`);
      if (pul.length === 0) return;
      const key = `${v + 1}.${s.id}_${s.k}`;
      const zam = p.zameny[key] ?? 0;
      let idx = (s.k * p.variants + v + zam * p.variants * 3) % pul.length;
      for (let t = 0; t < pul.length && zanyato.has((pul[idx] as Zadacha16).id); t += 1) {
        idx = (idx + 1) % pul.length;
      }
      const z = pul[idx] as Zadacha16;
      zanyato.add(z.id);
      ryad.push({ pos: key, no: i + 1, glava: s.id, z });
    });
    out.push(ryad);
  }
  return out;
}

/* ── HTML задачи ────────────────────────────────────────────────── */

export function uslovieHtml16(z: Zadacha16): string {
  return `<p>${typesetKrupno(z.uslovie)}</p>`;
}

export function otvetHtml16(z: Zadacha16): string {
  return katex.renderToString(`x\\in${z.otvet}`, { throwOnError: true });
}

/** Решение для листа учителя — частями, чтобы длинное переносилось по пунктам. */
export function resheniyeHtml16(z: Zadacha16): string[] {
  if (z.opornaya !== undefined) return reshenieOpornoyChasti16(z.opornaya);
  if (z.razbor !== undefined) return reshenieOpornoyChasti16({ ...z.razbor, otvet: z.otvet });
  return [`<p class="z16-list-pometka">${SHEET_16.otvetRaboty}</p>${otvetStrokaHtml16(z.otvet)}`];
}

/** «Запомни» главы — рамка с её вступлением. */
export function zapomniHtml16(glava: string): string {
  const g = GLAVY.find((x) => x.id === glava);
  if (g === undefined || g.lead === undefined) return '';
  return `<div class="gen-recap z16-list-ramka"><b>${SHEET_16.ramka}. ${typeset(g.title)}</b><p>${typeset(g.lead)}</p></div>`;
}

/** Образец: первая опорная задача главы, кратко (полное решение — у учителя). */
export function obrazecHtml16(glava: string): string {
  const o = GLAVY.find((x) => x.id === glava)?.opornye[0];
  if (o === undefined) return '';
  return `<div class="gen-recap z16-list-obrazec"><b>${SHEET_16.obrazec}</b><p>${typesetKrupno(o.uslovie)}</p>${obrazecKratkoHtml16(o)}</div>`;
}

/* ── Конфиг и адрес ─────────────────────────────────────────────── */

export function config16(): GenConfig {
  return {
    id: '16',
    scope: '16',
    slot: `${BASE_16}/generator/`,
    section: GENERATOR16_TEXTS.section,
    sheet: GENERATOR16_TEXTS.sheet,
    topics: GRUPPY_16.map((gr) => ({
      id: gr.id,
      title: gr.title,
      subtypes: gr.glavy.map((id) => {
        const no = GLAVY_16.findIndex((g) => g.id === id) + 1;
        return {
          id,
          code: String(no),
          title: GLAVY_16[no - 1]?.title ?? id,
          level: 1 as const,
          bank: pulGlavy(id, 'mix').length,
        };
      }),
    })),
    levels: [],
    sources: GENERATOR16_SOURCES,
    presets: GENERATOR16_PRESETS,
    limits: { variantsMax: 4 },
    extras: { kinds: Object.entries(VIDY).map(([id, title]) => ({ id, title })) },
  };
}

const GLAVY_ID = new Set<string>(GLAVY.map((g) => g.id));

export function paramsIzSostoyaniya16(state: GenState & { seed: string }): Params16 {
  const e = state.extras;
  return {
    sostav: sostavIzSlotov(state.plan),
    src: state.source,
    variants: state.variants,
    seed: state.seed,
    zameny: state.zameny,
    kind: e.kind,
    svoy: e.svoy ?? '',
    date: e.date,
    teacher: e.teacher,
    theory: e.theory,
    examples: e.examples,
  };
}

export function query16(p: Params16): string {
  const q = new URLSearchParams();
  q.set('s', sostavStroka(p.sostav));
  q.set('src', p.src);
  q.set('v', String(p.variants));
  q.set('seed', p.seed);
  const z = Object.entries(p.zameny)
    .filter(([, n]) => n > 0)
    .map(([k, n]) => `${k}:${n}`)
    .join(',');
  if (z !== '') q.set('z', z);
  if (p.kind !== null) q.set('k', p.kind);
  if (p.svoy !== '') q.set('sv', p.svoy);
  if (p.date !== '') q.set('d', p.date);
  if (p.teacher !== GENERATOR16_TEXTS.sheet.teacher) q.set('t', p.teacher);
  if (p.theory) q.set('th', '1');
  if (p.examples > 0) q.set('ex', String(p.examples));
  return q.toString();
}

export function parseQuery16(q: URLSearchParams): Params16 | null {
  const s = q.get('s');
  const seed = q.get('seed');
  if (s === null || seed === null || seed === '') return null;
  const sostav = slotySostava(razobratSostav(s, true, /[a-z0-9-]+/, (id) => GLAVY_ID.has(id)));
  if (sostav.length === 0) return null;
  const src = q.get('src');
  const zameny: Record<string, number> = {};
  for (const part of (q.get('z') ?? '').split(',')) {
    const m = /^(\d+\.[a-z0-9-]+_\d+):(\d+)$/.exec(part);
    if (m !== null) zameny[m[1] as string] = Number(m[2]);
  }
  const ex = Number(q.get('ex') ?? 0);
  return {
    sostav: sostavIzSlotov(sostav),
    src: src === 'bank' || src === 'new' ? src : 'mix',
    variants: Math.max(1, Math.min(4, Number(q.get('v') ?? 1) || 1)),
    seed,
    zameny,
    kind: q.get('k'),
    svoy: q.get('sv') ?? '',
    date: q.get('d') ?? '',
    teacher: q.get('t') ?? GENERATOR16_TEXTS.sheet.teacher,
    theory: q.get('th') === '1',
    examples: ex === 1 || ex === 2 ? ex : 0,
  };
}

function extrasIzParams(p: Params16, config: GenConfig): GenExtras {
  return {
    ...defaultExtras(config),
    ...vidRabotyIz(
      config,
      p.kind === 'svoy' ? p.svoy : p.kind === null ? '' : (VIDY[p.kind] ?? ''),
    ),
    date: p.date,
    teacher: p.teacher,
    theory: p.theory,
    examples: p.examples,
  };
}

/** Заголовок вида работы для листа: «Самостоятельная работа» или свой. */
export function zagolovok16(p: Params16): string {
  if (p.kind === 'svoy') return p.svoy;
  return p.kind === null ? '' : (VIDY[p.kind] ?? '');
}

/** Перед задачей: «Запомни» и образец — у первой задачи своей главы. */
export function leadPozicii16(p: Params16, ryad: Poziciya16[], i: number): string {
  const poz = ryad[i];
  if (poz === undefined) return '';
  const pervaya = ryad.findIndex((x) => x.glava === poz.glava) === i;
  if (!pervaya) return '';
  return (
    (p.theory ? zapomniHtml16(poz.glava) : '') + (p.examples > 0 ? obrazecHtml16(poz.glava) : '')
  );
}

export function engine16(config: GenConfig): GenEngine {
  return {
    async build(state) {
      const p = paramsIzSostoyaniya16(state);
      return {
        variants: planLista16(p).map((ryad) =>
          ryad.map((poz, i): GenTask => {
            const lead = leadPozicii16(p, ryad, i);
            return {
              pos: poz.pos,
              no: poz.no,
              questionHtml: uslovieHtml16(poz.z),
              answerHtml: otvetHtml16(poz.z),
              solutionHtml: resheniyeHtml16(poz.z).join(''),
              fromBank: false,
              ...(lead === '' ? {} : { lead }),
            };
          }),
        ),
        note: null,
      };
    },
    hrefs(state) {
      const q = query16(paramsIzSostoyaniya16(state));
      return {
        student: `${BASE_16}/pechat/?${q}`,
        teacher: `${BASE_16}/pechat/otvety/?${q}`,
        all: `${BASE_16}/pechat/vse/?${q}`,
        link: `${BASE_16}/generator/?${q}`,
      };
    },
    subtitle(state) {
      return vidRabotyText(config, state.extras) || GENERATOR16_TEXTS.podzagolovok;
    },
    parse(q) {
      const p = parseQuery16(q);
      if (p === null) return null;
      return {
        source: p.src,
        levels: [],
        variants: p.variants,
        plan: slotySostava(p.sostav),
        seed: p.seed,
        zameny: p.zameny,
        extras: extrasIzParams(p, config),
      };
    },
  };
}
