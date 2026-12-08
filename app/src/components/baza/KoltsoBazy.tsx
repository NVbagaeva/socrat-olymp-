'use client';

import { useMemo, type ReactNode } from 'react';
import { KoltsoVid } from '@/components/tasks/shapka/KoltsoProgressa';
import { brauzerRazdela } from '@/lib/baza/dannye';
import { skolkoOsvoeno } from '@/lib/shapka/osvoenie';

/**
 * Кольцо прогресса шапки задания базы — то же кольцо, что у разделов
 * профиля, и тот же счёт: решённые опорные задачи (исход «верно» в
 * хранилище вкладки «Опорные задачи») плюс освоенные типы тренажёра —
 * три верных подряд без подсказок (lib/shapka/osvoenie.ts). Хранилища —
 * те же объекты, что у вкладок задания (lib/baza/dannye.ts).
 */
export function KoltsoBazy({
  slug,
  tipy,
  opornye,
  children,
}: {
  slug: string;
  /** Прототипы тренажёра — они же «типы» в журнале попыток. */
  tipy: readonly string[];
  /** Ключи опорных задач задания. */
  opornye: readonly string[];
  children: ReactNode;
}) {
  const b = brauzerRazdela(slug);
  const log = b.log.use();
  const progress = b.opornye.useProgress();
  const tr = useMemo<[number, number] | null>(
    () => (tipy.length === 0 ? null : [skolkoOsvoeno(log, tipy), tipy.length]),
    [log, tipy],
  );
  const op = useMemo<[number, number] | null>(
    () =>
      opornye.length === 0
        ? null
        : [opornye.filter((id) => progress.outcomes[id] === 'right').length, opornye.length],
    [opornye, progress],
  );
  return (
    <KoltsoVid op={op} tr={tr} videl={`budetege:shapka:proyden:baza-${slug}`}>
      {children}
    </KoltsoVid>
  );
}
