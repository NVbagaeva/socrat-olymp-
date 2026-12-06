import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader } from '@/components/tasks/shapka/SectionHeader';
import { RazdelTabs } from '@/components/tasks/RazdelTabs';
import { ChitayteTakzhe } from '@/components/seo/ChitayteTakzhe';
import { ZADANIE20 } from '@/content/zadanie20';
import { razdelBase } from '@/lib/paths';

/**
 * Оболочка раздела «Задачи на числа и их свойства»: общая шапка раздела
 * и липкая лента вкладок. Вызывается из layout маршрута — при переходе
 * между вкладками остаётся на месте.
 */
export function Shell20({ children }: { children: React.ReactNode }) {
  const base = razdelBase(ZADANIE20.slug);
  return (
    <AppShell active="tasks">
      <main className="app-main">
        <SectionHeader kod="chisla" />
        <RazdelTabs base={base} tabs={ZADANIE20.tabs} className="topic-tabs-row--stsena" bezPary />
        <div className="section-panel">{children}</div>
        <ChitayteTakzhe />
      </main>
    </AppShell>
  );
}
