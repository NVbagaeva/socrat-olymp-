'use client';

import { TARIFY } from '@/content/tarify';
import { dostupDeystvuet, useMoyDostup } from '@/lib/tarify/moyDostup';
import './ot-uchitelya.css';

/**
 * Плашка над тренажёром: доступ ученику открыл учитель с тарифом
 * «Учитель» (moy_dostup → cherez: 'uchitel'), поэтому дневного лимита
 * тренажёра у него нет. Ставит её общая лента вкладок (RazdelTabs) на
 * вкладке тренажёра; без такого доступа, без входа и с выключенной
 * оплатой не рисуется ничего.
 */
export function OtUchitelyaPlashka() {
  const dostup = useMoyDostup();
  if (dostup?.cherez !== 'uchitel' || !dostupDeystvuet(dostup)) return null;
  const t = TARIFY.otUchitelya;
  const imya = dostup.uchitel?.trim() ?? '';
  return (
    <aside className="ot-uchitelya" data-testid="ot-uchitelya" aria-label={t.metka}>
      <svg className="ot-uchitelya__znak" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
        <path d="M3 7h18v4H3zM12 7v14" />
        <path d="M12 7C10.5 4 7 4 7 5.8 7 7 9 7 12 7zM12 7c1.5-3 5-3 5-1.2C17 7 15 7 12 7z" />
      </svg>
      <div className="ot-uchitelya__tekst">
        <p className="ot-uchitelya__metka">{t.metka}</p>
        <p className="ot-uchitelya__zagolovok">{t.zagolovok}</p>
        <p className="ot-uchitelya__opisanie">{t.tekst}</p>
        {imya !== '' ? <p className="ot-uchitelya__uchitel">{t.uchitel(imya)}</p> : null}
      </div>
    </aside>
  );
}
