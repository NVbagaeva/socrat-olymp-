'use client';

/**
 * Выбор для домашки, не выходя из кабинета: слева — разделы банка и
 * «Собрать вариант», справа — страница раздела во фрейме, без шапки и
 * меню сайта (lib/dz2/vKabinete.ts). Кнопки «В домашку» во фрейме кладут
 * в ту же корзину (localStorage): мастер видит её сразу.
 */

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { DZ2 } from '@/content/dz2';
import { vkladkaBazy } from '@/content/baza/razdely';
import { OPORNYE } from '@/content/opornye';
import { taskBase, taskHasPage, tasksOf } from '@/content/tasks';
import { DZ2_ON, dz2Razdel } from '@/lib/dz2/config';
import { levelInfo } from '@/lib/level';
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
  /* База: вариант и тренажёр каждого задания (vkladkaBazy). */
  const bazy = DZ2_ON ? tasksOf('base').filter((x) => taskHasPage(x)) : [];
  const variantBazySrc = levelInfo('base').variant;
  const [src, setSrc] = useState(
    rezhim === 'variant' || razdely[0] === undefined ? variantSrc : href(taskBase(razdely[0]), OPORNYE.tail),
  );
  const spisok = useRef<HTMLElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const vybran = useRef(false);

  /* Телефон: разделы — строка с прокруткой вбок (dz2.css). Выбранный пункт
     держим на виду, а после нажатия подводим экран к фрейму с разделом. */
  useEffect(() => {
    const aktiv = spisok.current?.querySelector<HTMLElement>('.is-active');
    aktiv?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (!vybran.current) return;
    if (window.matchMedia('(max-width: 900px)').matches) frame.current?.scrollIntoView({ block: 'start' });
  }, [src]);

  const otkryt = (s: string) => {
    vybran.current = true;
    setSrc(s);
  };

  return (
    <section className="dz2-vk" aria-label={t.zagolovok}>
      <div className="dz2-vk__verh">
        <p className="dz2-vk__podskazka">{t.podskazka}</p>
        <button type="button" className="btn btn--primary btn--sm" onClick={onGotovo}>
          {k.elementy.length > 0 ? t.gotovo(k.elementy.length) : t.zakryt}
        </button>
      </div>
      <div className="dz2-vk__telo">
        <nav ref={spisok} className="dz2-vk__spisok" aria-label={t.razdely}>
          <button
            type="button"
            className={clsx('dz2-vk__punkt', 'dz2-vk__punkt--variant', src === variantSrc && 'is-active')}
            onClick={() => otkryt(variantSrc)}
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
                onClick={() => otkryt(s)}
              >
                <span className="dz2-vk__nomer">{x.no}</span>
                {x.name}
              </button>
            );
          })}
          {bazy.length === 0 ? null : (
            <>
              <p className="dz2-vk__gruppa">{t.razdelyBazy}</p>
              <button
                type="button"
                className={clsx('dz2-vk__punkt', 'dz2-vk__punkt--variant', src === variantBazySrc && 'is-active')}
                onClick={() => otkryt(variantBazySrc)}
              >
                {t.variantBazy}
              </button>
              {bazy.map((x) => {
                const s = `${taskBase(x)}/${vkladkaBazy('trenazher').tail}`;
                return (
                  <button
                    key={`baza-${x.slug}`}
                    type="button"
                    className={clsx('dz2-vk__punkt', src === s && 'is-active')}
                    onClick={() => otkryt(s)}
                  >
                    <span className="dz2-vk__nomer">{x.no}</span>
                    {x.name}
                  </button>
                );
              })}
            </>
          )}
        </nav>
        <iframe ref={frame} key={src} className="dz2-vk__frame" src={src} title={t.frame} />
      </div>
    </section>
  );
}
