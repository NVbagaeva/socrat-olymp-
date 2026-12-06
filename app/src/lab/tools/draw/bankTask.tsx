'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VidSnaruzhiContext, type VidSnaruzhi } from '@/components/stereo/vrashchenie/vidSnaruzhi';
import { TARIFY_HREF } from '@/lib/tarify/href';
import { registerTool } from '../../core/registry';
import type { ContextAction } from '../../core/types';
import { mozhnoNovuyu, ohranitPolyaUchitelya } from '../../bank/pravila';
import { dostupScope, sostoyanieDoski } from '../../bank/rol';
import { ostavitSvoyRakurs, useVrashchenieObshchee } from '../../core/vrashchenie';
import { otpustit, ozhivit, useZhivaya } from '../../core/zhivaya3d';
import { Kartinka, ZhivayaFigura } from '../../ui/FiguraZadachi';
import { VidUchitelya, Vrashchat } from '../../ui/VidUchitelya';
import { zadacha } from '../../bank/zadacha';
import type { SobrannayaZadacha, SsylkaZadachi } from '../../bank/types';
import '../../bank/bank.css';
/* Стили чертежей разделов, которые HTML движков ждёт от страницы раздела. */
import '@/app/zadaniya/uravnenie-s-otborom/krug14.css';
import '@/components/skhemy/skhemy.css';

/**
 * Задача из банка сайта на доске. В данных — только ссылка на задачу
 * генератора (bank/types.ts): каждый участник собирает её сам тем же
 * движком, поэтому числа у всех одни и те же, а ответа и решения в
 * данных нет. Учитель открывает их флагами — флаги расходятся всем.
 * Формулы — HTML KaTeX, чертёж — SVG движка: при увеличении резко.
 */
export interface BankTaskProps {
  ref: SsylkaZadachi;
  /** Номер задания ЕГЭ для ярлыка (без пометок «банк / новая»). */
  nomer: string;
  scope: string;
  w: number;
  h: number;
  chertezh: boolean;
  /** Ответ открыт (только учитель). */
  otvet: boolean;
  /** Сколько шагов решения открыто (только учитель). */
  shagov: number;
  /** Подсказка открыта (только учитель). */
  podskazka: boolean;
  /** Ракурс 3D-фигуры: учитель повернул — у всех так же. */
  az: number | null;
  el: number | null;
}

export const BANK_TASK = 'bankTask';
export const SHIRINA_RESHENIYA = 380;
const ZAZOR = 16;

const sZadachey = new Map<string, SobrannayaZadacha>();
const klyuch = (r: SsylkaZadachi) => JSON.stringify(r);

function useZadacha(r: SsylkaZadachi): { z: SobrannayaZadacha | null; err: string | null } {
  const key = klyuch(r);
  const [res, setRes] = useState<{ key: string; z: SobrannayaZadacha | null; err: string | null }>(
    () => ({ key, z: sZadachey.get(key) ?? null, err: null }),
  );
  useEffect(() => {
    if (sZadachey.has(key)) return undefined;
    let alive = true;
    zadacha(JSON.parse(key) as SsylkaZadachi)
      .then((z) => {
        sZadachey.set(key, z);
        if (alive) setRes({ key, z, err: null });
      })
      .catch((e: unknown) => {
        /* На доске — заглушка «Не удалось собрать задачу», причина — в консоль. */
        console.error('Задача из банка не собралась', key, e);
        if (alive) setRes({ key, z: null, err: e instanceof Error ? e.message : 'ошибка' });
      });
    return () => {
      alive = false;
    };
  }, [key]);
  const z = sZadachey.get(key) ?? (res.key === key ? res.z : null);
  return { z, err: res.key === key ? res.err : null };
}

/** Высота содержимого — в props (без записи в историю), как у «Задачи». */
function useVysota(h: number, update: (patch: Partial<BankTaskProps>, commit?: boolean) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const hRef = useRef(h);
  useEffect(() => {
    hRef.current = h;
  }, [h]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      const nh = Math.ceil(el.offsetHeight);
      if (nh > 20 && Math.abs(nh - hRef.current) > 2) update({ h: nh }, false);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);
  return ref;
}

