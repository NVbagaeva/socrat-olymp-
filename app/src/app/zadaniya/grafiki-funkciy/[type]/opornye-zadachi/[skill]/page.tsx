import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { FunctionTopicPage } from '@/components/tasks/FunctionTopicPage';
import { PrepTasks } from '@/components/tasks/prep';
import {
  findSection,
  findSubtopic,
  prepSubtopicParams,
  SEKCIYA_GRAFIKOV,
} from '@/content/sections';
import { prepPage } from '@/content/prepSkills';
import { findPrepSkill, prepSkillIds } from '@/lib/prep';
import { OPORNYE } from '@/content/opornye';
import 'katex/dist/katex.min.css';
import '@/lib/graph/graph.css';
import '../../../../zadaniya.css';
import '../../../../[task]/section.css';
import '../../topic.css';
import '../../prep.css';
import '../../trainer.css';
import '../../configurator.css';
import { texPlain, typeset } from '@/lib/tex';
import { razdelBase } from '@/lib/paths';
import { metaRazdela } from '@/lib/seoOpisanie';
import { NOMER_GRAFIKOV, zagolovokRazdela } from '@/lib/seo';

/* Адреса перечислимы на сборке: подтемы с навыками × их навыки.
   Руками их никто не пишет — список навыков подтемы один и тот же
   везде. */
export function generateStaticParams() {
  return prepSubtopicParams().flatMap((params) =>
    prepSkillIds(params.type).map((skill) => ({ ...params, skill })),
  );
}
export const dynamicParams = false;

type Params = Promise<{ type: string; skill: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { type, skill } = await params;
  const task = SEKCIYA_GRAFIKOV;
  const subtopic = findSubtopic(task, type);
  const found = findPrepSkill(type, skill);
  return subtopic && found
    ? metaRazdela(
        zagolovokRazdela(
          NOMER_GRAFIKOV,
          subtopic.title,
          `${texPlain(found.title)}. ${prepPage.title}`,
        ),
      )
    : {};
}

/**
 * Тренажёр одного навыка.
 *
 * Рамка темы та же, что и везде: крошки, заголовок, кольцо разделов
 * и лента вкладок. Меняется только содержимое вкладки — вместо
 * списка навыков стоит экран задачи.
 */
export default async function Page({ params }: { params: Params }) {
  const { type, skill } = await params;
  const task = SEKCIYA_GRAFIKOV;
  const section = findSection(task);
  const subtopic = findSubtopic(task, type);
  const found = findPrepSkill(type, skill);
  if (!section || !subtopic || !found) {
    notFound();
  }

  const base = `${razdelBase(section.slug)}/${subtopic.id}`;

  return (
    <AppShell active="tasks">
      <FunctionTopicPage
        section={section}
        subtopic={subtopic}
        initialTab="prep"
        trail={[
          { label: prepPage.title, href: `${base}/${OPORNYE.tail}` },
          { label: texPlain(found.title), labelHtml: typeset(found.title) },
        ]}
        prep={<PrepTasks type={subtopic.id} skill={found} base={base} />}
      />
    </AppShell>
  );
}
