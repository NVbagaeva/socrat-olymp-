'use client';

/**
 * Страницы оплаты (docs/tarify-oplata.md, шаг 2):
 *   /oplata/?srok=d30|ege — тариф по роли, цена, «Перейти к оплате»;
 *   /oplata/uspeh/?InvId=… — ждём уведомления Robokassa и показываем срок;
 *   /oplata/oshibka/ — оплата не прошла.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Button, Card, Checkbox, EmptyState, FieldMessage } from '@/components/ui';
import { OPLATA as T } from '@/content/oplata';
import { PochtaPlashka } from '@/components/auth/PochtaPlashka';
import { useMoyaPochta } from '@/lib/auth/pochta';
import { AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { OFERTA_HREF } from '@/lib/legal/prodavets';
import { VARIANT_HREF } from '@/content/variant';
import {
  PAYMENTS_ENABLED,
  PLATNYE,
  rubli,
  TARIFY_HREF,
  tsena,
  type Rol,
  type Srok,
} from '@/lib/tarify/config';
import { dostupDeystvuet, obnovitDostup, useMoyDostup } from '@/lib/tarify/moyDostup';
import { OPLATA_HREF, sozdatSchet, statusPlatezha, type Platezh } from '@/lib/tarify/oplata';
import { dataDo } from './MoyTarif';
import { CELI, dostignuta, pokupka } from '@/lib/metrika/celi';
import { track } from '@/lib/voronka/track';

const bezPodpiski = () => () => {};

/** Параметр адреса; на сервере и при гидратации — undefined. */
function useParametr(imya: string): string | null | undefined {
  const search = useSyncExternalStore(
    bezPodpiski,
    () => window.location.search,
    () => null,
  );
  return search === null ? undefined : new URLSearchParams(search).get(imya);
}

const ROL: Record<string, Rol> = { student: 'uchenik', tutor: 'repetitor' };

