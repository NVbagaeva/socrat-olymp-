import Link from 'next/link';
import { LidForma } from '@/components/lid/LidForma';
import { labTasksHref } from '@/lab/paths';
import { levelInfo, type Level } from '@/lib/level';
import { UCHITELYU_HREF, VARIANT, VARIANTY_HREF, VARIANTY_ONLAYN_HREF, href } from '@/lib/paths';
import './chitayte-takzhe.css';

interface Ssylka {
  label: string;
  hint: string;
  href: string;
}

/* Ссылки внизу раздела: от задания — к вариантам, генератору и
   материалам. Анкоры — словами, которыми их ищут, а не «подробнее». */
function ssylki(level: Level): Ssylka[] {
  if (level === 'base') {
    return [
      {
        label: 'Вариант ЕГЭ по базовой математике',
        hint: '21 задание, отметка от 2 до 5',
        href: levelInfo('base').variant,
      },
      {
        label: 'Варианты ЕГЭ по профильной математике',
        hint: 'если готовитесь к профилю',
        href: VARIANTY_HREF,
      },
      {
        label: 'Материалы для учителя',
        hint: 'листы с ответами, домашние и контрольные',
        href: UCHITELYU_HREF,
      },
    ];
  }
  return [
    {
      label: 'Варианты ЕГЭ по профильной математике',
      hint: 'с ответами и решениями, онлайн и на печать',
      href: VARIANTY_HREF,
    },
    {
      label: 'Собрать вариант с этим заданием',
      hint: 'генератор: до 10 вариантов и лист учителя',
      href: href(VARIANT),
    },
    {
      label: 'Решить вариант ЕГЭ онлайн',
      hint: 'автопроверка, первичный и тестовый балл',
      href: VARIANTY_ONLAYN_HREF,
    },
    {
      label: 'Интерактивные задания',
      hint: 'решаются руками на холсте лаборатории',
      href: labTasksHref(),
    },
    {
      label: 'Материалы для учителя',
      hint: 'домашние, самостоятельные, контрольные',
      href: UCHITELYU_HREF,
    },
  ];
}

/**
 * «Читайте также» внизу каждого раздела банка (оболочки разделов,
 * ShellBaza): перелинковка от заданий к вариантам и генератору.
 * Перед ним у профиля — форма лид-магнита (docs/lid-magnit.md): вариант
 * профиля в PDF; база не продаётся, ей форма не нужна.
 */
export function ChitayteTakzhe({ level = 'profile' }: { level?: Level }) {
  return (
    <>
      {level === 'profile' ? <LidForma mesto="razdel" /> : null}
      <nav className="chit-takzhe" aria-labelledby="chit-takzhe-h">
        <h2 className="chit-takzhe__h" id="chit-takzhe-h">
          Читайте также
        </h2>
        <ul className="chit-takzhe__list">
          {ssylki(level).map((s) => (
            <li key={s.href}>
              <Link className="chit-takzhe__link" href={s.href}>
                <span className="chit-takzhe__label">{s.label}</span>
                <span className="chit-takzhe__hint">{s.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
