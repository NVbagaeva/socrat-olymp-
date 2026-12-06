import { GLAVY_16 } from '@/content/teoriya16';
import { ZADANIE16 } from '@/content/zadanie16';
import { typeset, typesetKrupno } from '@/lib/tex';
import { YAKOR_16 } from '@/lib/zadanie16/teoriya-yakorya';
import { razbor16 } from '@/content/razbory16';
import { otvetHtml16 } from './Formula16';
import { Trenazher16Klient, type Zadanie16Bank } from './Trenazher16Klient';

const TEORIYA = ZADANIE16.tabs.find((t) => t.id === 'teoriya')?.tail ?? '';

/**
 * Вкладка «Тренажёр» №16: задания тренировочных работ всех открытых глав
 * на общей оболочке сессии. Условия и ответы набираются на сервере;
 * выбор тренировки, проверка и сохранение — в браузере
 * (Trenazher16Klient). Подсказка — вступление главы и ссылка на её теорию;
 * после проверки или показа ответа — разбор решения.
 */
export function Trenazher16({ vkladka, base }: { vkladka: string; base: string }) {
  const bank: Zadanie16Bank[] = GLAVY_16.flatMap((g, i) =>
    g.skoro
      ? []
      : g.raboty.flatMap((r) =>
          r.zadaniya.map((z) => ({
            id: z.id,
            glava: i + 1,
            glavaTitle: `${i + 1}. ${g.title}`,
            uslovieHtml: typesetKrupno(z.uslovie),
            otvet: z.otvet,
            otvetHtml: otvetHtml16(`x\\in${z.otvet}`),
            podskazkaHtml: typeset(g.lead ?? ''),
            teoriyaHref: `${base}/${TEORIYA}#${YAKOR_16.razdel(g.id)}`,
            razbor: razbor16(z.id) !== undefined,
          })),
        ),
  );
  return (
    <>
      <h2 className="t-h2 vtab__title">{vkladka}</h2>
      <Trenazher16Klient base={base} bank={bank} />
    </>
  );
}
