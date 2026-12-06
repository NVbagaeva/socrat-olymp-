import Image from 'next/image';
import Link from 'next/link';
import { AppShell } from '@/components/layout/AppShell';
import { RisunokRazdela, StsenaShapka, tabletkiRazdela } from '@/components/tasks/stsena';
import { STSENA } from '@/content/stsena';
import { SHAPKA_TEKSTY, SHAPKI } from '@/content/shapki';
import { SectionHeader } from './shapka/SectionHeader';
import { taskBase, taskParts, tasksPage, type ExamTask } from '@/content/tasks';
import { VKLADKI_ZAGLUSHKI } from '@/content/vkladki';
import { assetUrl } from '@/lib/assetUrl';
import { RazdelTabs } from './RazdelTabs';
import { href } from '@/lib/paths';

/** «Задание №15. Стереометрия» — заголовок заглушки. */
export function stubTitle(task: ExamTask): string {
  return `Задание №${Number(task.no)}. ${task.name}`;
}

/**
 * Страница неоткрытого задания: /zadaniya/{slug}/.
 *
 * Устроена как раздел — общая шапка раздела (SectionHeader), липкая лента
 * вкладок, — чтобы открытие раздела не меняло каркас страницы: вместо
 * карточки «Раздел в разработке» встанет содержимое вкладок. В шапке —
 * мотив раздела, нарисованный кодом; ниже, в карточке, остаётся та же
 * иконка, что на плашке банка, только крупнее.
 */
export function TaskStub({ task }: { task: ExamTask }) {
  const part = taskParts.find((item) => item.part === task.part) ?? taskParts[0];
  const partHref = task.part === 1 ? tasksPage.href : href(tasksPage.href, `?part=${task.part}`);
  const { stub } = tasksPage;

  return (
    <AppShell active="tasks">
      <main className="app-main">
        {task.kod !== undefined && SHAPKI[task.kod] !== undefined ? (
          <SectionHeader kod={task.kod} />
        ) : (
          <StsenaShapka
            crumbs={[
              { label: stub.crumb, href: tasksPage.href },
              { label: part.title, href: partHref },
              {
                label: `Задание №${Number(task.no)}`,
                poisk: SHAPKA_TEKSTY.krohaPoisk(Number(task.no), task.name),
              },
            ]}
            title={stubTitle(task)}
            tabletki={tabletkiRazdela({ chast: stub.badge })}
            media={<RisunokRazdela no={task.slug} label={`${STSENA.oblozhka}: ${task.name}`} />}
          />
        )}

        <RazdelTabs
          base={taskBase(task)}
          tabs={VKLADKI_ZAGLUSHKI}
          className="topic-tabs-row--stsena"
          bezPary
        />

        <div className="section-panel">
          <section className="task-stub" aria-labelledby="task-stub-title">
            <div className="task-stub__art">
              {/* Иллюстрация — декор: название задания стоит рядом. */}
              <Image
                src={assetUrl(`/images/task-${task.no}.${task.icon ?? 'webp'}`)}
                alt=""
                width={240}
                height={240}
              />
            </div>
            <div className="task-stub__text">
              <h2 id="task-stub-title" className="t-h4">
                {stub.title}
              </h2>
              <p className="task-stub__lead">{stub.text}</p>
              <Link className="btn btn--primary task-stub__cta" href={partHref}>
                {stub.action}
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M5 12h13M12 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </section>
        </div>
      </main>
    </AppShell>
  );
}
