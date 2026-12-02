'use client';

/**
 * Страница тарифов, шаг 4 воронки (docs/tarify-oplata.md): три колонки
 * в «Стеклянной сцене» — Бесплатно (синяя), 30 дней (оранжевая) и До ЕГЭ
 * (терракота, акцент). В каждой — что открывается, по номерам заданий
 * (lib/tarify/config.ts, KOLONKI). У «До ЕГЭ» — срок и условие возврата
 * дословно как в оферте.
 *
 * Цена «До ЕГЭ» и якорь «помесячно вышло бы…» зависят от даты покупки,
 * поэтому дата берётся в браузере после загрузки: в статической сборке
 * она застыла бы на дне сборки (и давала бы ошибку гидратации).
 */

import { clsx } from 'clsx';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { VOZVRAT_7_DNEY } from '@/content/legal/vozvrat';
import { tasksPage } from '@/content/tasks';
import { TARIFY, TELEGRAM_KANAL } from '@/content/tarify';
import { assetUrl } from '@/lib/assetUrl';
import {
  KOLONKI,
  PAYMENTS_ENABLED,
  rubli,
  segodnya,
  tsena,
  type Kolonka,
} from '@/lib/tarify/config';
import { OPLATA_HREF } from '@/lib/tarify/href';
import { yakorDoEge } from '@/lib/tarify/yakor';

const T = TARIFY.kolonki;

const VID: Record<Kolonka['id'], { klass: string; kartinka: string; knopka: string }> = {
  besplatno: {
    klass: 'tf-kolonka--siniy',
    kartinka: assetUrl('/images/tarify/piramida-320.webp'),
    knopka: 'tf-knopka--steklo',
  },
  d30: {
    klass: 'tf-kolonka--oranzhevyy',
    kartinka: assetUrl('/images/tarify/kristall-320.webp'),
    knopka: 'tf-knopka--sinyaya',
  },
  ege: {
    klass: 'tf-kolonka--terra',
    kartinka: assetUrl('/images/tarify/kubok-320.webp'),
    knopka: 'tf-knopka--teplaya',
  },
};

const bezPodpiski = () => () => {};

function Galka() {
  return (
    <svg className="tf-punkt__znak" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  );
}
function Cherta() {
  return (
    <svg className="tf-punkt__znak" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M6 10h8" />
    </svg>
  );
}

function Knopka({ k }: { k: Kolonka }) {
  const vid = VID[k.id].knopka;
  if (k.id === 'besplatno') {
    return (
      <Link className={clsx('tf-knopka', vid)} href={tasksPage.href}>
        {T.knopki.besplatno}
      </Link>
    );
  }
  if (!PAYMENTS_ENABLED) {
    /* Оплата выключена: следующий шаг — Telegram-канал, где объявлю открытие. */
    return (
      <a
        className={clsx('tf-knopka', vid)}
        href={TELEGRAM_KANAL}
        target="_blank"
        rel="noopener noreferrer"
        data-oplata="vyklyuchena"
      >
        {T.knopki.uznat}
      </a>
    );
  }
  return (
    <Link
      className={clsx('tf-knopka', vid)}
      href={`${OPLATA_HREF.oplata}?srok=${k.id}`}
      data-oplata="vklyuchena"
      data-testid={`tarify-${k.id}`}
    >
      {k.id === 'd30' ? T.knopki.d30 : T.knopki.ege}
    </Link>
  );
}

export function TriKolonki() {
  /* Дата по Москве — только в браузере; при сборке и гидратации — undefined. */
  const data = useSyncExternalStore(
    bezPodpiski,
    () => segodnya(),
    () => undefined,
  );
  return (
    <section className="tf-kolonki" aria-labelledby="tf-kolonki-z">
      <h2 id="tf-kolonki-z" className="sr-only">
        {T.zagolovok}
      </h2>
      <div className="tf-kolonki__ryad">
        {KOLONKI.map((k) => {
          const summa = k.id === 'besplatno' ? 0 : tsena('repetitor', k.id, data);
          const yakor = k.id === 'ege' && data !== undefined ? yakorDoEge('repetitor', data) : null;
          return (
            <article
              key={k.id}
              className={clsx('tf-plashka', 'tf-kolonka', VID[k.id].klass)}
              data-kolonka={k.id}
            >
              <img
                className="tf-plashka__kartinka"
                src={VID[k.id].kartinka}
                alt=""
                width={160}
                height={160}
                loading={k.id === 'ege' ? 'eager' : 'lazy'}
                decoding="async"
              />
              {k.id === 'ege' ? <p className="tf-plashka__metka">{T.metka}</p> : null}
              <h3 className="tf-plashka__nazvanie">{k.nazvanie}</h3>
              <p className="tf-plashka__tsena">
                <span className="tf-plashka__summa">{summa === null ? '—' : rubli(summa)}</span>
                <span className="tf-plashka__srok">
                  {k.id === 'besplatno' ? T.besplatno.srok : T[k.id].srok}
                </span>
              </p>
              {yakor ? (
                <p className="tf-plashka__yakor no-math-check">
                  {T.yakor} <s>{rubli(yakor.pomesyachno)}</s>{' '}
                  {T.yakorRaschet(yakor.oplat, rubli(yakor.tsena30))}
                </p>
              ) : null}
              <p className="tf-plashka__dlya">{k.dlyaKogo}</p>
              <ul className="tf-punkty">
                {k.vhodit.map((punkt) => (
                  <li key={punkt} className="tf-punkt">
                    <Galka />
                    {punkt}
                  </li>
                ))}
                {k.net.map((punkt) => (
                  <li key={punkt} className="tf-punkt tf-punkt--net">
                    <Cherta />
                    {punkt}
                  </li>
                ))}
              </ul>
              <div className="tf-plashka__niz">
                <Knopka k={k} />
                {k.id === 'ege' ? (
                  <p
                    className="tf-plashka__snoska tf-kolonka__vozvrat"
                    data-testid="tarify-vozvrat"
                  >
                    {VOZVRAT_7_DNEY}
                  </p>
                ) : null}
                {k.id !== 'besplatno' && !PAYMENTS_ENABLED ? (
                  <p className="tf-plashka__snoska">{T.skoroSnoska}</p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