function BankTaskView({
  id,
  p,
  update,
  selected,
}: {
  id: string;
  p: BankTaskProps;
  update: (patch: Partial<BankTaskProps>, commit?: boolean) => void;
  selected: boolean;
}) {
  const { z, err } = useZadacha(p.ref);
  const box = useVysota(p.h, update);
  /* Ученик без права вращать для всех крутит чертёж у себя: ракурс живёт
     здесь и никуда не уходит (core/vrashchenie.ts). */
  const obshchiy = useVrashchenieObshchee();
  const [svoy, setSvoy] = useState<{ az: number; el: number } | null>(null);
  const [pokolenie, setPokolenie] = useState(0);
  // Учитель разрешил вращать для всех — свой ракурс больше не нужен
  const [bylObshchiy, setBylObshchiy] = useState(obshchiy);
  if (bylObshchiy !== obshchiy) {
    setBylObshchiy(obshchiy);
    if (obshchiy) setSvoy(null);
  }
  const vidUchitelya = useCallback(() => {
    setSvoy(null);
    // Новый ключ — 3D-вид пересоздаётся и встаёт в общий ракурс
    setPokolenie((n) => n + 1);
  }, []);
  const vid = useMemo<VidSnaruzhi>(
    () => ({
      // Повёрнут у себя — повороты учителя не сбивают ракурс, пока не нажата «Вид учителя»
      vid: svoy ?? (p.az === null || p.el === null ? null : { az: p.az, el: p.el }),
      onPovorot: (az, el) => {
        const r = { az: Math.round(az * 10) / 10, el: Math.round(el * 10) / 10 };
        const tek = svoy ?? (p.az === null || p.el === null ? null : { az: p.az, el: p.el });
        if (tek !== null && Math.abs(tek.az - az) < 0.5 && Math.abs(tek.el - el) < 0.5) return;
        if (obshchiy) update(r, false);
        else setSvoy(r);
      },
    }),
    [p.az, p.el, update, obshchiy, svoy],
  );
  /* 3D-чертёж по умолчанию — картинка; «Вращать» оживляет его, живой
     бывает один на доске (core/zhivaya3d.ts). */
  const zhivaya = useZhivaya(id);
  useEffect(() => () => otpustit(id), [id]);
  // Ракурс повернули у всех (учитель) — фигура оживает, иначе поворота не видно
  const bylRakurs = useRef({ az: p.az, el: p.el });
  useEffect(() => {
    const b = bylRakurs.current;
    bylRakurs.current = { az: p.az, el: p.el };
    if ((b.az !== p.az || b.el !== p.el) && p.az !== null && p.el !== null) ozhivit(id);
  }, [id, p.az, p.el]);
  const shagi = z?.shagi ?? [];
  const pokazano = Math.min(p.shagov, shagi.length);
  const reshenie = pokazano > 0;
  return (
    <div
      ref={box}
      className="lab-bank"
      data-reshenie={reshenie || undefined}
      style={{ width: p.w + (reshenie ? SHIRINA_RESHENIYA + ZAZOR : 0) }}
    >
      <div className="lab-bank__zadacha" style={{ width: p.w }}>
        <div className="lab-bank__nomer">Задание {p.nomer}</div>
        {z === null ? (
          <p className="lab-bank__zhdu" role="status">
            {err === null
              ? 'Собираю задачу…'
              : 'Не удалось собрать задачу. Обновите страницу или замените её.'}
          </p>
        ) : (
          <>
            {p.chertezh && z.figureSvg ? (
              z.figureZhivoy ? (
                /* 3D: живая фигура крутится только у выделенной задачи — по
                   невыделенной можно писать пером, жест не уйдёт в фигуру. */
                <>
                  <figure
                    className="lab-bank__fig lab-bank__fig--3d"
                    data-zhivoy={(zhivaya && selected) || undefined}
                    data-kartinka={!zhivaya || undefined}
                    onPointerDown={zhivaya && selected ? (e) => e.stopPropagation() : undefined}
                  >
                    {zhivaya ? (
                      <VidSnaruzhiContext.Provider value={vid}>
                        <ZhivayaFigura key={pokolenie} svg={z.figureSvg} json={z.figureZhivoy} />
                      </VidSnaruzhiContext.Provider>
                    ) : (
                      <Kartinka svg={z.figureSvg} />
                    )}
                  </figure>
                  {!zhivaya ? (
                    <Vrashchat onClick={() => ozhivit(id)} />
                  ) : svoy ? (
                    <VidUchitelya onClick={vidUchitelya} />
                  ) : null}
                </>
              ) : (
                <figure
                  className="lab-bank__fig"
                  dangerouslySetInnerHTML={{ __html: z.figureSvg }}
                />
              )
            ) : null}
            <div className="lab-bank__q" dangerouslySetInnerHTML={{ __html: z.questionHtml }} />
            {p.podskazka && z.podskazka !== '' ? (
              <div className="lab-bank__podskazka">
                <span className="lab-bank__metka">Подсказка</span>
                <div dangerouslySetInnerHTML={{ __html: z.podskazka }} />
              </div>
            ) : null}
            {p.otvet ? (
              <p className="lab-bank__otvet">
                <span className="lab-bank__metka">Ответ</span>{' '}
                <b dangerouslySetInnerHTML={{ __html: z.answerHtml }} />
              </p>
            ) : null}
          </>
        )}
      </div>
      {reshenie ? (
        <aside
          className="lab-bank__reshenie"
          style={{ width: SHIRINA_RESHENIYA }}
          aria-label="Решение"
        >
          <div className="lab-bank__metka">
            Решение · шаг {pokazano} из {shagi.length}
          </div>
          <ol className="lab-bank__shagi">
            {shagi.slice(0, pokazano).map((s, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: s }} />
            ))}
          </ol>
        </aside>
      ) : null}
    </div>
  );
}

