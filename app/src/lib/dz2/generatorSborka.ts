'use client';

/**
 * Задачи элемента «лист генератора» при выдаче (components/dz2/Vydacha.tsx):
 * лист пересобирается из spec тем же движком, что у вкладки «Генератор»
 * (реестр доски lab/bank/istochniki.ts — те же данные сборки). Один вариант
 * для всех — тот же лист; «каждому свой вариант» — варианты по кругу;
 * «индивидуальные числа» — свой seed у каждого ученика, состав тот же.
 */

import { istochnik } from '@/lab/bank/istochniki';
import {
  idIstochnika,
  seedUchenika,
  specIzElementa,
  variantUchenika,
  zadachiIzSpec,
} from './generator';
import { vybrannye, type ElementKorziny, type ZadachaDz, type ZadachiElementa } from './model';

export async function zadachiGeneratora(
  e: ElementKorziny,
  o: { individual: boolean; poluchateli: readonly string[]; seed: string; pauza?: () => Promise<void> },
): Promise<ZadachiElementa> {
  const spec = specIzElementa(e);
  if (spec === null) throw new Error('spec');
  const ist = await istochnik(idIstochnika(spec.generator));
  const vybrany = e.vybrany;
  if (!o.individual && spec.variantLista > 0) {
    /* Тот же лист, что видел учитель; не собрался — задачи из корзины. */
    const obshchie = await zadachiIzSpec(ist, spec, { nomer: spec.variantLista, ...(vybrany === undefined ? {} : { vybrany }) })
      .catch(() => (e.tasks === undefined ? Promise.reject(new Error('pusto')) : vybrannye(e)));
    return { obshchie };
  }
  const po: Record<string, ZadachaDz[]> = {};
  for (const [i, s] of o.poluchateli.entries()) {
    await o.pauza?.();
    po[s] = await zadachiIzSpec(ist, spec, {
      nomer: variantUchenika(spec, i),
      ...(o.individual ? { seed: seedUchenika(`${spec.seed}|${o.seed}`, s) } : {}),
      ...(vybrany === undefined ? {} : { vybrany }),
    });
  }
  return { poUchenikam: po };
}
