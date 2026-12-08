/**
 * Тексты и ссылки общей оболочки сайта: шапка и подвал.
 * Отдельно от лендинга — их используют все публичные страницы.
 * Меняется здесь, в разметке текста нет.
 */

import { legalDocs, ofertaDoc } from '@/content/legal/documents';
import { HOWTO_HREF } from '@/content/howto';
import { tasksPage } from '@/content/tasks';
import { VARIANT_HREF, VARIANT_ONLAYN_HREF } from '@/content/variant';
import { ONLINE_TEXT } from '@/content/variantOnline/text';
import { levelInfo, type Level } from '@/lib/level';
import { AUTH_HREF, AUTH_IN_HEADER, REGISTRATION_OPEN } from '@/lib/auth/config';
import { LID_STRANICA_HREF } from '@/lib/lid/href';
import { SHKOLY_HREF } from '@/lib/shkoly/links';
import { TARIFY_HREF } from '@/lib/tarify/href';
import type { NavIconName } from '@/components/ui/NavIcons';
import { nomeraChasti } from '@/content/struktura';
import { EZH_HREF, href, LAB, ogeHref, OGE_TAIL, POV_HREF, USTNYY, VARIANTY_HREF } from '@/lib/paths';

export interface SiteLink {
  /**
   * Пункт верхнего меню: по нему отмечается текущий раздел — тот же id,
   * что AppShell получает в active (content/appNav.ts).
   */
  id?: string;
  label: string;
  href: string;
  /**
   * Адрес в режиме базы (lib/level.ts): «Банк заданий» тогда ведёт на
   * /baza/zadaniya/. Не задан — адрес от уровня не зависит.
   */
  hrefBase?: string;
  /** Пункт выделен тёплым акцентом (новый раздел, на который зовём). */
  akcent?: boolean;
}

/**
 * Группа пунктов меню: в широкой шапке — кнопка с выпадающим списком.
 * Бургер-меню собрано отдельно — см. site.menu.
 */
export interface NavGroup {
  id: string;
  label: string;
  items: MenuLink[];
}

export type NavItem = SiteLink | NavGroup;

/** Пункт бургер-меню: значок, название и строка-пояснение под ним. */
export interface MenuLink extends SiteLink {
  hint: string;
  icon: NavIconName;
}

/** Группа бургер-меню с подписью над списком. */
export interface MenuGroup {
  label: string;
  items: MenuLink[];
}

export function isNavGroup(item: NavItem): item is NavGroup {
  return 'items' in item;
}

/** Внешняя ссылка: открывается в новой вкладке. */
export interface ExternalLink extends SiteLink {
  external: true;
}

/* Пункты меню заведены по одному разу: широкая шапка и бургер берут
   их отсюда, поэтому названия и адреса в них не расходятся. Названия
   вариантов короче заголовков страниц — длинные в бургере переносились
   на две строки. Пояснения — из лидов самих страниц, без новых
   обещаний. */
