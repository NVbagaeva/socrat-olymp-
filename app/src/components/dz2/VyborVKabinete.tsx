'use client';

/**
 * Выбор для домашки, не выходя из кабинета: слева — разделы банка и
 * «Собрать вариант», справа — страница раздела во фрейме, без шапки и
 * меню сайта (lib/dz2/vKabinete.ts). Кнопки «В домашку» во фрейме кладут
 * в ту же корзину (localStorage): мастер видит её сразу.
 */

import { useState } from 'react';
import { clsx } from 'clsx';
import { DZ2 } from '@/content/dz2';
import { OPORNYE } from '@/content/opornye';
import { taskBase, taskHasPage, tasksOf } from '@/content/tasks';
import { dz2Razdel } from '@/lib/dz2/config';
import { useKorzina } from '@/lib/dz2/korzina';
import { href, VARIANT } from '@/lib/paths';

const t = DZ2.vyborVKabinete;

export type RezhimVybora = 'zadaniya' | 'variant';

export function VyborVKabinete({ rezhim, onGotovo }: { rezhim: RezhimVybora; onGotovo: () => void }) {
  const k = useKorzina();
  const razdely = tasksOf('profile').filter(
    (x) => taskHasPage(x) && x.hranenie !== undefined && dz2Razdel(x.hranenie),
  );
  const variantSrc = href(VARIANT);
  const [src, setSrc] = useState(
    rezhim === 'variant' || razdely[0] === undefined ? variantSrc : href(taskBase(razdely[0]), OPORNYE.tail),
  );

  return (
    <section className="dz2-vk" aria-label={t.zagolovok}>
      <div className="dz2-vk__verh">
        <p className="dz2-vk__podskazka">{t.podskazka}</p>
        <button type="button" className="btn btn--primary btn--sm" onClick={onGotovo}>
          {k.elementy.length > 0 ? t.gotovo(k.elementy.length) : t.zakryt}
        </button>
      </div>
      <div className="dz2-vk__telo">
        <nav className="dz2-vk__spisok" aria-label={t.razdely}>
          <button
            type="button"
            className={clsx('dz2-vk__punkt', 'dz2-vk__punkt--variant', src === variantSrc && 'is-active')}
            onClick={() => setSrc(variantSrc)}
          >
            {t.variant}
          </button>
          <p className="dz2-vk__gruppa">{t.razdely}</p>
          {razdely.map((x) => {
            const s = href(taskBase(x), OPORNYE.tail);
            return (
              <button
                key={x.slug}
                type="button"
                className={clsx('dz2-vk__punkt', src.startsWith(href(taskBase(x))) && 'is-active')}
                onClick={() => setSrc(s)}
              >
                <span className="dz2-vk__nomer">{x.no}</span>
                {x.name}
              </button>
            );
          })}
        </nav>
        <iframe key={src} className="dz2-vk__frame" src={src} title={t.frame} />
      </div>
    </section>
  );
}
