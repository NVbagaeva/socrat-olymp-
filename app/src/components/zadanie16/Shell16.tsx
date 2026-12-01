import { AppShell } from '@/components/layout/AppShell';
import { SectionHeader } from '@/components/tasks/shapka/SectionHeader';
import { RazdelTabs } from '@/components/tasks/RazdelTabs';
import { ZADANIE16 } from '@/content/zadanie16';
import { razdelBase } from '@/lib/paths';
import { ChitayteTakzhe } from '@/components/seo/ChitayteTakzhe';

/**
 * Оболочка раздела «Неравенство»: общая шапка раздела (SectionHeader) и
 * липкая лента вкладок (RazdelTabs). Номер, заголовок, чипы, картинка и
 * кольцо прогресса — в шапке, одинаковой у всех разделов. Вызывается из
 * layout маршрута: при переходе между вкладками остаётся на месте.
 */
export function Shell16({ children }: { children: React.ReactNode }) {
  const base = `${razdelBase(ZADANIE16.slug)}`;
  return (
    <AppShell active="tasks">
      <main className="app-main">
        <SectionHeader kod="neravenstvo" />
        <RazdelTabs base={base} tabs={ZADANIE16.tabs} className="topic-tabs-row--stsena" bezPary />
        <div className="section-panel">{children}</div>
        {/* Перелинковка: от раздела — к вариантам и генератору. */}
        <ChitayteTakzhe />
      </main>
    </AppShell>
  );
}