/** Ширина объекта: задача и, если открыто, решение справа. */
export const shirinaObekta = (p: Pick<BankTaskProps, 'w' | 'shagov'>): number =>
  p.w + (p.shagov > 0 ? SHIRINA_RESHENIYA + ZAZOR : 0);

const shagovVsego = (r: SsylkaZadachi): number => sZadachey.get(klyuch(r))?.shagi.length ?? 1;
const estPodskazka = (r: SsylkaZadachi): boolean =>
  (sZadachey.get(klyuch(r))?.podskazka ?? '') !== '';
const estChertezh = (r: SsylkaZadachi): boolean => Boolean(sZadachey.get(klyuch(r))?.figureSvg);

/** Задача взамен: та же позиция генератора, следующая замена. */
export function zamenit(p: BankTaskProps): Partial<BankTaskProps> | void {
  const d = dostupScope(p.scope);
  if (!mozhnoNovuyu(d)) {
    window.open(TARIFY_HREF, '_blank', 'noopener');
    return;
  }
  return {
    ref: { ...p.ref, z: p.ref.z + 1 },
    otvet: false,
    shagov: 0,
    podskazka: false,
    az: null,
    el: null,
  };
}

export default registerTool<BankTaskProps>({
  type: BANK_TASK,
  category: 'draw',
  title: 'Задача из банка',
  icon: <path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({
    ref: { n: '', t: '', s: 'mix', l: [], seed: '', k: 0, z: 0 },
    nomer: '',
    scope: '',
    w: 520,
    h: 160,
    chertezh: true,
    otvet: false,
    shagov: 0,
    podskazka: false,
    az: null,
    el: null,
  }),
  /* Привязка к верхнему краю: задача растёт вниз, колонка задач не наезжает. */
  bounds: (p) => {
    const w = shirinaObekta(p);
    return { x: -p.w / 2, y: 0, w, h: p.h };
  },
  render: ({ item, props: p, update, selected }) => {
    const w = shirinaObekta(p);
    return (
      <>
        <rect x={-p.w / 2} y={0} width={w} height={p.h} rx={14} className="lab-window" />
        <foreignObject x={-p.w / 2} y={0} width={w} height={p.h + 4} pointerEvents="none">
          <BankTaskView id={item.id} p={p} update={update} selected={selected} />
        </foreignObject>
      </>
    );
  },
  fromGuest: (chuzhoy, svoy) => ({
    ...chuzhoy,
    // Ответ и шаги открывает учитель; ракурс 3D-чертежа — тоже он, если ученикам вращать не разрешено
    props: ostavitSvoyRakurs(ohranitPolyaUchitelya(chuzhoy.props, svoy?.props), svoy?.props, ['az', 'el']),
  }),
  contextActions: (item) => {
    const p = item.props;
    const { uchitel } = sostoyanieDoski();
    const out: ContextAction<BankTaskProps>[] = [];
    if (uchitel) {
      out.push({
        kind: 'button',
        label: p.otvet ? 'Скрыть ответ' : 'Показать ответ',
        run: () => ({ otvet: !p.otvet }),
      });
      const vsego = shagovVsego(p.ref);
      if (p.shagov < vsego)
        out.push({
          kind: 'button',
          label:
            p.shagov === 0
              ? vsego > 1
                ? 'Решение по шагам'
                : 'Показать решение'
              : `Следующий шаг (${p.shagov + 1} из ${vsego})`,
          run: () => ({ shagov: p.shagov + 1 }),
        });
      if (p.shagov > 0)
        out.push({ kind: 'button', label: 'Скрыть решение', run: () => ({ shagov: 0 }) });
      if (estPodskazka(p.ref))
        out.push({
          kind: 'button',
          label: p.podskazka ? 'Скрыть подсказку' : 'Подсказка',
          run: () => ({ podskazka: !p.podskazka }),
        });
    }
    out.push({
      kind: 'button',
      label: mozhnoNovuyu(dostupScope(p.scope)) ? 'Заменить на похожую' : 'Заменить — в тарифе',
      run: () => zamenit(p),
    });
    if (estChertezh(p.ref))
      out.push({
        kind: 'button',
        label: p.chertezh ? 'Без чертежа' : 'С чертежом',
        run: () => ({ chertezh: !p.chertezh }),
      });
    out.push({ kind: 'slider', label: 'Ширина', key: 'w', min: 320, max: 900, step: 20 });
    return out;
  },
});
