'use client';

/**
 * Возможности только по тарифу (docs/tarify-oplata.md): «Моя статистика»
 * (прогресс и история) и «Работа над ошибками». Без тарифа вместо
 * экрана — карточка со ссылкой на тарифы; окно для кнопок внутри экрана.
 * Работает только с включённой оплатой (PAYMENTS_ENABLED).
 */

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { EmptyState, Modal } from '@/components/ui';
import { track } from '@/lib/voronka/track';
import { TARIFY } from '@/content/tarify';
import { useSessionUser } from '@/lib/auth/session';
import { PAYMENTS_ENABLED, TARIFY_HREF } from '@/lib/tarify/config';
import { usePolnyyDostup } from '@/lib/tarify/dostup';
import { useMoyDostup } from '@/lib/tarify/moyDostup';

/**
 * Нужен ли тариф: true — нет доступа, false — доступ есть (или оплата
 * выключена), null — ещё проверяем доступ вошедшего.
 */
export function useNuzhenTarif(): boolean | null {
  const polnyy = usePolnyyDostup();
  const user = useSessionUser();
  const dostup = useMoyDostup();
  if (!PAYMENTS_ENABLED || polnyy) return false;
  if (user !== null && dostup === null) return null;
  return true;
}

export function TolkoPoTarifu({ children }: { children: ReactNode }) {
  const nuzhen = useNuzhenTarif();
  useEffect(() => {
    if (nuzhen === true) track('paywall_shown', { vid: 'po_tarifu' });
  }, [nuzhen]);
  if (nuzhen === null) return null;
  if (!nuzhen) return <>{children}</>;
  const t = TARIFY.poTarifu;
  return (
    <EmptyState
      title={t.zagolovok}
      description={t.tekst}
      action={
        <Link className="btn btn--primary" href={TARIFY_HREF} data-testid="po-tarifu">
          {t.ssylka}
        </Link>
      }
    />
  );
}

/** Окно «Работа над ошибками — по тарифу». */
export function OknoPoTarifu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = TARIFY.oshibkiPoTarifu;
  useEffect(() => {
    if (open) track('paywall_shown', { vid: 'oshibki' });
  }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.zagolovok}
      description={t.tekst}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            {TARIFY.stenaNazad}
          </button>
          <a className="btn btn--primary" href={TARIFY_HREF} data-testid="limit-tarify">
            {t.ssylka}
          </a>
        </>
      }
    />
  );
}
