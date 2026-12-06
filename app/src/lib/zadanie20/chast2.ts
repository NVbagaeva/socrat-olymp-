/**
 * Задача а-б-в раздела → задача части 2 онлайн-варианта (Chast2Zadacha):
 * та же карточка, что во второй части вариантов, — поля ответа по
 * пунктам, сверка, решение и критерии с самооценкой.
 */

import type { Etap20, Zadacha20 } from '@/content/teoriya20/tipy';
import type { Pole } from '@/lib/chast2/sravnenie';
import type { Chast2Zadacha, Etap } from '@/lib/povyshennye/chast2/types';

function pole(p: Zadacha20['punkty'][number]): Pole | null {
  const o = p.otvet;
  if (o.vid === 'danet') return { vid: 'danet', verno: o.da };
  if (o.vid === 'chislo')
    return { vid: 'chislo', verno: o.q === undefined ? String(o.p) : `${o.p}/${o.q}` };
  return null;
}

function etapy(bukva: string, list: readonly Etap20[]): Etap[] {
  return list.map((e, i) => ({
    title: i === 0 ? `${bukva}) ${e.title ?? ''}`.trim() : (e.title ?? ''),
    lines: [...e.lines, ...(e.tex ?? []).map((t) => `$\\displaystyle ${t}$`)],
    ...(e.spisok === undefined ? {} : { spisok: [...e.spisok] }),
    ...(e.posle === undefined ? {} : { posle: [...e.posle] }),
  }));
}

export function vChast2(z: Zadacha20): Chast2Zadacha {
  return {
    no: 20,
    shablon: z.id,
    uslovie: [z.uslovie, ...z.punkty.map((p) => `${p.bukva}) ${p.vopros}`)].join('\n'),
    risunok: null,
    punkty: z.punkty.map((p) => ({
      bukva: p.bukva,
      pole: pole(p),
      ...(p.otvet.vid === 'nabor' ? { podpis: 'Ответ — список: запиши его в решении' } : {}),
    })),
    otvet: z.punkty.map((p) => `${p.bukva}) ${p.otvetTekst}`).join('; '),
    reshenie: [
      ...(z.zagotovka === undefined ? [] : etapy('', z.zagotovka.zapis)),
      ...z.punkty.flatMap((p) => etapy(p.bukva, p.zapis)),
    ],
    razbor: [],
    kontrol: {},
  };
}
