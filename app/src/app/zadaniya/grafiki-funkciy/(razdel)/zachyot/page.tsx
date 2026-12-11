import type { Metadata } from 'next';
import { nomerRazdela } from '@/content/struktura';
import { Suspense } from 'react';
import { ZachyotSetup } from '@/components/tasks/ves12/ZachyotSetup';
import { vesRazdel, zachyotText } from '@/content/ves12';
import { ves12Catalog } from '@/lib/ves12/catalog';
import '@/lib/graph/graph.css';
import '../../../grafiki-funkciy/[type]/configurator.css';
import '@/components/tasks/ves12/ves12.css';
import '@/components/tasks/ves12/zachyot-setup.css';

export const metadata: Metadata = {
  title: `${zachyotText.pageTitle} — Будет на ЕГЭ`,
  /* Лид экрана короткий («Контроль по всем типам функций…»): для выдачи
     к нему — что это за работа и для кого. */
  description: `Зачётная работа по заданию №${nomerRazdela('grafiki-funkciy')} ЕГЭ — графики всех типов функций. ${zachyotText.lead} Учитель выдаёт работу ссылкой и видит результаты класса.`,
};

/**
 * Вкладка «Зачётная работа» №12 — контроль по всем типам функций:
 * экран учителя. Оформление «Стеклянной сцены» — обёрткой z12-zachyot
 * (components/tasks/zadanie12/zadanie12.css): тот же экран у
 * «Генератора» не меняется. Шапка и лента — в layout раздела. Каталог типов и
 * прототипов собирается на сборке; задачи — в браузере, по коду работы.
 */
export default function ZachyotPage() {
  return (
    <div className="z12-zachyot">
      <p className="zachyot-lead">{vesRazdel.zachyot.lead}</p>
      {/* Настройки — в адресе страницы (useSearchParams): без границы
          ожидания статический экспорт страницу не собирает. */}
      <Suspense fallback={null}>
        <ZachyotSetup catalog={ves12Catalog()} />
      </Suspense>
    </div>
  );
}
