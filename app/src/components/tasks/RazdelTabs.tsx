'use client';

import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Tabs } from '@/components/ui';
import type { RazdelTab } from '@/content/vkladki';
import { VKLADKA_KARTOCHKI } from '@/content/kartochkiUi';
import { NOMERA_S_KARTOCHKAMI } from '@/content/kartochki/spisok';
import { nomerPoKodu } from '@/lib/paths';
import type { TutorMaterial } from '@/content/sections';
import { TutorMenu } from './TutorMenu';
import { TabsRow } from './TabsRow';
import { useVkladkaPerehod } from './useVkladkaPerehod';
import { sessionText } from './session/text';
import { hasActiveScope, scopeOfPath } from '@/lib/trainerSession/scope';
import { useActiveTrainerScopes } from '@/lib/trainerSession/store';
import { VkladkaIkonka } from './VkladkaIkonka';
import { EtoZheV } from '@/components/level/EtoZheV';
import { OtUchitelyaPlashka } from '@/components/tarify/OtUchitelyaPlashka';
import { levelInfo, LEVELS } from '@/lib/level';

export interface RazdelTabsProps {
  /** Адрес раздела без хвоста: /zadaniya/4, /zadaniya/stereometriya/konus. */
  base: string;
  tabs: readonly RazdelTab[];
  /** Материалы для репетитора. Не заданы — меню в ленте нет. */
  tutors?: { title: string; items: readonly TutorMaterial[] };
  /**
   * Хвост адреса, на котором меню материалов открывается сразу.
   * Задан — заход по ссылке на материалы открывает первую вкладку
   * с раскрытым меню.
   */
  tutorsTail?: string;
  /**
   * Слева в строке ленты, прилипает вместе с ней: плашка «раздел ▾»
   * с меню разделов (RazdelyNav), как у №12.
   */
  before?: ReactNode;
  /** Модификатор строки ленты, общий для обеих копий (TabsRow). */
  className?: string;
  /**
   * Плашка «Это же в базе» уже стоит в шапке раздела (SectionHeader):
   * над лентой её не повторять.
   */
  bezPary?: boolean;
}

/**
 * Лента вкладок раздела — одна на все задания.
 *
 * Раньше у №3, №4, №5, №8 и подтем №12 были свои ленты с одинаковой
 * логикой и почти одинаковым оформлением; они разъезжались при каждой
 * правке. Теперь лента одна, а разделы отличаются только списком
 * вкладок в конфиге.
 *
 * Вкладки — ссылки, а не кнопки: каждая живёт в адресе, поэтому
 * работают «назад» и «вперёд», ссылку можно отправить, а открыть
 * в новой вкладке браузера — обычным способом.
 *
 * Активна та вкладка, чей хвост стоит в адресе; если хвоста нет —
 * та, что живёт на самом адресе раздела. Сравнение по хвосту, а не
 * по вхождению строки: иначе «trenazher» нашёлся бы и внутри
 * «trenazher/uznay-metod».
 */
/**
 * Вкладка «Карточки» встаёт после «Теории» сама: у номера есть колода
 * (content/kartochki/NN-*.ts) — в его ленте есть и вкладка. Конфиги
 * вкладок номеров о ней не знают.
 */
function sKartochkami(base: string, tabs: readonly RazdelTab[]): readonly RazdelTab[] {
  /* Адрес раздела — по коду: номер колоды — номер хранения раздела. */
  const kod = base.match(/^\/zadaniya\/([a-z0-9-]+)$/)?.[1];
  const nomer = kod === undefined ? undefined : String(nomerPoKodu(kod) ?? '');
  if (nomer === undefined || !NOMERA_S_KARTOCHKAMI.includes(nomer)) return tabs;
  if (tabs.some((tab) => tab.id === VKLADKA_KARTOCHKI.id)) return tabs;
  const teoriya = tabs.findIndex((tab) => tab.id === 'teoriya');
  const kuda = teoriya === -1 ? tabs.length : teoriya + 1;
  return [...tabs.slice(0, kuda), VKLADKA_KARTOCHKI, ...tabs.slice(kuda)];
}

/**
 * Плашка «Это же в базе / в профиле» встаёт над лентой сама — на
 * адресе самого задания (/zadaniya/4, /baza/zadaniya/5), если у номера
 * есть пара на другом уровне. Оболочки разделов о ней не знают.
 */
