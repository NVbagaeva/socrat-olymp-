'use client';

import { useEffect, useState } from 'react';

/**
 * Разбор задания работы: при первом показе грузит сборщик разборов
 * (lib/zadanie16/razborHtml.ts — отдельный кусок JS) и набирает
 * решение в браузере. Пока грузится — строка «Загружаем разбор…».
 */
export function Razbor16({ id, otvet }: { id: string; otvet: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [oshibka, setOshibka] = useState(false);
  useEffect(() => {
    let zhivoy = true;
    import('@/lib/zadanie16/razborHtml')
      .then((m) => {
        if (zhivoy) setHtml(m.razborHtml16(id, otvet) ?? '');
      })
      .catch(() => {
        if (zhivoy) setOshibka(true);
      });
    return () => {
      zhivoy = false;
    };
  }, [id, otvet]);
  if (oshibka) {
    return <p className="z16-zad__razbor-status">Разбор не загрузился — обновите страницу.</p>;
  }
  if (html === null) {
    return <p className="z16-zad__razbor-status">Загружаем разбор…</p>;
  }
  return <div className="z16-razbor" dangerouslySetInnerHTML={{ __html: html }} />;
}
