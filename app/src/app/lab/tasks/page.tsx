import type { Metadata } from 'next';
import { Shapka } from '@/components/layout/Shapka';
import { LAB_META } from '@/lab/meta';
import { labTaskHref, labTasksHref } from '@/lab/paths';
import { TASKS } from '@/lab/tasks/list';
import { TaskGate } from '@/lab/tasks/TaskGate';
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
          <h1>Интерактивные задания</h1>
          <p className="lab-gallery__lead">Задания ЕГЭ, которые решаются руками на холсте лаборатории: с проверкой, подсказками и разбором.</p>
          <ul className="lab-gallery__list">
            {TASKS.map((t) => (
              <li key={t.id}>
                <a href={labTaskHref(t.id)} className="lab-gallery__card">
                  <span className="lab-gallery__topic">
                    {t.topic}
                    {t.ege ? ` · №${t.ege}` : ''}
                  </span>
                  <strong>{t.title}</strong>
                  <span>{t.statement}</span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      }
    />
  );
}
