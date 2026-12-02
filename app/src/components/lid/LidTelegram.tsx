'use client';

/**
 * Путь «через Telegram» на /besplatnyy-variant/: кнопка открывает канал
 * в новой вкладке, пишет событие lead_telegram и показывает кнопку на
 * PDF. Почту и телефон не берём — согласие не нужно. Работает и без
 * флага лид-магнита: на странице не бывает тупика.
 */

import { useState } from 'react';
import { LID_PDF_HREF, LID_PDF_TEXT, LID_TELEGRAM } from '@/content/lidMagnit';
import { LID_STRANICA as T } from '@/content/lidStranica';
import { track } from '@/lib/voronka/track';

export function LidTelegram() {
  const [podpisalsya, setPodpisalsya] = useState(false);
  return (
    <div className="bv__tg">
      <a
        className="btn btn--secondary btn--lg"
        href={LID_TELEGRAM}
        target="_blank"
        rel="noopener"
        data-testid="lid-telegram"
        onClick={() => {
          if (!podpisalsya) track('lead_telegram', { mesto: 'stranica' });
          setPodpisalsya(true);
        }}
      >
        {T.telegram.knopka}
      </a>
      {podpisalsya && (
        <div className="lid__gotovo" role="status" data-testid="lid-telegram-gotovo">
          <p>{T.telegram.posle}</p>
          <a
            className="btn btn--primary btn--lg"
            href={LID_PDF_HREF}
            target="_blank"
            rel="noopener"
            data-testid="lid-pdf"
          >
            {LID_PDF_TEXT.otkryt}
          </a>
        </div>
      )}
    </div>
  );
}
