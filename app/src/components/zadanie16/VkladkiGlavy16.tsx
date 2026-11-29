'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface PanelGlavy16 {
  id: string;
  label: string;
  /** Содержимое вкладки, набранное на сервере. */
  telo: ReactNode;
}

/**
 * Вкладки внутри главы теории №16: «Теория» · «Разбор» ·
 * «Тренировочная работа». Переключают содержимое на месте, адрес не
 * меняется: верхняя лента раздела (RazdelTabs) живёт в адресе, а эта —
 * внутри одной главы на длинной странице. Панель строится при первом
 * открытии и дальше остаётся в разметке (hidden): «Разбор» и
 * «Тренировочная работа» весят в разы больше «Теории» (№19: глава
 * метода ≈1 МБ HTML, из них видимая теория — четверть), и строить их
 * все сразу на телефоне дорого. Стрелки ←/→ переходят между
 * вкладками, как в шаблоне WAI-ARIA Tabs.
 */
export function VkladkiGlavy16({ paneli }: { paneli: readonly PanelGlavy16[] }) {
  const [aktivnaya, setAktivnaya] = useState(paneli[0]?.id ?? '');
  /* Открытые хоть раз панели: их содержимое уже построено. */
  const [otkrytye, setOtkrytye] = useState<ReadonlySet<string>>(() => new Set([aktivnaya]));
  if (!otkrytye.has(aktivnaya)) setOtkrytye(new Set(otkrytye).add(aktivnaya));
  const uid = useId().replace(/:/g, '');
  const knopki = useRef<(HTMLButtonElement | null)[]>([]);

  function klavisha(e: KeyboardEvent, i: number) {
    const shag = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (shag === 0) return;
    e.preventDefault();
    const j = (i + shag + paneli.length) % paneli.length;
    const p = paneli[j];
    if (p) {
      setAktivnaya(p.id);
      knopki.current[j]?.focus();
    }
  }

  return (
    <div className="z16-vkl">
      <div className="z16-vkl__lenta" role="tablist">
        {paneli.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => {
              knopki.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${uid}-t-${p.id}`}
            aria-selected={p.id === aktivnaya}
            aria-controls={`${uid}-p-${p.id}`}
            tabIndex={p.id === aktivnaya ? 0 : -1}
            className={p.id === aktivnaya ? 'z16-vkl__knopka is-active' : 'z16-vkl__knopka'}
            onClick={() => setAktivnaya(p.id)}
            onKeyDown={(e) => klavisha(e, i)}
          >
            {p.label}
          </button>
        ))}
      </div>
      {paneli.map((p) => (
        <div
          key={p.id}
          role="tabpanel"
          id={`${uid}-p-${p.id}`}
          aria-labelledby={`${uid}-t-${p.id}`}
          hidden={p.id !== aktivnaya}
          className="z16-vkl__panel"
        >
          {otkrytye.has(p.id) ? p.telo : null}
        </div>
      ))}
    </div>
  );
}
