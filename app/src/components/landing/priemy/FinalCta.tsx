import Link from 'next/link';
import { TELEGRAM_HREF, startHref } from '@/content/site';
import type { Level } from '@/lib/level';
import type { ReactNode } from 'react';
import './priemy.css';

/**
 * Последний экран главной: один призыв и запасной путь «спросить».
 * У конкурента в конце — форма заявки; здесь регистрация бесплатна,
 * поэтому вместо формы — кнопка, а вместо телефона — Telegram.
 *
 * Тексты — только то, что уже правда на сайте (content/tarify.ts:
 * «без карты»; бесплатно — теория, первые опорные задачи,
 * тренажёр с дневным лимитом).
 *
 * dokazatelstvo — место под <Kruzhki vid="stopka" …/>: если результатов
 * нет, слот пустой и блок выглядит законченным.
 */
export function FinalCta({
  level = 'profile',
  dokazatelstvo,
  id = 'pr-final-z',
}: {
  level?: Level;
  dokazatelstvo?: ReactNode;
  /** id заголовка — свой у каждой копии на странице. */
  id?: string;
}) {
  return (
    <section className="pr-final" aria-labelledby={id}>
      <div className="wrap">
        <div className="pr-final__karta">
          <h2 id={id} className="pr-final__z">
            Начните с&nbsp;любого задания — <span className="pr-final__akcent">сегодня</span>
          </h2>
          <p className="pr-final__lid">
            Теория, первые опорные задачи и&nbsp;тренажёр с&nbsp;подсказками — бесплатно
            и&nbsp;без&nbsp;карты.
          </p>
          <div className="pr-final__knopki">
            <Link className="btn btn--primary pr-final__start" href={startHref(level)}>
              Начать бесплатно
            </Link>
            <a
              className="pr-final__tg"
              href={TELEGRAM_HREF}
              target="_blank"
              rel="noopener noreferrer"
            >
              Спросить в&nbsp;Telegram
            </a>
          </div>
          {dokazatelstvo ? <div className="pr-final__dok">{dokazatelstvo}</div> : null}
        </div>
      </div>
    </section>
  );
}
