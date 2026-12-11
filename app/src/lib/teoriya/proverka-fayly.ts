/**
 * Блоки «Проверь себя» без лишнего в HTML. В страницу уходит только
 * первый экземпляр каждой задачи (числа теории); остальные — «Ещё такое
 * же» — лежат файлом /dannye/proverka/<id>.json и качаются по первому
 * нажатию (components/teoriya/ProverSebya). Десять экземпляров с
 * закрытыми откликами на каждый вариант весили в теории базы №17 8 МБ.
 */

import { NABORY_PROVERKI_BAZY } from '../baza/proverka-teorii';
import { NABORY_PROVERKI_6 } from '../zadanie6/proverka';
import { NABORY_PROVERKI, type ShablonProverki } from './proverka-edinic';
import type { ZadachaKlient } from './proverka-seal';
import { zadachiIzShablonov } from './proverka-server';
import { adresFaylaProverki } from './proverka-adres';

const ISTOCHNIKI = {
  baza: NABORY_PROVERKI_BAZY,
  z6: NABORY_PROVERKI_6,
  edinicy: NABORY_PROVERKI,
} as const satisfies Record<string, Record<string, readonly ShablonProverki[]>>;

export type IstochnikProverki = keyof typeof ISTOCHNIKI;

function shablony(istochnik: IstochnikProverki, nabor: string): readonly ShablonProverki[] {
  const s = (ISTOCHNIKI[istochnik] as Record<string, readonly ShablonProverki[]>)[nabor];
  if (s === undefined) throw new Error(`«Проверь себя»: нет набора ${istochnik}/${nabor}`);
  return s;
}

/** Все файлы для generateStaticParams: «baza-<набор>», «z6-<набор>», … */
export function vseFaylyProverki(): string[] {
  return Object.entries(ISTOCHNIKI).flatMap(([ist, nabory]) =>
    Object.keys(nabory).map((nabor) => `${ist}-${nabor}`),
  );
}

/** Полный набор задач файла; null — такого файла нет. */
export function zadachiFaylaProverki(id: string): ZadachaKlient[] | null {
  const i = id.indexOf('-');
  const ist = id.slice(0, i) as IstochnikProverki;
  const nabor = id.slice(i + 1);
  if (!(ist in ISTOCHNIKI)) return null;
  const s = (ISTOCHNIKI[ist] as Record<string, readonly ShablonProverki[]>)[nabor];
  return s === undefined ? null : zadachiIzShablonov(s);
}

/** Пропсы ProverSebya для страницы: первые экземпляры и адрес остальных. */
export function proverkaDlyaStranicy(
  istochnik: IstochnikProverki,
  nabor: string,
): { zadachi: ZadachaKlient[]; dozagruzka: string } {
  return {
    zadachi: zadachiIzShablonov(shablony(istochnik, nabor)).map((z) => ({
      ...z,
      ekzemplyary: z.ekzemplyary.slice(0, 1),
    })),
    dozagruzka: adresFaylaProverki(`${istochnik}-${nabor}`),
  };
}
