import type { Metadata } from 'next';
import { ProverkaTeorii } from '@/components/kartochki/ProverkaTeorii';
import { TeoriyaShell, telaRazdelov4 } from '@/components/tasks/veroyatnost/teoriya';
import { kolodaNomera } from '@/content/kartochki';
import { RAZDELY_4 } from '@/content/veroyatnost-teoriya';
import { veroyatnostTitle, vkladka } from '@/content/veroyatnost';
import { razdelBase } from '@/lib/paths';
import '@/components/tasks/teoriya/teoriya-steklo.css';
import { metaRazdela } from '@/lib/seoOpisanie';

export const metadata: Metadata = metaRazdela(veroyatnostTitle('4', vkladka('4', 'teoriya')));

/**
 * Вкладка «Теория» задания №4.
 *
 * Разделы идут подряд на одной странице, содержание — рядом.
 * Написаны «Виды событий», «Как изображать события» и «Классическая
 * вероятность»; «Противоположное событие» стоит в содержании и честно
 * говорит, что материал готовится: придуманного здесь нет. Раздел
 * «Координатная прямая» уехал в теорию задания №5 — там его метод.
 *
 * Ниже — пять глав ключевых методов (GlavaMetoda4): к ним ведут
 * карточки вкладки «Ключевые методы решения», из них — тренажёр и
 * опорные задачи метода.
 *
 * Над теорией — «Проверить теорию»: карточки по теории №4
 * (content/kartochki/04-veroyatnost.ts); их «Повторить теорию» ведёт
 * к блокам этой страницы.
 *
 * Страница серверная: формулы набираются KaTeX на сборке, а верные
 * ответы самопроверки закрываются отпечатком и вниз не уезжают.
 */
export default function Teoriya4Tab() {
  return (
    <>
      <ProverkaTeorii
        task={4}
        href={`${razdelBase(4)}/kartochki/`}
        ids={kolodaNomera(4).kartochki.map((k) => k.id)}
      />
      {/* «Стеклянная сцена»: общий слой рамок теории (teoriya-steklo.css),
          содержание и разметка разделов не меняются. */}
      <div className="teor-steklo z45-teoriya">
        <TeoriyaShell
          taskNo={4}
          vkladka={vkladka('4', 'teoriya')}
          razdely={RAZDELY_4}
          tela={telaRazdelov4}
        />
      </div>
    </>
  );
}
