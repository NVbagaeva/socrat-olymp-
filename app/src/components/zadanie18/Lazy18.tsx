'use client';

import type { ComponentProps } from 'react';
import { Bank18Lazy } from './Bank18Lazy';
import { Generator18 } from './Generator18';
import { Trenazher18, type Trenazher18Props } from './Trenazher18';

/** «Тренажёр» №18: банк — файлом (Bank18Lazy), остальное — со страницы. */
export function Trenazher18Lazy(props: Omit<Trenazher18Props, 'bank'>) {
  return <Bank18Lazy>{(bank) => <Trenazher18 {...props} bank={bank} />}</Bank18Lazy>;
}

/** «Генератор» №18: банк — файлом (Bank18Lazy), темы и типы — со страницы. */
export function Generator18Lazy(props: Omit<ComponentProps<typeof Generator18>, 'bank'>) {
  return <Bank18Lazy>{(bank) => <Generator18 {...props} bank={bank} />}</Bank18Lazy>;
}
