import { clsx } from 'clsx';
import Link from 'next/link';
import { SITE_URL } from '@/lib/og';

export interface Crumb {
  label: string;
  /**
   * Тот же пункт с формулами, набранными KaTeX (готовая вёрстка).
   * Задан — показывается он, а label остаётся ключом и текстом.
   */
  labelHtml?: string;
  /**
   * Полное название пункта для поиска (BreadcrumbList), когда на экране
   * короткое: «№6» на экране, «Задание 6. Уравнения» в разметке.
   */
  poisk?: string;
  /** Без адреса пункт считается текущим: он последний и не ссылка. */
  href?: string;
}

export interface BreadcrumbsProps {
  items: Crumb[];
  /** Название цепочки для скринридера. */
  label?: string;
  className?: string;
}

/**
 * Хлебные крошки. Последний пункт — текущая страница: не ссылка
 * и помечен aria-current, иначе скринридер объявит её как переход.
 *
 * Разделитель рисуется через ::before у пункта, а не текстом: символ
 * в разметке скринридер прочитал бы вслух.
 */
/**
 * Те же крошки для поиска (schema.org BreadcrumbList): у пунктов со
 * ссылкой — полный адрес, у последнего (текущая страница) адреса нет —
 * так рекомендует Google, Яндекс берёт так же. «<» экранируется: строка
 * не закроет <script> раньше времени.
 */
function krohkiJsonLd(items: Crumb[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.poisk ?? item.label,
      ...(item.href !== undefined && i < items.length - 1
        ? { item: item.href.startsWith('http') ? item.href : `${SITE_URL}${item.href}` }
        : {}),
    })),
  }).replace(/</g, '\\u003c');
}

export function Breadcrumbs({ items, label = 'Вы здесь', className }: BreadcrumbsProps) {
  return (
    <nav className={clsx('crumbs', className)} aria-label={label}>
      {items.length > 1 ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: krohkiJsonLd(items) }}
        />
      ) : null}
      <ol className="crumbs__list">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li className="crumbs__item" key={`${item.label}-${index}`}>
              {item.href !== undefined && !last ? (
                <Link href={item.href}>
                  {item.labelHtml === undefined ? (
                    item.label
                  ) : (
                    <span dangerouslySetInnerHTML={{ __html: item.labelHtml }} />
                  )}
                </Link>
              ) : item.labelHtml === undefined ? (
                <span aria-current="page">{item.label}</span>
              ) : (
                <span aria-current="page" dangerouslySetInnerHTML={{ __html: item.labelHtml }} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
