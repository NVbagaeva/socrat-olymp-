import type { Metadata } from 'next';
import Link from 'next/link';
import { VDomashkuOpornye45 } from '@/components/dz2/knopki';
import { notFound } from 'next/navigation';
import { TabScrollOnMount } from '@/components/tasks/TabScroll';
import { Opornye45Blok } from '@/components/tasks/veroyatnost/opornye/Opornye45Blok';
import { navykKind } from '@/components/tasks/veroyatnost/metody';
import { OPORNYE } from '@/content/opornye';
import { veroyatnostTitle } from '@/content/veroyatnost';
import { OPORNYE5_LEAD } from '@/content/veroyatnost5';
import { tekstyOpornyh45 } from '@/content/veroyatnost45';
import { assetUrl } from '@/lib/assetUrl';
import { typesetText } from '@/lib/tex';
import { bank5Pool, prep5Pool } from '@/lib/veroyatnost/pool';
import { opornyeHref45, tipHref45 } from '@/lib/veroyatnost/trening/links';
import '@/components/tasks/veroyatnost/opornye/opornye45.css';
import { metaRazdela } from '@/lib/seoOpisanie';

/* Статический экспорт: адреса блоков известны до сборки. */
export function generateStaticParams() {
  return prep5Pool().map((blok) => ({ blok: blok.id }));
}
export const dynamicParams = false;

type Params = Promise<{ blok: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { blok } = await params;
  const found = prep5Pool().find((item) => item.id === blok);
  return metaRazdela(veroyatnostTitle('5', found === undefined ? OPORNYE.title : found.nazvanie));
}

const T = tekstyOpornyh45(OPORNYE5_LEAD);

/**
 * Блок опорных задач №5 на общем экране блока: «Запомни» с картинкой
 * блока (как есть) и задачей, которая на ней нарисована, задачи одна за
 * другой, точки-номера; ниже — типы банка с тем же методом.
 */
export default async function Opornye5BlokPage({ params }: { params: Params }) {
  const { blok } = await params;
  const found = prep5Pool().find((item) => item.id === blok);
  if (found === undefined) {
    notFound();
  }
  const tipy =
    found.metod === undefined ? [] : bank5Pool().kinds.filter((k) => navykKind(k) === found.metod);
  return (
    <section className="prep z45-opornye" aria-labelledby="z5-opornye-blok-title">
      <Link className="z45-op__nazad" href={opornyeHref45(5)} scroll={false}>
        {T.kListu}
      </Link>
      <h2 className="stk-h3" id="z5-opornye-blok-title">
        {found.nazvanie}
      </h2>
      {/* Учителю: блок целиком — в корзину новой выдачи ДЗ (docs/kabinet-dz2.md). */}
      <div className="dz2-ryad">
        <VDomashkuOpornye45
          taskNo={5}
          blok={found.id}
          nazvanie={found.nazvanie}
          zadachi={found.zadachi}
        />
      </div>
      <TabScrollOnMount />
      <Opornye45Blok
        zadanie={5}
        zadachi={found.zadachi}
        blok={found.id}
        zapomni={
          <div
            className={
              found.kartinka === undefined
                ? 'z45-op__zapomni'
                : 'z45-op__zapomni z45-op__zapomni--s-kartinkoy'
            }
          >
            <p>
              <b>{T.zapomni}</b> {found.tip}
            </p>
            {found.kartinka === undefined ? null : (
              <>
                {/* Картинка блока — как есть, целиком. */}
                <img
                  className="z45-op__kartinka"
                  src={assetUrl(found.kartinka.src)}
                  alt={found.kartinka.alt}
                  decoding="async"
                />
                <p
                  className="z45-op__primer"
                  dangerouslySetInnerHTML={{ __html: found.kartinka.primer }}
                />
              </>
            )}
          </div>
        }
      />
      {tipy.length === 0 ? null : (
        <section className="z45-op__gde" aria-labelledby="z5-op-gde">
          <h3 id="z5-op-gde" className="stk-h4">
            {T.gde}
          </h3>
          <ul className="z45-op__gde-spisok">
            {tipy.map((k) => (
              <li key={k.id}>
                <Link
                  href={tipHref45(5, k.id)}
                  className="z45-op__chip"
                  dangerouslySetInnerHTML={{ __html: typesetText(k.title) }}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
