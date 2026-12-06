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
import { OPORNYE } from '@/content/opornye';
import { taskBase, taskHasPage, tasksOf } from '@/content/tasks';
import { dz2Razdel } from '@/lib/dz2/config';
import { useKorzina } from '@/lib/dz2/korzina';
import { href, VARIANT } from '@/lib/paths';

const t = DZ2.vyborVKabinete;

export type RezhimVybora = 'zadaniya' | 'variant';

/* Узкий экран: фрейм без своей прокрутки (см. useVysotaFrejma). */
const UZKIY = '(max-width: 900px)';

/**
 * На телефоне фрейм высотой во всё содержимое страницы раздела:
 * листается одна страница кабинета, а не фрейм внутри неё. Прокрутка
 * внутри фрейма на iPhone не дорисовывала блоки опорных и карточки —
 * вкладки оставались пустыми. После перехода внутри фрейма страница
 * подводится к вкладкам раздела: сама страница раздела этого сделать
 * не может, её окно больше не прокручивается.
 */
function useVysotaFrejma(src: string) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [vysota, setVysota] = useState<number | null>(null);

  useEffect(() => {
    const frame = ref.current;
    if (frame === null) return undefined;
    const mq = window.matchMedia(UZKIY);
    let observer: ResizeObserver | undefined;
    let put = '';

    function podvesti(doc: Document) {
      const cel = doc.querySelector('.topic-tabs-row') ?? doc.body;
      const shapka = document.querySelector('.site-head')?.getBoundingClientRect().height ?? 0;
      const y =
        frame!.getBoundingClientRect().top +
        cel.getBoundingClientRect().top +
        window.scrollY -
        shapka -
        8;
      window.scrollTo({ top: Math.max(0, y) });
    }

    function svyazat() {
      observer?.disconnect();
      observer = undefined;
      if (!mq.matches) {
        setVysota(null);
        return;
      }
      let doc: Document | null = null;
      try {
        doc = frame!.contentDocument;
      } catch {
        doc = null;
      }
      if (doc === null || doc.body === null) return;
      const d = doc;
      put = d.location.pathname;
      const izmerit = () => {
        setVysota(Math.ceil(d.body.getBoundingClientRect().height));
        /* Переход внутри фрейма (ссылка Next): новое содержимое — к вкладкам. */
        if (d.location.pathname !== put) {
          put = d.location.pathname;
          requestAnimationFrame(() => podvesti(d));
        }
      };
      observer = new ResizeObserver(izmerit);
      observer.observe(d.body);
      izmerit();
    }

    frame.addEventListener('load', svyazat);
    mq.addEventListener('change', svyazat);
    svyazat();
    return () => {
      observer?.disconnect();
      frame.removeEventListener('load', svyazat);
      mq.removeEventListener('change', svyazat);
    };
  }, [src]);

  return [ref, vysota] as const;
}

export function VyborVKabinete({
  rezhim,
  onGotovo,
}: {
  rezhim: RezhimVybora;
  onGotovo: () => void;
}) {
  const k = useKorzina();
  const razdely = tasksOf('profile').filter(
    (x) => taskHasPage(x) && x.hranenie !== undefined && dz2Razdel(x.hranenie),
  );
  const variantSrc = href(VARIANT);
  const [src, setSrc] = useState(
    rezhim === 'variant' || razdely[0] === undefined
      ? variantSrc
      : href(taskBase(razdely[0]), OPORNYE.tail),
  );
  const [frameRef, vysota] = useVysotaFrejma(src);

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
            className={clsx(
              'dz2-vk__punkt',
              'dz2-vk__punkt--variant',
              src === variantSrc && 'is-active',
            )}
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
        <iframe
          key={src}
          ref={frameRef}
          className={clsx('dz2-vk__frame', vysota !== null && 'dz2-vk__frame--po-vysote')}
          style={vysota === null ? undefined : { height: vysota }}
          src={src}
          title={t.frame}
          scrolling={vysota === null ? undefined : 'no'}
        />
      </div>
    </section>
  );
}
