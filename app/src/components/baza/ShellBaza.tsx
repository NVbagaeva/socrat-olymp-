import { AppShell } from '@/components/layout/AppShell';
import { RazdelTabs } from '@/components/tasks/RazdelTabs';
import { VKLADKI_BAZY } from '@/content/baza/razdely';
import { taskBase, type ExamTask } from '@/content/tasks';
import { ChitayteTakzhe } from '@/components/seo/ChitayteTakzhe';
import { ShapkaBazy } from './ShapkaBazy';

/**
 * Оболочка задания базы — одна на все 21 задание: шапка как у разделов
 * профиля (ShapkaBazy: стеклянная плашка задания в кольце прогресса,
 * живой чертёж по касанию) и липкая лента вкладок. Вызывается из layout
 * маршрута, поэтому при переходе между вкладками остаётся на месте.
 */
export function ShellBaza({ task, children }: { task: ExamTask; children: React.ReactNode }) {
  return (
    <AppShell active="tasks" level="base">
      <main className="app-main">
        <ShapkaBazy task={task} />
        <RazdelTabs
          base={taskBase(task)}
          tabs={VKLADKI_BAZY}
          className="topic-tabs-row--stsena"
          bezPary
        />
        <div className="section-panel">{children}</div>
        {/* Перелинковка: от раздела — к вариантам и генератору. */}
        <ChitayteTakzhe level="base" />
      </main>
    </AppShell>
  );
}
