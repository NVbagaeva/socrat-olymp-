'use client';

import { useEffect, useState } from 'react';
import { Trenazher19Klient, type Zadanie19Bank } from './Trenazher19Klient';

/**
 * Тренажёр №19 без банка в HTML: модуль с заданиями (bank19) и KaTeX
 * приезжают отдельным файлом сразу после загрузки страницы. Пока его
 * нет — место под настройку тренировки, чтобы страница не прыгала.
 */
export function Trenazher19Lazy({ base }: { base: string }) {
  const [bank, setBank] = useState<Zadanie19Bank[] | null>(null);
  const [oshibka, setOshibka] = useState(false);
  useEffect(() => {
    let zhiv = true;
    import('./bank19')
      .then((m) => zhiv && setBank(m.sobratBank19()))
      .catch(() => zhiv && setOshibka(true));
    return () => {
      zhiv = false;
    };
  }, []);
  if (bank !== null) return <Trenazher19Klient base={base} bank={bank} />;
  return (
    <p className="t-body" style={{ minHeight: 480 }} role="status">
      {oshibka ? 'Не удалось загрузить задания. Обновите страницу.' : 'Задания загружаются…'}
    </p>
  );
}
