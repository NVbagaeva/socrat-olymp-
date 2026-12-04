'use client';

/**
 * /kabinet/shkola/vstupit/?k=… — ссылка из письма-приглашения
 * (docs/shkoly.md). Без входа — название школы и кнопки «Войти» и
 * «Зарегистрироваться», после которых человек вернётся сюда (next).
 * Вошёл учителем — одна кнопка «Принять приглашение».
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button, Card, EmptyState, FieldMessage } from '@/components/ui';
import { queryParam } from '@/components/dz/common';
import { VSTUPIT as T } from '@/content/shkoly';
import { AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { priglashenieInfo, prinyat, ShkolaError, type PriglashenieInfo } from '@/lib/shkoly/api';
import { posledniyDen } from '@/lib/shkoly/daty';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import './shkoly.css';

type Sost =
  { vid: 'gruzim' } | { vid: 'info'; kod: string; info: PriglashenieInfo } | { vid: 'oshibka' };

const vernutsya = (kod: string, vkladka?: string) => {
  const q = new URLSearchParams({ next: `${SHKOLY_HREF.vstupit}?k=${kod}` });
  if (vkladka !== undefined) q.set('vkladka', vkladka);
  return `${AUTH_HREF.voyti}?${q}`;
};

export function VstupitScreen() {
  const user = useSessionUser();
  const [sost, setSost] = useState<Sost>({ vid: 'gruzim' });
  const [busy, setBusy] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [gotovo, setGotovo] = useState<string | null>(null);

  useEffect(() => {
    const kod = (queryParam('k') ?? '').trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(kod)) {
      const t = window.setTimeout(
        () => setSost({ vid: 'info', kod, info: { ok: false, prichina: 'net' } }),
        0,
      );
      return () => window.clearTimeout(t);
    }
    let zhiv = true;
    priglashenieInfo(kod)
      .then((info) => zhiv && setSost({ vid: 'info', kod, info }))
      .catch(() => zhiv && setSost({ vid: 'oshibka' }));
    return () => {
      zhiv = false;
    };
  }, []);

  if (sost.vid === 'gruzim') return <p className="shk-pusto">…</p>;
  if (sost.vid === 'oshibka') return <EmptyState title={T.oshibki.oshibka} description="" />;
  if (gotovo !== null) {
    return (
      <EmptyState
        title={T.gotovo(gotovo)}
        description=""
        action={
          <Link className="btn btn--primary" href={SHKOLY_HREF.kabinet} data-testid="shk-vstupil">
            {T.vKabinet}
          </Link>
        }
      />
    );
  }
  const { info, kod } = sost;
  if (!info.ok) {
    return (
      <EmptyState
        title={info.shkola !== undefined ? T.zagolovok(info.shkola) : T.oshibki.net}
        description={T.oshibki[info.prichina]}
        action={
          info.prichina === 'ispolzovano' && user !== null ? (
            <Link className="btn btn--primary" href={SHKOLY_HREF.kabinet}>
              {T.vKabinet}
            </Link>
          ) : undefined
        }
      />
    );
  }

  const prinyatPriglashenie = async () => {
    setBusy(true);
    setOshibka(null);
    try {
      const r = await prinyat(kod);
      setGotovo(r.shkola);
    } catch (err) {
      const k = err instanceof ShkolaError ? err.code : 'oshibka';
      setOshibka(T.oshibki[k as keyof typeof T.oshibki] ?? T.oshibki.oshibka);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="shk-vstupit" title={T.zagolovok(info.shkola)}>
      <p>{T.rol[info.rol]}</p>
      <p className="shk-plashka">{T.do(posledniyDen(info.pilot_do))}</p>
      {user === null ? (
        <>
          <p>{T.nuzhenVhod}</p>
          <p className="shk-vstupit__knopki">
            <Link
              className="btn btn--primary"
              href={vernutsya(kod)}
              data-testid="shk-vstupit-voyti"
            >
              {T.voyti}
            </Link>
            <Link className="btn btn--secondary" href={vernutsya(kod, 'registraciya')}>
              {T.registraciya}
            </Link>
          </p>
        </>
      ) : (
        <>
          {oshibka !== null ? <FieldMessage tone="error">{oshibka}</FieldMessage> : null}
          <p>
            <Button
              size="lg"
              loading={busy}
              onClick={() => void prinyatPriglashenie()}
              data-testid="shk-prinyat"
            >
              {T.prinyat}
            </Button>
          </p>
        </>
      )}
    </Card>
  );
}
