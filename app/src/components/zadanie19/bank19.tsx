import { GLAVY_19 } from '@/content/teoriya19';
import { BLOKI_19 } from '@/content/zadanie19';
import { typesetKrupno } from '@/lib/tex';
import { zadaniyaView } from './Bloki19';
import type { Zadanie19Bank } from './Trenazher19Klient';

/**
 * Банк тренажёра №19: задания открытых глав с условием, подсказкой и
 * решением. Собирается в браузере (Trenazher19Lazy грузит модуль после
 * открытия вкладки): набранный на сервере банк весил в странице 9 МБ.
 */
export function sobratBank19(): Zadanie19Bank[] {
  return GLAVY_19.filter((g) => g.metod !== undefined && g.zadachi.length > 0).flatMap((g) =>
    zadaniyaView(g.zadachi, g.podmetody).map((v, i) => ({
      ...v,
      metod: g.metod!,
      metodTitle: `${BLOKI_19.metod(g.metod!)}. ${g.title}`,
      uslovieHtml: typesetKrupno(g.zadachi[i]!.uslovie),
    })),
  );
}
