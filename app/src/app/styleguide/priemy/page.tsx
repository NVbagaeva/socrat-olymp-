import type { Metadata } from 'next';
import { FinalCta } from '@/components/landing/priemy/FinalCta';
import { Kruzhki } from '@/components/landing/priemy/Kruzhki';
import { LipkayaKnopka } from '@/components/landing/priemy/LipkayaKnopka';
import { VoprosyGlavnoy } from '@/components/landing/priemy/VoprosyGlavnoy';
import type { Rezultat } from '@/content/rezultaty';
import './priemy-demo.css';

/* Служебная страница разбора конкурента (docs/konkurent-el-ed.md):
   приёмы «уровня 1» в стиле сайта — посмотреть до того, как ставить на
   главную. Не боевая страница, не индексируется.

   ОБРАЗЦЫ ниже — условные имена и баллы, только чтобы увидеть вёрстку.
   На боевые страницы идёт content/rezultaty.ts — там лишь настоящие
   ученики с согласием; пока он пуст, блоки не выводятся. */
export const metadata: Metadata = {
  title: 'Будет на ЕГЭ — приёмы из разбора конкурента',
  robots: { index: false, follow: false },
};

const OBRAZEC: readonly Rezultat[] = [
  { imya: 'Образец А.', ball: 92, god: 2026, soglasie: true },
  { imya: 'Образец Б.', ball: 84, god: 2026, soglasie: true },
  { imya: 'Образец В.', ball: 78, god: 2026, soglasie: true },
  { imya: 'Образец Г.', ball: 5, uroven: 'baza', god: 2026, soglasie: true },
  { imya: 'Образец Д.', ball: 88, god: 2025, soglasie: true },
  { imya: 'Образец Е.', ball: 72, god: 2025, soglasie: true },
  { imya: 'Образец Ж.', ball: 96, god: 2025, soglasie: true },
  { imya: 'Образец З.', ball: 80, god: 2025, soglasie: true },
];

export default function Page() {
  return (
    <main className="prd">
      <header className="prd-vvod wrap">
        <p className="prd-metka">Служебная страница · разбор конкурента</p>
        <h1>Приёмы уровня 1 в стиле сайта</h1>
        <p>
          Всё ниже собрано из готовых компонентов сайта и токенов дизайн-системы. Переключатель темы
          в шапке не нужен: откройте страницу с <code>?tema=dark</code>. На телефоне (уже 768 px)
          прокрутите вниз — снизу выедет кнопка «Начать бесплатно».
        </p>
        <p className="prd-preduprezhdenie">
          Имена и баллы в кружках — <b>образец вёрстки</b>, не ученики. На сайт идут только данные
          из <code>content/rezultaty.ts</code>.
        </p>
      </header>

      <section className="prd-blok wrap">
        <h2 className="prd-h">Гипотеза B · вариант 1 — «стопка» у кнопки</h2>
        <Kruzhki
          spisok={OBRAZEC}
          vid="stopka"
          zagolovok={`${OBRAZEC.length} учеников разрешили показать результат`}
        />
      </section>

      <section className="prd-blok wrap">
        <h2 className="prd-h">Гипотеза B · вариант 2 — «россыпь» с наклейкой балла</h2>
        <Kruzhki spisok={OBRAZEC} vid="rossyp" zagolovok="Сдали с «Будет на ЕГЭ»" />
      </section>

      <section className="prd-blok wrap">
        <h2 className="prd-h">Гипотеза B · вариант 3 — баллы вместо лиц</h2>
        <Kruzhki spisok={OBRAZEC} vid="bally" zagolovok="Баллы учеников" />
      </section>

      <h2 className="prd-h wrap">Вопросы и ответы на главной (тексты — с /tarify/)</h2>
      <VoprosyGlavnoy />

      <h2 className="prd-h wrap">Финальный призыв (со «стопкой» и без)</h2>
      <FinalCta dokazatelstvo={<Kruzhki spisok={OBRAZEC} vid="stopka" maks={4} />} />
      <FinalCta id="pr-final-z2" />

      <div className="prd-niz" />
      <LipkayaKnopka nablyudat={['.prd-vvod', '.pr-final', 'footer']} />
    </main>
  );
}
