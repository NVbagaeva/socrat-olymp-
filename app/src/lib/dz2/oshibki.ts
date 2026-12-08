/**
 * «Работа над ошибками» после ДЗ (docs/kabinet-dz2.md): какие задачи ДЗ
 * разбирать и откуда брать похожие. Чистые функции, без браузера:
 * проверяет scripts/check-dz2.mjs.
 *
 * Порядок для ученика — сначала понять ошибку (подсказки-вопросы раздела,
 * dz2_voprosy), потом закрепить: похожие задачи того же типа с другими
 * числами. Похожие собирает браузер тем же адаптером раздела, что и
 * тренажёр ДЗ (lib/dz2/sborka.ts), — тип задачи ДЗ и есть прототип
 * адаптера.
 */

import type { DomashkaUchenika, ElementUchenika, ZadachaUchenika } from './uchenik';

/** Сколько похожих задач на одну ошибку. */
export const POHOZHIH_NA_OSHIBKU = 2;

/** Элементы, задачи которых собраны адаптерами разделов. */
const S_ADAPTEROM: ReadonlySet<ElementUchenika['kind']> = new Set(['trenazher', 'opornye']);

export interface Oshibka {
  element: ElementUchenika;
  zadacha: ZadachaUchenika;
  /**
   * Номер раздела для адаптера (номер хранения, как в sborka.ts). У
   * задачи базы — номер задания базы: похожие берутся из банка базы.
   */
  razdel: number;
  /** Задача базовой математики (lib/dz2/baza.ts). */
  baza?: true;
  /** Прототип адаптера для похожих; null — похожих не будет. */
  prototip: string | null;
}

/** Задача ДЗ из варианта: «v{вариант}.{номер ЕГЭ}:{id}». */
const IZ_VARIANTA = /^v\d+\.(\d+):/;

/**
 * Ошибки ДЗ: задачи с неверным или показанным ответом, по порядку ДЗ.
 * Контрольная — без разбора ошибок, как и в базе (dz2_voprosy).
 */
export function oshibkiDz(dz: DomashkaUchenika): Oshibka[] {
  if (dz.kontrol) return [];
  const out: Oshibka[] = [];
  for (const element of [...dz.items].sort((a, b) => a.position - b.position)) {
    const baza = element.uroven === 'base';
    if (!S_ADAPTEROM.has(element.kind) || (element.task_no === null && !baza)) continue;
    for (const zadacha of [...(element.tasks ?? [])].sort((a, b) => a.position - b.position)) {
      if (zadacha.state !== 'wrong' && zadacha.state !== 'revealed') continue;
      const ist = baza ? istochnikBazy(element, zadacha) : istochnik(element, zadacha);
      if (ist !== null) out.push({ element, zadacha, ...ist });
    }
  }
  return out;
}

/**
 * Откуда брать похожие. Тренажёр: тип задачи — прототип адаптера раздела
 * элемента. Задача варианта: раздел — из ссылки (номер ЕГЭ = номер
 * адаптера в «Собрать вариант»). Остальные задачи опорных собраны своими
 * генераторами блоков — похожих для них нет, остаётся разбор подсказками.
 */
function istochnik(
  e: ElementUchenika,
  z: ZadachaUchenika,
): { razdel: number; prototip: string | null } {
  const v = IZ_VARIANTA.exec(z.task_ref);
  if (v !== null) return { razdel: Number(v[1]), prototip: z.kind };
  if (e.kind === 'trenazher') return { razdel: e.task_no as number, prototip: z.kind };
  return { razdel: e.task_no as number, prototip: null };
}

/**
 * Задача базы: тренажёр — задание элемента (baza_no), вариант — номер
 * из ссылки «v{вариант}.{номер}:…». Тип задачи — прототип банка базы,
 * похожие есть у каждой. null — номер задания не найден.
 */
function istochnikBazy(
  e: ElementUchenika,
  z: ZadachaUchenika,
): { razdel: number; prototip: string; baza: true } | null {
  const v = IZ_VARIANTA.exec(z.task_ref);
  const no = v !== null ? Number(v[1]) : (e.baza_no ?? null);
  return no === null ? null : { razdel: no, prototip: z.kind, baza: true };
}

/** Соль похожей задачи: та же после перезагрузки, у разных ошибок разная. */
export function solPohozhey(dzId: string, o: Oshibka, k: number): string {
  return `oshibki|${dzId}|${o.zadacha.id}|${k}`;
}

/** Id задач ДЗ — чтобы похожая не совпала ни с одной из них. */
export function zadachiDz(dz: DomashkaUchenika): Set<string> {
  const out = new Set<string>();
  for (const e of dz.items) {
    for (const z of e.tasks ?? []) {
      const v = IZ_VARIANTA.exec(z.task_ref);
      out.add(v === null ? z.task_ref : z.task_ref.slice(v[0].length));
    }
  }
  return out;
}
