'use client';

/**
 * /admin/shkoly/ — заявки школ для владельца сайта (docs/shkoly.md):
 * контакты, статус и заметка, «Открыть пилот на 14 дней» и продление.
 * Права решает база (admin_shkoly_zayavki — только администратор).
 */

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button, Card, EmptyState, FieldMessage, Input } from '@/components/ui';
import { ADMIN_SHKOLY as T } from '@/content/shkoly';
import { AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import {
  adminPilot,
  adminStatus,
  adminZayavki,
  ShkolaError,
  type ZayavkaAdmin,
  type ZayavkaStatus,
} from '@/lib/shkoly/api';
import { SHKOLY_VKL } from '@/lib/shkoly/config';
import { den, pilotIdet, posledniyDen } from '@/lib/shkoly/daty';
import './shkoly.css';

type Sost =
  | { vid: 'gruzim' }
  | { vid: 'gotovo'; zayavki: ZayavkaAdmin[] }
  | { vid: 'ne_admin' }
  | { vid: 'oshibka' };

type Soobshchenie = { ok: boolean; t: string };

const STATUSY: ZayavkaStatus[] = ['novaya', 'v_rabote', 'pilot', 'otkaz'];

export function AdminShkoly() {
  const user = useSessionUser();
  const [sost, setSost] = useState<Sost>({ vid: 'gruzim' });
  const [soobshcheniya, setSoobshcheniya] = useState<Record<number, Soobshchenie>>({});

  const zagruzit = useCallback(() => {
    adminZayavki()
      .then((zayavki) => setSost({ vid: 'gotovo', zayavki }))
      .catch((e: unknown) =>
        setSost({
          vid: e instanceof ShkolaError && e.code === 'tolko_admin' ? 'ne_admin' : 'oshibka',
        }),
      );
  }, []);
  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId !== null && SHKOLY_VKL) zagruzit();
  }, [userId, zagruzit]);

  if (!SHKOLY_VKL) return <p>{T.vyklyucheno}</p>;
  if (user === null) {
    return (
      <EmptyState
        title={T.title}
        description={T.neAdmin}
        action={
          <Link className="btn btn--primary" href={AUTH_HREF.voyti}>
            {T.voyti}
          </Link>
        }
      />
    );
  }
  if (sost.vid === 'gruzim') return <p className="shk-pusto">…</p>;
  if (sost.vid === 'ne_admin') return <EmptyState title={T.title} description={T.neAdmin} />;
  if (sost.vid === 'oshibka') return <EmptyState title={T.title} description={T.oshibka} />;

  return (
    <Card title={T.title}>
      <p className="shk-pusto">{T.lead}</p>
      {sost.zayavki.length === 0 ? <p>{T.pusto}</p> : null}
      <ul className="shk-zayavki" data-testid="shk-zayavki">
        {sost.zayavki.map((z) => (
          /* Ключ со статусом и сроком: после изменения карточка берёт свежие данные. */
          <Zayavka
            key={`${z.id}:${z.status}:${z.pilot?.pilot_do ?? ''}:${z.zametka ?? ''}`}
            z={z}
            soobshchenie={soobshcheniya[z.id] ?? null}
            onIzmenenie={(t) => {
              setSoobshcheniya((x) => ({ ...x, [z.id]: t }));
              if (t.ok) zagruzit();
            }}
          />
        ))}
      </ul>
    </Card>
  );
}

function Zayavka({
  z,
  soobshchenie,
  onIzmenenie,
}: {
  z: ZayavkaAdmin;
  soobshchenie: Soobshchenie | null;
  onIzmenenie: (t: Soobshchenie) => void;
}) {
  const [status, setStatus] = useState<ZayavkaStatus>(z.status);
  const [zametka, setZametka] = useState(z.zametka ?? '');
  const [busy, setBusy] = useState(false);

  const sdelat = async (f: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try {
      await f();
      onIzmenenie({ ok: true, t: ok });
    } catch (e) {
      onIzmenenie({ ok: false, t: e instanceof ShkolaError ? e.code : 'oshibka' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="shk-zayavka" data-testid="shk-zayavka">
      <div className="shk-zayavka__verh">
        <p className="shk-zayavka__shkola">{z.shkola}</p>
        <span className="shk-zayavka__data">
          {den(z.created_at)} · {z.pismo_at !== undefined ? T.pismoUshlo : T.pismoZhdet}
        </span>
      </div>
      <p className="shk-zayavka__kto">
        {z.imya}, {z.dolzhnost} · <a href={`mailto:${z.email}`}>{z.email}</a>
        {z.telefon !== undefined ? (
          <>
            {' '}
            · <a href={`tel:${z.telefon.replace(/[^\d+]/g, '')}`}>{z.telefon}</a>
          </>
        ) : null}
        {z.utm_source !== undefined ? ` · ${z.utm_source}` : ''}
      </p>
      {z.kommentariy !== undefined ? <p className="shk-zayavka__kom">{z.kommentariy}</p> : null}
      {z.pilot !== undefined ? (
        <p
          className={pilotIdet(z.pilot.pilot_do) ? 'shk-plashka' : 'shk-plashka shk-plashka--konec'}
        >
          {T.pilotDo(posledniyDen(z.pilot.pilot_do))}:{' '}
          {T.uchastnikov(z.pilot.uchastnikov, z.pilot.priglasheno)}
        </p>
      ) : null}
      <div className="shk-zayavka__deystviya">
        <select
          className="input"
          aria-label="Статус"
          value={status}
          onChange={(e) => setStatus(e.target.value as ZayavkaStatus)}
          disabled={busy}
        >
          {STATUSY.map((s) => (
            <option key={s} value={s}>
              {T.status[s]}
            </option>
          ))}
        </select>
        <Input
          className="shk-zayavka__zametka"
          aria-label={T.zametka}
          placeholder={T.zametka}
          value={zametka}
          maxLength={2000}
          onChange={(e) => setZametka(e.target.value)}
          disabled={busy}
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          onClick={() => void sdelat(() => adminStatus(z.id, status, zametka), T.sohraneno)}
        >
          {T.sohranit}
        </Button>
        <Button
          size="sm"
          disabled={busy}
          data-testid="shk-otkryt-pilot"
          onClick={() =>
            void sdelat(
              () => adminPilot(z.id, 14),
              z.pilot === undefined ? T.pilotOtkryt : T.prodleno,
            )
          }
        >
          {z.pilot === undefined ? T.otkrytPilot : T.prodlit}
        </Button>
      </div>
      {soobshchenie !== null ? (
        <FieldMessage tone={soobshchenie.ok ? 'success' : 'error'}>{soobshchenie.t}</FieldMessage>
      ) : null}
    </li>
  );
}
