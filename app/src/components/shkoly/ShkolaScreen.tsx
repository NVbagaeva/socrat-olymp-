'use client';

/**
 * /kabinet/shkola/ — школьный кабинет (docs/shkoly.md). Администратор
 * школы — сводка, учителя, приглашения, классы и выданные работы;
 * учитель — о школе и пилоте. Права решает база (moya_shkola).
 */

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Card, EmptyState } from '@/components/ui';
import { SHKOLA as T } from '@/content/shkoly';
import { AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { DZ2_HREF } from '@/lib/dz2/links';
import { moyaShkola, otozvat, priglasit, ubrat, type MoyaShkola } from '@/lib/shkoly/api';
import { pilotIdet, posledniyDen } from '@/lib/shkoly/daty';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import { KabinetZavucha } from './KabinetZavucha';
import './shkoly.css';

type Sost = { vid: 'gruzim' } | { vid: 'gotovo'; shkola: MoyaShkola | null } | { vid: 'oshibka' };

export function ShkolaScreen() {
  const user = useSessionUser();
  const [sost, setSost] = useState<Sost>({ vid: 'gruzim' });

  const zagruzit = useCallback(() => {
    moyaShkola()
      .then((shkola) => setSost({ vid: 'gotovo', shkola }))
      .catch(() => setSost({ vid: 'oshibka' }));
  }, []);

  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId !== null) zagruzit();
  }, [userId, zagruzit]);

  if (user === null) {
    return (
      <EmptyState
        title={T.zagolovok}
        description={T.nichego.text}
        action={
          <Link className="btn btn--primary" href={AUTH_HREF.voyti}>
            {T.voyti}
          </Link>
        }
      />
    );
  }
  if (sost.vid === 'gruzim') return <p className="shk-pusto">…</p>;
  if (sost.vid === 'oshibka') return <EmptyState title={T.zagolovok} description={T.oshibka} />;
  const s = sost.shkola;
  if (s === null) {
    return (
      <EmptyState
        title={T.nichego.title}
        description={T.nichego.text}
        action={
          <Link className="btn btn--primary" href={SHKOLY_HREF.dlyaShkol}>
            {T.nichego.knopka}
          </Link>
        }
      />
    );
  }
  if (s.rol === 'uchitel') {
    const idet = pilotIdet(s.pilot_do);
    return (
      <Card className="shk-uchitel" title={s.nazvanie}>
        <p className={idet ? 'shk-plashka' : 'shk-plashka shk-plashka--konec'}>
          {idet ? T.pilotDo(posledniyDen(s.pilot_do)) : T.pilotKonchilsya(posledniyDen(s.pilot_do))}
        </p>
        <p>{T.uchitel.text((s.admin ?? []).join(', ') || T.rol.admin)}</p>
        <p>
          <Link className="btn btn--primary" href={DZ2_HREF.vydat}>
            {T.uchitel.knopka}
          </Link>
        </p>
      </Card>
    );
  }
  return (
    <KabinetZavucha
      shkola={s}
      deystviya={{
        priglasit: async (email) => {
          await priglasit(email);
          zagruzit();
        },
        otozvat: async (id) => {
          await otozvat(id);
          zagruzit();
        },
        ubrat: async (uid) => {
          await ubrat(uid);
          zagruzit();
        },
      }}
    />
  );
}