function paraUrovnya(base: string): ReactNode {
  for (const level of LEVELS) {
    const prefix = `${levelInfo(level).bankBase}/`;
    const hvost = base.startsWith(prefix) ? base.slice(prefix.length) : '';
    /* Профиль — по коду раздела, база — по номеру; пара — по номеру хранения. */
    const slug = level === 'profile' ? String(nomerPoKodu(hvost) ?? '') : hvost;
    if (/^\d+$/.test(slug)) return <EtoZheV level={level} slug={slug} />;
  }
  return null;
}

export function RazdelTabs({
  base,
  tabs: svoi,
  tutors,
  tutorsTail,
  before,
  className,
  bezPary = false,
}: RazdelTabsProps) {
  const tabs = sKartochkami(base, svoi);
  const pathname = usePathname();
  /* Узел ленты нужен меню материалов. Активную вкладку в видимую часть
     ленты подводит общая строка (TabsRow). */
  const strip = useRef<HTMLDivElement>(null);
  /* Плавный переход между вкладками (styles/perehody.css). */
  const perehod = useVkladkaPerehod();
  const tail = pathname.replace(base, '').replace(/^\/+/, '');
  /* Адрес известен и на сборке, поэтому разметка сервера и первая
     отрисовка совпадают. */
  const [menu, setMenu] = useState(tutorsTail !== undefined && tail === tutorsTail);

  const active =
    tabs.find((tab) => tab.tail !== '' && tail.startsWith(tab.tail)) ??
    tabs.find((tab) => tab.tail === '');

  /* Метка на вкладке тренажёра: в нём осталась незавершённая
     тренировка. У раздела бывает второй тренажёр со своим разделом
     сессии (№14: …/okruzhnost/trenazher/ → «14:okruzhnost») — его
     тренировка метит свою вкладку, а не общий «Тренажёр». */
  const sessions = useActiveTrainerScopes();
  const tabScope = (tab: RazdelTab): string | null =>
    tab.id === 'trenazher'
      ? scopeOfPath(base)
      : tab.tail.endsWith('trenazher/')
        ? scopeOfPath(`${base}/${tab.tail}`)
        : null;
  const scopyVkladok = tabs.map(tabScope).filter((sc): sc is string => sc !== null);
  const trainerActive = (tab: RazdelTab): boolean => {
    const sc = tabScope(tab);
    return (
      sc !== null &&
      hasActiveScope(
        sessions.filter((s) => s === sc || !scopyVkladok.includes(s)),
        sc,
      )
    );
  };

  const lenta = (
    <Tabs
      className="tabs--lenta"
      label="Разделы темы"
      value={active?.id ?? ''}
      onLinkClick={perehod}
      items={tabs.map((tab) => ({
        id: tab.id,
        label: tab.label,
        icon: tab.icon === undefined ? undefined : <VkladkaIkonka name={tab.icon} />,
        href: `${base}/${tab.tail}`,
        ...(trainerActive(tab) ? { badge: sessionText.menuDot } : {}),
      }))}
    />
  );

  /* Плашка ленты — одна и та же обёртка в обоих случаях: и когда
     меню материалов есть, и когда его нет. Иначе оформление плашки
     пришлось бы описывать дважды. */
  const para = bezPary ? null : paraUrovnya(base);
  /* На вкладке тренажёра — плашка «Подарок от учителя»: у ученика учителя
     с тарифом «Учитель» дневного лимита нет. */
  const otUchitelya = active?.tail.includes('trenazher/') ? <OtUchitelyaPlashka /> : null;
  if (tutors === undefined) {
    return (
      <>
        {para}
        <TabsRow {...(className === undefined ? {} : { className })}>
          {() => (
            <>
              {before}
              <div className="topic-tabs">{lenta}</div>
            </>
          )}
        </TabsRow>
        {otUchitelya}
      </>
    );
  }

  return (
    <>
      {para}
      <TutorMenu
        items={[...tutors.items]}
        label={tutors.title}
        open={menu}
        onOpenChange={setMenu}
        stripRef={strip}
        before={before}
        {...(className === undefined ? {} : { className })}
      >
        {lenta}
      </TutorMenu>
      {otUchitelya}
    </>
  );
}
