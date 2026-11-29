import type { Metadata } from 'next';
import { labHref, labTasksHref } from './paths';

const DESCRIPTION =
  'Интерактивная математическая лаборатория: циркуль, транспортир, развёртки многогранников, графики, вероятность — подготовка к ЕГЭ';

export const LAB_META = {
  lab: {
    title: 'Математическая лаборатория — Будет на ЕГЭ',
    description: DESCRIPTION,
    alternates: { canonical: labHref() },
    openGraph: {
      title: 'Математическая лаборатория',
      description: DESCRIPTION,
      type: 'website',
      url: labHref(),
      locale: 'ru_RU',
      siteName: 'Будет на ЕГЭ',
    },
  } satisfies Metadata,
  tasks: {
    title: 'Интерактивные задания лаборатории — Будет на ЕГЭ',
    description:
      'Задания ЕГЭ, которые решаются руками: серединный перпендикуляр циркулем, сечение куба, метод интервалов, весы-уравнение, вероятность на кубиках.',
    alternates: { canonical: labTasksHref() },
    openGraph: {
      title: 'Интерактивные задания — Математическая лаборатория',
      description: 'Десять заданий ЕГЭ с проверкой и подсказками.',
      type: 'website',
      url: labTasksHref(),
      locale: 'ru_RU',
      siteName: 'Будет на ЕГЭ',
    },
  } satisfies Metadata,
  embed: {
    title: 'Чертёж — Математическая лаборатория',
    robots: { index: false, follow: false },
  } satisfies Metadata,
};
