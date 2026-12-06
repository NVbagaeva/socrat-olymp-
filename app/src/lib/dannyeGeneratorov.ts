import { navykiZadaniya } from '@/components/tasks/veroyatnost/metody';
import { syuzhetyPrototipov } from '@/components/tasks/veroyatnost/navyki';
import { vkladkaBazy } from '@/content/baza/razdely';
import { taskBase, tasksOf } from '@/content/tasks';
import { ZADANIE1 } from '@/content/zadanie1';
import { ZADANIE6 } from '@/content/zadanie6';
import { ZADANIE7 } from '@/content/zadanie7';
import { ZADANIE10 } from '@/content/zadanie10';
import { ZADANIE11 } from '@/content/zadanie11';
import { ZADANIE18 } from '@/content/zadanie18';
import { SOBRANNYE } from '@/content/zadanie18/spisok';
import { GRUPPY_18 } from '@/content/zadanie18/tipy';
import { TIPY_18 } from '@/content/zadanie18/trenazher';
import { VEKTORY } from '@/content/vektory';
import { configBazy } from '@/lib/baza/generatorBazy';
import { razdelBazy } from '@/lib/baza/razdely';
import type { GruppaBazy } from '@/lib/baza/types';
import { indeksBanka } from '@/lib/generator/obshchiy/bankServer';
import type { GenConfig } from '@/lib/generator/obshchiy/types';
import { razdelBase } from '@/lib/paths';
import { dannyeTrenazhera1 } from '@/lib/planimetriya/trenazher/dannye';
import { typeset } from '@/lib/tex';
import { config45 } from '@/lib/veroyatnost/generator45';
import { bank4Pool, bank5Pool } from '@/lib/veroyatnost/pool';
import { config12 } from '@/lib/ves12/generator12';
import { info3 } from '@/lib/zadanie3/gen/info';
import { config6 } from '@/lib/zadanie6/generator6';
import { gruppy6, protoInfo6 } from '@/lib/zadanie6/protoInfo';
import { config7 } from '@/lib/zadanie7/generator7';
import { gruppy7, protoInfo7 } from '@/lib/zadanie7/protoInfo';
import { config10 } from '@/lib/zadanie10/generator10';
import { kartinkiZadach10 } from '@/lib/zadanie10/kartinkiZadach10';
import { gruppy10, protoInfo10 } from '@/lib/zadanie10/protoInfo';
import { dannyeTrenazhera } from '@/lib/zadanie11/trenazher/dannye';
import { config14 } from '@/lib/zadanie14/generator14';
import { config16 } from '@/lib/zadanie16/generator16';
import { bank18 } from '@/lib/zadanie18/trenazher/bank';

/**
 * Данные генераторов, которые собираются на сборке: страницы вкладки
 * «Генератор» и онлайн-доска (src/app/lab/bank/) берут их отсюда,
 * поэтому у доски тот же банк, те же подтипы и прототипы, что у
 * генератора. Ключ — номер хранения (p1…p21) или база (b-<slug>).
 * Всё, что возвращается, сериализуется в JSON.
 */

export const BASE12 = `${razdelBase(12)}/generator`;

export const dannyeGeneratorov = {
  p1: () => {
    const d = dannyeTrenazhera1();
    return { razdely: d.razdely, bank: d.bank, base: `${razdelBase(ZADANIE1.slug)}` };
  },
  p2: () => ({ base: `${razdelBase(VEKTORY.slug)}` }),
  p3: () => ({ razdely: info3(), base: `${razdelBase(3)}` }),
  p4: () => {
    const base = `${razdelBase(4)}`;
    return {
      config: config45(4, base, navykiZadaniya(4), syuzhetyPrototipov(bank4Pool())),
      base,
      zadanie: 4 as const,
    };
  },
  p5: () => {
    const base = `${razdelBase(5)}`;
    return {
      config: config45(5, base, navykiZadaniya(5), syuzhetyPrototipov(bank5Pool())),
      base,
      zadanie: 5 as const,
    };
  },
  p6: () => {
    const base = `${razdelBase(ZADANIE6.slug)}`;
    return { config: config6(base, protoInfo6(), gruppy6(), indeksBanka('data/zadanie6')), base };
  },
  p7: () => {
    const base = `${razdelBase(ZADANIE7.slug)}`;
    return { config: config7(base, protoInfo7(), gruppy7(), indeksBanka('data/zadanie7')), base };
  },
  p8: () => ({ base: `${razdelBase(8)}` }),
  p9: () => ({ base: `${razdelBase(9)}` }),
  p10: () => {
    const base = `${razdelBase(ZADANIE10.slug)}`;
    return {
      config: config10(base, protoInfo10(), gruppy10(), indeksBanka('data/zadanie10')),
      base,
      ill: kartinkiZadach10(),
    };
  },
  p11: () => {
    const d = dannyeTrenazhera();
    return { razdely: d.razdely, bank: d.bank, base: `${razdelBase(ZADANIE11.slug)}` };
  },
  p12: () => ({ config: config12(BASE12), base: BASE12, ekran: `${BASE12}/?` }),
  p13: () => ({}),
  p14: () => ({ config: config14() }),
  p16: () => ({ config: config16() }),
  p18: () => ({
    temy: GRUPPY_18.map((g) => ({ id: g.id, title: g.title })),
    tipy: TIPY_18.map((t) => {
      const s = SOBRANNYE.find((x) => x.id === t.skhema);
      return {
        id: t.id,
        nazvanie: t.nazvanie,
        uroven: t.uroven,
        tema: s?.gruppa ?? '',
        skhemaNo: s?.no ?? 0,
      };
    }),
    bank: bank18(typeset),
    base: `${razdelBase(ZADANIE18.slug)}`,
  }),
  p20: () => ({ base: `${razdelBase(20)}` }),
  p21: () => ({ base: `${razdelBase(21)}` }),
};

export type IdProfilya = keyof typeof dannyeGeneratorov;
export type DannyeGeneratora<K extends IdProfilya> = ReturnType<(typeof dannyeGeneratorov)[K]>;

/** Генератор базы: тот же набор, что у вкладки «Генератор» раздела. */
export function dannyeGeneratoraBazy(
  slug: string,
): { config: GenConfig; base: string; ekran: string } | null {
  const task = tasksOf('base').find((t) => t.slug === slug);
  const razdel = task === undefined ? undefined : razdelBazy(task.slug);
  if (task === undefined || razdel?.prototipy === undefined) return null;
  const base = taskBase(task);
  const ekran = `${base}/${vkladkaBazy('generator').tail}`;
  return { config: configBazy(task, razdel, ekran), base, ekran };
}

/** Знаки групп базы (как у вкладки «Генератор»). */
export function znakiBazy(slug: string): Record<string, { html: string; ton: GruppaBazy['ton'] }> {
  const razdel = razdelBazy(slug);
  return Object.fromEntries(
    (razdel?.gruppy ?? []).map((g) => [g.id, { html: typeset(`$${g.znak}$`), ton: g.ton }]),
  );
}

/** Все разделы базы, у которых есть генератор. */
export function slugiBazySGeneratorom(): string[] {
  return tasksOf('base')
    .filter((t) => razdelBazy(t.slug)?.prototipy !== undefined)
    .map((t) => t.slug);
}
