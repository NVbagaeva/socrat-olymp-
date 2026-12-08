'use client';

/**
 * «В домашку» у собранного варианта (/variant/ и выбор в кабинете):
 * вариант партии идёт в корзину ДЗ набором задач с ответами
 * (lib/dz2/variant.ts). При нескольких вариантах — выбор номера.
 */

import Link from 'next/link';
import { useState } from 'react';
import { DZ2 } from '@/content/dz2';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { DZ2_ON } from '@/lib/dz2/config';
import { korzina, useKorzina } from '@/lib/dz2/korzina';
import { DZ2_HREF } from '@/lib/dz2/links';
import { elementIzVarianta } from '@/lib/dz2/variant';
import type { VariantSet } from '@/lib/variant/types';
import './dz2.css';

const t = DZ2.variantKnopka;

export function VDomashkuVariant({ set }: { set: VariantSet }) {
  const user = useSessionUser();
  const k = useKorzina();
  const [nomer, setNomer] = useState(1);
  const [oshibka, setOshibka] = useState(false);
  if (!AUTH_ENABLED || !DZ2_ON || user === null || user.role !== 'tutor') return null;
  const n = Math.min(nomer, set.variants.length);
  const uzhe = k.elementy.some((e) => e.key === `variant:${set.code}:${n}`);

  function dobavit() {
    const e = elementIzVarianta(set, n, t.nazvanie(n, set.code, set.uroven === 'base'));
    if (e === null) {
      setOshibka(true);
      return;
    }
    setOshibka(false);
    korzina.dobavit(e);
  }

  return (
    <div className="dz2-variant">
      <div>
        <p className="dz2-variant__zag">{t.zagolovok}</p>
        <p className="dz2-variant__tekst">{t.tekst}</p>
      </div>
      <div className="dz2-variant__deystviya">
        {set.variants.length > 1 ? (
          <select className="dz2-select" value={n} onChange={(e) => setNomer(Number(e.target.value))} aria-label={t.vybor}>
            {set.variants.map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {t.variantN(i + 1)}
              </option>
            ))}
          </select>
        ) : null}
        <button type="button" className={`btn btn--sm ${uzhe ? 'btn--ghost' : 'btn--primary'}`} onClick={dobavit}>
          {uzhe ? `✓ ${DZ2.knopka.dobavleno}` : `+ ${DZ2.knopka.dobavit}`}
        </button>
        {k.elementy.length > 0 ? (
          <Link className="dz2-knopka__korzina" href={DZ2_HREF.vydat} target="_top">
            {DZ2.knopka.otkryt} ({k.elementy.length})
          </Link>
        ) : null}
      </div>
      {oshibka ? (
        <p className="dz2-knopka__oshibka" role="alert">
          {DZ2.knopka.oshibka}
        </p>
      ) : null}
    </div>
  );
}