export const LINKS = {
  bank: {
    id: 'tasks',
    label: 'Банк заданий',
    hint: 'Все задания по темам',
    href: tasksPage.href,
    hrefBase: levelInfo('base').bank,
    icon: 'tasks',
  },
  /* Раздел общий для профиля и базы — адрес от уровня не зависит. */
  ustnyy: {
    id: 'ustnyy',
    label: 'Устный счёт',
    hint: 'Приёмы, таймер и рейтинг',
    href: href(USTNYY),
    icon: 'schet',
    akcent: true,
  },
  /* Математическая лаборатория: холст с циркулем, транспортиром,
     развёртками, графиками и вероятностью (src/lab). */
  lab: {
    id: 'lab',
    label: 'Математическая лаборатория',
    hint: 'Циркуль, развёртки, графики, кубики',
    href: href(LAB),
    icon: 'compass',
  },
  sobrat: {
    id: 'variant',
    label: 'Собрать вариант',
    hint: 'Для домашней и контрольной',
    href: VARIANT_HREF,
    icon: 'variant',
  },
  onlayn: {
    id: 'onlayn',
    label: ONLINE_TEXT.nachalo.menu,
    hint: `Задания ${nomeraChasti(1)} с автопроверкой`,
    href: VARIANT_ONLAYN_HREF,
    icon: 'target',
  },
  /* Вариант базовой математики: тот же сборщик, уровень — «База». */
  baza: {
    id: 'variant-baza',
    label: 'Вариант базы',
    hint: '21 задание · отметка 2–5',
    href: levelInfo('base').variant,
    icon: 'variant',
  },
  mesyaca: {
    id: 'ezhemesyachnye',
    label: 'Варианты месяца',
    hint: 'По одному на месяц, части 1 и 2',
    href: EZH_HREF,
    icon: 'ezhemesyachnye',
  },
  slozhnye: {
    id: 'povyshennye',
    label: 'Сложные варианты',
    hint: '36 вариантов, по шесть версий',
    href: POV_HREF,
    icon: 'povyshennye',
  },
  /* Хаб «Варианты ЕГЭ»: что есть, как выглядят листы, вопросы. */
  varianty: {
    id: 'varianty-hab',
    label: 'Все варианты ЕГЭ',
    hint: 'Что есть и чем отличаются',
    href: VARIANTY_HREF,
    icon: 'variant',
  },
  /* Раздел ОГЭ 2027 — отдельный экзамен (content/oge/zadaniya.ts). В шапке
     и в бургере выделен: зовём туда девятиклассников. */
  oge: {
    id: 'oge',
    label: 'ОГЭ 2027',
    hint: 'Все 25 заданий для 9 класса',
    href: ogeHref(),
    icon: 'oge',
  },
  ogeVarianty: {
    id: 'oge-varianty',
    label: 'Варианты ОГЭ',
    hint: 'Тренировочные варианты целиком',
    href: ogeHref(OGE_TAIL.varianty),
    icon: 'variant',
  },
  howto: {
    id: 'help',
    label: 'Как пользоваться',
    hint: 'Короткий гид по сайту',
    href: HOWTO_HREF,
    icon: 'help',
  },
  /* «Учителям» ведёт на посадочную /dlya-uchitelya/: варианты с листом
     ответов, домашние, самостоятельные, контрольные. */
  uchitelyam: {
    id: 'uchitelyam',
    label: 'Учителям',
    hint: 'Самостоятельные и домашние',
    href: '/dlya-uchitelya/',
    icon: 'homework',
  },
  avtor: {
    id: 'avtor',
    label: 'Об авторе',
    hint: 'Кто делает сайт',
    href: '/about/',
    icon: 'teacher',
  },
  /* Страница с тарифами; оплата на ней пока выключена
     (lib/tarify/config.ts, PAYMENTS_ENABLED). */
  tarify: {
    id: 'tarify',
    label: 'Тарифы',
    hint: 'Что входит в доступ',
    href: TARIFY_HREF,
    icon: 'favourites',
  },
} satisfies Record<string, MenuLink>;

/**
 * Куда ведёт «Начать бесплатно». Регистрация открыта (REGISTRATION_OPEN
 * в lib/auth/config.ts) и вход показан всем — кнопка «Войти» в шапке
 * (AUTH_IN_HEADER, он же включает и сам вход) — на регистрацию. Иначе —
 * в банк заданий уровня: там занимаются бесплатно и без аккаунта, а
 * страница входа без кнопки в шапке остаётся только по прямой ссылке.
 */
export function startHref(level: Level = 'profile'): string {
  if (AUTH_IN_HEADER && REGISTRATION_OPEN) return AUTH_HREF.registraciya;
  return level === 'base' ? levelInfo('base').bank : tasksPage.href;
}

/** Telegram-канал платформы: подвал и разметка для поисковиков (lib/jsonLd.ts). */
export const TELEGRAM_HREF = 'https://t.me/budet_na_ege_math';

/** Подпись автора в подвале каждой страницы: ведёт на страницу автора. */
export const AVTOR_PODPIS = { label: 'Автор: Багаева Н. В.', href: '/about/' } as const;