export function Oplata() {
  const user = useSessionUser();
  const dostup = useMoyDostup();
  const pochta = useMoyaPochta();
  const srokParam = useParametr('srok');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const [oferta, setOferta] = useState(false);
  const [bezGalochki, setBezGalochki] = useState(false);

  if (!PAYMENTS_ENABLED) {
    return (
      <EmptyState
        title={T.vykl}
        description={T.vyklLead}
        action={
          <Link className="btn btn--primary" href={TARIFY_HREF}>
            {T.neudacha.tarify}
          </Link>
        }
      />
    );
  }
  if (srokParam === undefined) return null;
  const srok: Srok = srokParam === 'ege' ? 'ege' : 'd30';
  const vozvrat = `${OPLATA_HREF.oplata}?srok=${srok}`;

  if (user === null) {
    return (
      <Card title={T.zagolovok}>
        <p>{T.voyti}</p>
        <div className="auth-form__actions">
          <Link
            className="btn btn--primary"
            href={`${AUTH_HREF.voyti}?next=${encodeURIComponent(vozvrat)}`}
          >
            {T.voytiKnopka}
          </Link>
          <Link
            className="btn btn--secondary"
            href={`${AUTH_HREF.registraciya}&next=${encodeURIComponent(vozvrat)}`}
          >
            {T.registraciya}
          </Link>
        </div>
      </Card>
    );
  }

  const rol = ROL[user.role];
  if (rol === undefined) {
    return (
      <Card title={T.zagolovok}>
        <p>{T.netTarifa}</p>
      </Card>
    );
  }
  const summa = tsena(rol, srok);

  const oplatit = () => {
    if (!oferta) {
      setBezGalochki(true);
      return;
    }
    setBusy(true);
    setProblem(false);
    sozdatSchet(srok)
      .then((url) => {
        dostignuta(CELI.nachaloOplaty);
        window.location.assign(url);
      })
      .catch(() => {
        setProblem(true);
        setBusy(false);
      });
  };

  return (
    <Card title={T.zagolovok} data-section="oplata">
      <PochtaPlashka dlya="oplata" />
      {summa === null ? (
        <p>{T.nesprodaetsya}</p>
      ) : (
        <>
          <p className="moy-tarif__stroka" data-testid="oplata-stroka">
            <strong>{T.stroka(PLATNYE[rol].nazvanie, T.srok[srok], rubli(summa))}</strong>
          </p>
          {dostupDeystvuet(dostup) && dostup?.tarif !== 'probnyy' ? (
            <p className="t-caption">
              {dostup?.cherez === 'uchitel' ? T.otUchitelya : T.uzhe(dataDo(dostup!.do!))}
            </p>
          ) : null}
          <div className="oplata-podrobno">
            {user.email !== '' ? (
              <p className="t-caption" data-testid="oplata-pochta">
                {T.pochta(user.email)}
              </p>
            ) : null}
            <p className="t-caption">{T.snoska}</p>
            <p className="t-caption" data-testid="oplata-vozvrat">
              {T.vozvrat}
            </p>
          </div>
          <Checkbox
            name="accept-oferta"
            checked={oferta}
            onChange={(e) => {
              setOferta(e.target.checked);
              if (e.target.checked) setBezGalochki(false);
            }}
          >
            {T.galochka}{' '}
            <a href={OFERTA_HREF} target="_blank" rel="noopener">
              {T.galochkaOferta}
            </a>
          </Checkbox>
          {bezGalochki ? <FieldMessage tone="error">{T.galochkaNuzhna}</FieldMessage> : null}
          {problem ? <FieldMessage tone="error">{T.oshibka}</FieldMessage> : null}
          <div className="auth-form__actions">
            <Button
              onClick={oplatit}
              loading={busy}
              disabled={pochta === false}
              data-testid="oplata-knopka"
            >
              {T.knopka}
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}

/** Ждём уведомления Robokassa: до двух минут, раз в 2 секунды. */
export function OplataUspeh() {
  const user = useSessionUser();
  const invParam = useParametr('InvId');
  const [platezh, setPlatezh] = useState<Platezh | null>(null);
  const [dolgo, setDolgo] = useState(false);
  const dostup = useMoyDostup();

  const inv = invParam ? Number(invParam) : NaN;
  const oplachen = platezh?.status === 'oplachen';

  useEffect(() => {
    if (user === null || !Number.isSafeInteger(inv) || oplachen) return undefined;
    let alive = true;
    let popytok = 0;
    let t: number | undefined;
    const sprosit = () => {
      popytok += 1;
      statusPlatezha(inv)
        .then((p) => {
          if (!alive) return;
          setPlatezh(p);
          if (p?.status === 'oplachen') {
            dostignuta(CELI.oplata);
            pokupka(inv, p);
            void obnovitDostup(user.id);
            return;
          }
          if (popytok >= 60) setDolgo(true);
          else t = window.setTimeout(sprosit, 2000);
        })
        .catch(() => {
          if (alive) t = window.setTimeout(sprosit, 4000);
        });
    };
    sprosit();
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [user, inv, oplachen]);

  return (
    <Card title={T.uspeh.zagolovok} data-section="oplata-uspeh">
      {oplachen && dostupDeystvuet(dostup) ? (
        <p data-testid="oplata-gotovo">
          {T.uspeh.gotovo(PLATNYE[platezh.tarif].nazvanie, dataDo(dostup!.do!))}
        </p>
      ) : dolgo || invParam === null ? (
        <p>{T.uspeh.dolgo}</p>
      ) : (
        <p role="status">{T.uspeh.zhdem}</p>
      )}
      <div className="auth-form__actions">
        <Link className="btn btn--primary" href={VARIANT_HREF} data-testid="oplata-sobrat">
          {T.uspeh.sobrat}
        </Link>
        <Link className="btn btn--secondary" href={AUTH_HREF.kabinet}>
          {T.uspeh.vKabinet}
        </Link>
      </div>
    </Card>
  );
}

export function OplataNeudacha() {
  /* Воронка: человек вернулся из Robokassa без оплаты. */
  useEffect(() => {
    const inv = new URLSearchParams(window.location.search).get('InvId');
    track('payment_fail', inv !== null && /^\d{1,18}$/.test(inv) ? { inv: Number(inv) } : {});
  }, []);
  return (
    <EmptyState
      title={T.neudacha.zagolovok}
      description={T.neudacha.lead}
      action={
        <span className="auth-form__actions">
          <Link className="btn btn--primary" href={TARIFY_HREF}>
            {T.neudacha.tarify}
          </Link>
        </span>
      }
    />
  );
}
