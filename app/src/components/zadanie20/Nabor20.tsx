'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BallPlashka } from '@/components/chast2/BallPlashka';
import { Chast2Card } from '@/components/chast2/Chast2Card';
import { NABOR_20 as T, TRENAZHER_20 } from '@/content/zadanie20';
import { pustoyChast2, type Chast2Ui } from '@/lib/chast2/sostoyanie';
import { vChast2 } from '@/lib/zadanie20/chast2';
import { GENERATOR20_HREF } from '@/lib/zadanie20/links';
import { parseSheetQuery20, zadachiVarianta20 } from '@/lib/zadanie20/sheet20';
import type { Chast2Zadacha } from '@/lib/povyshennye/chast2/types';

function Karta({ z, no }: { z: Chast2Zadacha; no: number }) {
  const [st, setSt] = useState<Chast2Ui>(pustoyChast2);
  return (
    <section
      className="z20-nabor__zadacha stk-glass"
      aria-label={`${TRENAZHER_20.zadanie}, задача ${no}`}
    >
      <header className="z20-zadacha__head">
        <span className="z20-zadacha__no">{no}</span>
        <BallPlashka n={4} />
      </header>
      <Chast2Card z={z} st={st} update={(fn) => setSt(fn)} samo />
    </section>
  );
}

/**
 * Онлайн-решение набора из генератора: та же карточка, что во второй части
 * онлайн-вариантов, — поля ответа по пунктам, сверка, решение и критерии с
 * самооценкой. Набор — из адреса генератора (вариант — ?var=, по умолчанию 1).
 */
export function Nabor20() {
  const query = useSearchParams();
  const q = query.toString();
  const zadachi = useMemo(() => {
    const sp = new URLSearchParams(q);
    const params = parseSheetQuery20(sp);
    if (params.sostav.length === 0) return [];
    const v = Math.min(params.variants, Math.max(1, Number(sp.get('var')) || 1));
    return zadachiVarianta20(params, v).map(({ z }) => vChast2(z));
  }, [q]);

  return (
    <section className="z20-nabor" aria-labelledby="z20-nabor-title">
      <header className="kz-razdel__head">
        <h2 className="stk-h3" id="z20-nabor-title">
          {T.title}
        </h2>
        <p className="stk-lead">{T.lead}</p>
        <p className="z20-nabor__foto">{T.foto}</p>
      </header>
      {zadachi.length === 0 ? (
        <p className="z20-nabor__pusto">
          {T.pusto}{' '}
          <Link className="btn btn--primary btn--sm" href={GENERATOR20_HREF}>
            {T.kGeneratoru}
          </Link>
        </p>
      ) : (
        zadachi.map((z, i) => <Karta key={`${z.shablon}-${i}`} z={z} no={i + 1} />)
      )}
    </section>
  );
}