export const site = {
  brand: 'Будет на ЕГЭ',

  /**
   * Пункты широкой шапки. Каждый ведёт на работающую страницу или блок.
   * Порядок — от дела к справке: сначала задания, устный счёт и
   * варианты, потом разделы о проекте, «Тарифы» последними. «Об авторе»
   * живёт в подвале и в бургере: с «Устным счётом» шапка в одну строку
   * на 1024 px иначе не помещалась.
   */
  nav: [
    /* ОГЭ — первым и коротко: отдельный экзамен, своя кнопка-плашка
       (verh-menu.css, .is-oge). */
    { ...LINKS.oge, label: 'ОГЭ' },
    LINKS.bank,
    LINKS.ustnyy,
    /* В строке шапки — короткое название: полное не помещается (docs/math-lab/DECISIONS.md, D10). */
    { ...LINKS.lab, label: 'Лаборатория' },
    /* Всё про варианты — одной группой: семь пунктов в одну строку не
       помещались даже на 1440 px, и шапка переносилась в две строки.
       Первым — главное действие, оно в списке выделено. */
    {
      id: 'varianty',
      label: 'Варианты',
      items: [
        LINKS.onlayn,
        LINKS.sobrat,
        LINKS.baza,
        LINKS.mesyaca,
        LINKS.slozhnye,
        LINKS.varianty,
      ],
    },
    LINKS.uchitelyam,
    LINKS.howto,
    LINKS.tarify,
  ] as NavItem[],

  /**
   * Бургер-меню: те же пункты, но по смыслу — главное действие
   * карточкой, дальше группы, «Тарифы» отдельной строкой.
   */
  menu: {
    glavnoe: LINKS.onlayn as MenuLink,
    /* Карточка ОГЭ — сразу под главной, своим цветом. */
    oge: LINKS.oge as MenuLink,
    ogeVarianty: LINKS.ogeVarianty as MenuLink,
    groups: [
      { label: 'Практика', items: [LINKS.bank, LINKS.ustnyy, LINKS.lab, LINKS.sobrat, LINKS.baza] },
      { label: 'Готовые варианты', items: [LINKS.mesyaca, LINKS.slozhnye, LINKS.varianty] },
      { label: 'О проекте', items: [LINKS.howto, LINKS.uchitelyam, LINKS.avtor] },
    ] as MenuGroup[],
    tarify: LINKS.tarify as MenuLink,
    akkaunt: 'Аккаунт',
  },

  /* «Войти» здесь больше нет: вход живёт в components/auth/AuthWidget и
     появляется только при включённом флаге (lib/auth/config.ts).
     «Начать бесплатно» без входа ведёт в банк заданий — платного ничего
     нет; со входом — на регистрацию. */
  headerActions: {
    signup: { label: 'Начать бесплатно', href: startHref('profile') } satisfies SiteLink,
  },

  footer: {
    copyright: '© 2026 Будет на ЕГЭ',
    /* Правовые документы — свои страницы сайта; связь — через
       Telegram-канал платформы, тот же, что на печатных листах, он
       открывается в новой вкладке. */
    links: [
      { label: legalDocs.politika.linkLabel, href: legalDocs.politika.href },
      { label: legalDocs.soglashenie.linkLabel, href: legalDocs.soglashenie.href },
      { label: 'Тарифы', href: TARIFY_HREF },
      /* Лид-магнит: вариант с ответами за почту или Telegram. */
      { label: 'Бесплатный вариант', href: LID_STRANICA_HREF },
      /* Пилот для кафедры (docs/shkoly.md). */
      { label: 'Для школ', href: SHKOLY_HREF.dlyaShkol },
      /* Подпись автора — со всех страниц на /about/ (запрос по фамилии). */
      { label: AVTOR_PODPIS.label, href: AVTOR_PODPIS.href },
      { label: 'Контакты', href: `${LINKS.avtor.href}#oa-svyaz` },
      { label: 'Telegram', href: TELEGRAM_HREF, external: true },
    ] satisfies (SiteLink | ExternalLink)[],
    /**
     * С флагом NEXT_PUBLIC_LEGAL_READY (lib/legal/prodavets.ts) подвал
     * показывает реквизиты продавца и под ними — четыре документа; из
     * общего ряда ссылок правовые тогда убираются.
     */
    pravovye: [
      { label: ofertaDoc.linkLabel, href: ofertaDoc.href },
      { label: legalDocs.politika.linkLabel, href: legalDocs.politika.href },
      { label: legalDocs.soglasie.linkLabel, href: legalDocs.soglasie.href },
      { label: legalDocs.soglashenie.linkLabel, href: legalDocs.soglashenie.href },
    ] satisfies SiteLink[],
    pravovyeLabel: 'Документы',
    /** Строка под копирайтом; ФИО — из src/content/legal/operator.json. */
    operatorLabel: 'Оператор персональных данных:',
  },
} as const;
