'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import { Trenazher20Klient } from './Trenazher20Klient';

type Zadachi = ComponentProps<typeof Trenazher20Klient>['zadachi'];

/**
 * Тренажёр №20 без задач в HTML: модуль с задачами (bank20) и KaTeX
 * приезжают отдельным файлом сразу после загрузки страницы.
 */
export function Trenazher20Lazy({
  metody,
}: {
  metody: ComponentProps<typeof Trenazher20Klient>['metody'];
}) {
  const [zadachi, setZadachi] = useState<Zadachi | null>(null);
  const [oshibka, setOshibka] = useState(false);
  useEffect(() => {
    let zhiv = true;
    import('./bank20')
      .then((m) => zhiv && setZadachi(m.sobratZadachi20()))
      .catch(() => zhiv && setOshibka(true));
    return () => {
      zhiv = false;
    };
  }, []);
  if (zadachi !== null) return <Trenazher20Klient zadachi={zadachi} metody={metody} />;
  return (
    <p className="t-body" style={{ minHeight: 480 }} role="status">
      {oshibka ? 'Не удалось загрузить задачи. Обновите страницу.' : 'Задачи загружаются…'}
    </p>
  );
}
