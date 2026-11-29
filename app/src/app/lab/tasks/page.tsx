import type { Metadata } from 'next';
import { Shapka } from '@/components/layout/Shapka';
import { LAB_META } from '@/lab/meta';
import { labTaskHref, labTasksHref } from '@/lab/paths';
import { TASKS } from '@/lab/tasks/list';
import { TaskGate } from '@/lab/tasks/TaskGate';
import { typeset } from '@/lib/tex';
import 'katex/dist/katex.min.css';
import '../lab-page.css';
import './tasks.css';

export const metadata: Metadata = LAB_META.tasks;

/** Галерея интерактивных заданий; ?task=… или ?t=… открывает задание (TaskGate). */
export default function LabTasksPage() {
  return (
    <TaskGate
      header={<Shapka currentHref={labTasksHref()} />}
      gallery={
        <main className="lab-gallery">
          <p className="lab-gallery__kicker">Математическая лаборатория</p>
          <h1>Интерактивные задания</h1>
          <p className="lab-gallery__lead">Задания ЕГЭ, которые решаются руками на холсте лаборатории: с проверкой, подсказками и разбором.</p>
          <ul className="lab-gallery__list">
            {TASKS.map((t) => (
              <li key={t.id}>
                <a href={labTaskHref(t.id)} className="lab-gallery__card" data-topic={t.topic}>
                  <span className="lab-gallery__head">
                    <span className="lab-gallery__topic">{t.topic}</span>
                    {t.ege ? <span className="lab-gallery__ege">№{t.ege}</span> : null}
                  </span>
                  <strong className="lab-gallery__title">{t.title}</strong>
                  <span className="lab-gallery__text" dangerouslySetInnerHTML={{ __html: typeset(t.statement) }} />
                  <span className="lab-gallery__go">
                    Решать на доске <span aria-hidden="true">→</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      }
    />
  );
}
