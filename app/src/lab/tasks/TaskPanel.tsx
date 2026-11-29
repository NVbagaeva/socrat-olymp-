'use client';

import { useState } from 'react';
import type { LabStore } from '../core/store';
import { track } from '../core/analytics';
import { labTasksHref } from '../paths';
import { runCheck } from './check';
import { typesetText } from '@/lib/tex';
import 'katex/dist/katex.min.css';
import type { Check, Task } from './types';

function needsAnswer(c: Check): boolean {
  if (c.kind === 'answer') return true;
  if (c.kind === 'all' || c.kind === 'any') return c.of.some(needsAnswer);
  return false;
}

export function TaskPanel({ task, store, onRestart }: { task: Task; store: LabStore | null; onRestart: () => void }) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [hints, setHints] = useState(0);
  const [solved, setSolved] = useState(false);
  const withAnswer = needsAnswer(task.check);

  const check = () => {
    if (!store) return;
    const r = runCheck(task.check, store.getState().board, answer);
    setResult(r);
    if (r.ok && !solved) {
      setSolved(true);
      track('task_solved');
    }
  };

  return (
    <div className="lab-task">
      <a className="lab-task__back" href={labTasksHref()}>
        ← Все задания
      </a>
      <p className="lab-task__topic">
        {task.topic}
        {task.ege ? ` · задание ${task.ege} ЕГЭ` : ''}
      </p>
      <h2>{task.title}</h2>
      <p className="lab-task__text" dangerouslySetInnerHTML={{ __html: typesetText(task.statement) }} />
      {withAnswer && (
        <label className="lab-task__answer">
          <span>{task.answerLabel ?? 'Ответ'}</span>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter') check();
            }}
            inputMode={task.check.kind === 'answer' && task.check.number !== undefined ? 'decimal' : 'text'}
            autoComplete="off"
          />
        </label>
      )}
      <div className="lab-task__btns">
        <button type="button" className="lab-btn" onClick={check}>
          Проверить
        </button>
        <button type="button" className="lab-btn lab-btn--ghost" disabled={hints >= task.hints.length} onClick={() => setHints(hints + 1)}>
          Подсказка{task.hints.length ? ` (${Math.min(hints, task.hints.length)}/${task.hints.length})` : ''}
        </button>
      </div>
      {result && (
        <p className={result.ok ? 'lab-task__res is-ok' : 'lab-task__res is-bad'} role="status">
          {result.message}
        </p>
      )}
      {hints > 0 && (
        <ol className="lab-task__hints">
          {task.hints.slice(0, hints).map((h, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: typesetText(h) }} />
          ))}
        </ol>
      )}
      {solved && task.solution && (
        <section className="lab-task__solution">
          <h3>Разбор</h3>
          <p dangerouslySetInnerHTML={{ __html: typesetText(task.solution) }} />
        </section>
      )}
      <button type="button" className="lab-link" onClick={onRestart}>
        Начать заново
      </button>
    </div>
  );
}
