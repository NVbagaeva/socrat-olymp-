'use client';

/**
 * Карточка в кабинете учителя: «Школьный кабинет — <школа>», если учитель
 * состоит в школе (docs/shkoly.md). Не в школе или школы выключены — ничего.
 */

import { LinkPoNamereniyu } from '@/components/ui/LinkPoNamereniyu';
import { useEffect, useState } from 'react';
import { Card } from '@/components/ui';
import { SHKOLA as T } from '@/content/shkoly';
import { moyaShkola, type MoyaShkola } from '@/lib/shkoly/api';
import { SHKOLY_VKL } from '@/lib/shkoly/config';
import { pilotIdet, posledniyDen } from '@/lib/shkoly/daty';
import { SHKOLY_HREF } from '@/lib/shkoly/links';

export function ShkolaKartochka() {
  const [shkola, setShkola] = useState<MoyaShkola | null>(null);
  useEffect(() => {
    if (!SHKOLY_VKL) return undefined;
    let zhiv = true;
    moyaShkola()
      .then((s) => zhiv && setShkola(s))
      .catch(() => {});
    return () => {
      zhiv = false;
    };
  }, []);
  if (shkola === null) return null;
  return (
    <Card className="kabinet__card" title={`${T.ssylka}: ${shkola.nazvanie}`} data-section="shkola">
      <p className="auth-form__text">
        {pilotIdet(shkola.pilot_do)
          ? T.pilotDo(posledniyDen(shkola.pilot_do))
          : T.pilotKonchilsya(posledniyDen(shkola.pilot_do))}
      </p>
      <LinkPoNamereniyu
        className="btn btn--secondary"
        href={SHKOLY_HREF.kabinet}
        data-testid="kabinet-shkola"
      >
        {T.ssylka}
      </LinkPoNamereniyu>
    </Card>
  );
}
