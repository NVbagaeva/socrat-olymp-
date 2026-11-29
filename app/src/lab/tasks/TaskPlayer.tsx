'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import LabApp from '../ui/LabApp';
import type { LabStore } from '../core/store';
import { taskBoard } from './board';
import { decodeTask } from './share';
import { taskById } from './list';
import { TaskPanel } from './TaskPanel';
import type { Task } from './types';

/** Задание из ?task=id (стартовое) или ?t=… (учительское из ссылки). */
export default function TaskPlayer({ id, code }: { id?: string; code?: string }) {
  const [task, setTask] = useState<Task | null>(() => (id ? (taskById(id) ?? null) : null));
  const [error, setError] = useState<string | null>(id && !taskById(id) ? 'Такого задания нет' : null);
  const [round, setRound] = useState(0);
  const [store, setStore] = useState<LabStore | null>(null);

  useEffect(() => {
    if (!code) return;
    decodeTask(code)
      .then(setTask)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Ссылка на задание повреждена'));
  }, [code]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- новая доска на каждый «Начать заново»
  const board = useMemo(() => (task ? taskBoard(task) : null), [task, round]);
  const onStore = useCallback((s: LabStore) => setStore(s), []);

  if (error) return <p className="lab-task-error">{error}</p>;
  if (!task || !board) return <div className="lab-loading">Открываю задание…</div>;
  return (
    <LabApp
      key={round}
      initialBoard={board}
      noAutosave
      onStore={onStore}
      aside={<TaskPanel task={task} store={store} onRestart={() => setRound(round + 1)} />}
    />
  );
}
