import type { Metadata } from 'next';
import { AppShell } from '@/components/layout/AppShell';
import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import '@/components/seo/seo-tekst.css';
import { POD_BANKOM, ZADANIYA_SEO } from '@/content/seo/zadaniya';
import { taskHref, tasksOf, tasksPage } from '@/content/tasks';
import { SITE_URL } from '@/lib/og';
import { TaskBank } from './TaskBank';
import './zadaniya.css';

export const metadata: Metadata = {
  title: ZADANIYA_SEO.title,
  description: ZADANIYA_SEO.description,
};

/**
 * Разметка для поиска (schema.org): страница-каталог со списком открытых
 * заданий и хлебные крошки. Сетка заданий рисуется в браузере (TaskBank),
 * а список для поисковика лежит в HTML здесь. Задания и адреса — из
 * content/tasks.ts, как и в сетке.
 */
function bankJsonLd(): string {
  const otkrytye = tasksOf('profile').filter((t) => t.status === 'ready');
  const url = `${SITE_URL}${tasksPage.href}`;
  return JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: ZADANIYA_SEO.title,
      description: ZADANIYA_SEO.description,
      url,
      inLanguage: 'ru',
      author: { '@id': `${SITE_URL}/about/#person` },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: otkrytye.length,
        itemListElement: otkrytye.map((t, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `Задание ${Number(t.no)}. ${t.name}`,
          url: `${SITE_URL}${taskHref(t)}`,
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: tasksPage.eyebrow },
      ],
    },
  ]).replace(/</g, '\\u003c');
}

/**
 * Банк заданий. Каждая карточка — ссылка на страницу раздела; №12
 * открывается так же, как остальные, без промежуточного окна.
 */
export default function TasksPage() {
  return (
    /* Поиск в шапке выключен: на этой странице фильтрует свой. */
    <AppShell active="tasks">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: bankJsonLd() }} />
      {/* Шапка, поиск и сетка живут в клиентской части: фильтрация
          идёт в браузере, серверу тут делать нечего. */}
      <TaskBank>
        {/* Текст для поиска — серверный, в HTML без JS (content/seo/zadaniya.ts). */}
        <SeoTekstBlok tekst={POD_BANKOM} kratko id="bank-seo" />
      </TaskBank>
    </AppShell>
  );
}
