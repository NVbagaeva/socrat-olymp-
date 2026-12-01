'use client';

import type { LabStore } from '../core/store';
import { BANK_TASK, type BankTaskProps } from '../tools/draw/bankTask';
import type { NomerBanka, SsylkaZadachi } from './types';

/** Место для решения под каждой задачей колонки (мировые единицы). */
export const MESTO_POD_RESHENIE = 260;
const VYSOTA_SNACHALA = 220;

export function propsZadachi(
  nomer: NomerBanka,
  ref: SsylkaZadachi,
  w?: number,
): Partial<BankTaskProps> {
  return { ref, nomer: nomer.nomer, scope: nomer.scope, ...(w === undefined ? {} : { w }) };
}

/** Узкий экран (телефон): задача по ширине видимой части, без выделения. */
const UZKIY = 768;

/**
 * Вставить задачи колонкой в видимую часть доски: первая — у верха
 * видимой области, под каждой — место для решения. Высоты задач
 * становятся известны, когда они собрались, — колонка выравнивается
 * (без записи в историю: «Отменить» убирает вставку целиком).
 */
export function vstavitKolonkoy(
  store: LabStore,
  zadachi: { nomer: NomerBanka; ref: SsylkaZadachi }[],
): string[] {
  if (zadachi.length === 0) return [];
  const st = store.getState();
  const vp = st.board.viewport;
  const zoom = vp.zoom || 1;
  const c = store.viewCenter();
  /* Верх задачи — в верхней трети видимой части, но не выше 170 px от
     края экрана: над задачей остаётся место для её панели действий. */
  const top = Math.max((170 - vp.y) / zoom, c.y - Math.min((st.screen.h / zoom) * 0.3, 220));
  const uzkiy = st.screen.w < UZKIY;
  const w = uzkiy ? Math.round(Math.min(520, Math.max(300, st.screen.w / zoom - 24))) : undefined;
  const ids: string[] = [];
  store.beginGesture();
  try {
    zadachi.forEach((z, i) => {
      ids.push(
        store.addItem({
          type: BANK_TASK,
          x: c.x,
          y: top + i * (VYSOTA_SNACHALA + MESTO_POD_RESHENIE),
          props: propsZadachi(z.nomer, z.ref, w),
        }),
      );
    });
  } finally {
    store.endGesture();
  }
  /* На телефоне панель действий закрыла бы задачу: выделение — тапом. */
  store.select(uzkiy ? [] : ids.slice(0, 1));
  if (ids.length > 1) vyrovnyat(store, ids);
  return ids;
}

/** Колонка по настоящим высотам (несколько попыток, пока задачи собираются). */
function vyrovnyat(store: LabStore, ids: string[], popytka = 0, zhdu = new Map<string, number>()) {
  window.setTimeout(
    () => {
      const items = ids.map((id) => store.itemById(id));
      if (items.some((i) => i === undefined)) return;
      /* Задачу уже двигали руками — колонку больше не трогаем. */
      if (items.some((it) => zhdu.has(it!.id) && Math.abs(zhdu.get(it!.id)! - it!.y) > 0.5)) return;
      let y = items[0]!.y;
      const patches = new Map<string, { y: number }>();
      items.forEach((it, i) => {
        if (i > 0 && Math.abs(it!.y - y) > 1) patches.set(it!.id, { y });
        zhdu.set(it!.id, i > 0 ? y : it!.y);
        const h = Number((it!.props as { h?: number }).h ?? VYSOTA_SNACHALA) * (it!.scale || 1);
        y += h + MESTO_POD_RESHENIE;
      });
      if (patches.size > 0) store.updateItems(patches, false);
      if (popytka < 6) vyrovnyat(store, ids, popytka + 1, zhdu);
    },
    400 + popytka * 300,
  );
}
