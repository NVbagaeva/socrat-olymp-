'use client';

/**
 * Карточка лимита бесплатного доступа поверх экрана (lib/tarify/limity.ts):
 * «На сегодня бесплатные задачи закончились» в тренажёре и «Бесплатный
 * вариант уже решён» у варианта онлайн. Закрыть её — уйти назад: задача
 * сверх лимита не решается. Прячется сама, если у человека есть доступ
 * (тариф, пробный, от учителя) — например, вошёл или оплатил в другой вкладке.
 */

import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Modal } from '@/components/ui';
import { TARIFY } from '@/content/tarify';
import { TARIFY_HREF } from '@/lib/tarify/config';
import { useSessionUser } from '@/lib/auth/session';
import { usePolnyyDostup } from '@/lib/tarify/dostup';
import { useMoyDostup } from '@/lib/tarify/moyDostup';
import type { VidLimita } from '@/lib/tarify/limity';
import { track } from '@/lib/voronka/track';

function nazad(): void {
  if (window.history.length > 1) window.history.back();
  else window.location.assign('/');
}

function LimitStena({ vid }: { vid: VidLimita }) {
  const polnyy = usePolnyyDostup();
  const user = useSessionUser();
  const dostup = useMoyDostup();
  /* Вошедшему — только когда доступ уже известен: у кого тариф, карточку не видят даже мельком. */
  const izvestno = user === null || dostup !== null;
  const pokazana = izvestno && !polnyy;
  useEffect(() => {
    if (pokazana) track('paywall_shown', { vid });
  }, [pokazana, vid]);
  const t =
    vid === 'trenazher'
      ? TARIFY.stena
      : vid === 'opornye'
        ? TARIFY.stenaOpornye
        : TARIFY.stenaVariant;
  return (
    <Modal
      open={pokazana}
      onClose={nazad}
      title={t.zagolovok}
      description={t.tekst}
      className="limit-stena"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={nazad}>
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

/** Поставить карточку на страницу; вернуть функцию, которая её уберёт. */
export function smontirovat(vid: VidLimita): () => void {
  const host = document.createElement('div');
  host.dataset.limit = vid;
  document.body.appendChild(host);
  const root = createRoot(host);
  root.render(<LimitStena vid={vid} />);
  return () => {
    root.unmount();
    host.remove();
  };
}
