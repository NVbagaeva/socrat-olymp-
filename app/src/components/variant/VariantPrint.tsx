'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useArchive } from '@/components/variant/online/useArchive';
import { povKod, povNomer } from '@/lib/povyshennye/kod';
import { usePovPrintAccess } from '@/lib/povyshennye/printAccess';
import { VARIANT_SCREEN, WORK_KINDS } from '@/content/variant';
import { katex } from '@/lib/graph/katex';
import { upgrade } from '@/lib/graph/katex-upgrade.js';
import { buildDocument } from '@/lib/sheet/sheet.js';
import { naborRazdela, naborTitle, naborVersiya } from '@/lib/povyshennye/razdely';
import { decodeSpace, encodeSpace } from '@/lib/sheet/space.js';
import { spaceOfCode } from '@/lib/variant/code';
import { loadMeta, payloadFromOpener, type PrintPayload } from '@/lib/variant/handoff';
import { kodBazy } from '@/lib/variant/baza/kod';
import {
  buildSet,
  currentVersion,
  defaultMeta,
  readCode,
  sanitizeMeta,
} from '@/lib/variant/session';
import type { Chast2Zadacha } from '@/lib/povyshennye/chast2/types';
import { variantSheetSpec, workTitle, type Mesto2, type SheetChoice } from '@/lib/variant/sheets';
import { pechatat } from '@/lib/sheet/pechat';

const CHOICES: readonly SheetChoice[] = ['uchenik', 'uchitel', 'razbor', 'vse'];

function specJson(html: string): string {
  const open = html.indexOf('<script type="application/json" id="sheet-spec">');
  const start = html.indexOf('>', open) + 1;
  const end = html.indexOf('</script>', start);
  return html.slice(start, end);
}

/** Набор: с экрана, открывшего вкладку; иначе — заново по коду. */
async function obtain(
  code: string,
  versiya: number | null,
): Promise<{
  payload: PrintPayload;
  warning: string | null;
  variantLabel?: (index: number) => string;
  /** Часть 2 по номеру версии (варианты повышенной сложности). */
  chast2?: (index: number) => readonly Chast2Zadacha[] | null;
} | null> {
  const fromScreen = payloadFromOpener(code);
  if (fromScreen !== null) return { payload: fromScreen, warning: null };
  /* Наборы разделов (повышенной сложности, ежемесячные): шапка — своя. */
  const nabor = naborRazdela(code);
  if (nabor !== null) {
    const { naborSet, naborChast2 } = await import('@/lib/povyshennye/nabor');
    const full = await naborSet(nabor);
    if (full === null) return null;
    /* Одна версия — её лист; без номера — все версии подряд. */
    const set =
      versiya === null
        ? full
        : { ...full, variants: full.variants.filter((v) => v.index === versiya) };
    if (set.variants.length === 0) return null;
    const title = naborTitle(nabor);
    const meta = { ...defaultMeta(), kind: 'custom', customTitle: title, duration: '' };
    const c2 = new Map<number, Chast2Zadacha[] | null>();
    for (const v of set.variants) c2.set(v.index, await naborChast2(nabor, v.index));
    return {
      payload: { set, meta, workTitle: title },
      warning: null,
      variantLabel: (i: number) => naborVersiya(nabor, i),
      chast2: (i: number) => c2.get(i) ?? null,
    };
  }
  /* Вариант базы: свой код и свой сборщик (lib/variant/baza). */
  if (kodBazy(code)) {
    const b = await import('@/lib/variant/baza/sborka');
    const { rasshifrovat } = await import('@/lib/variant/baza/kod');
    const kb = rasshifrovat(code, await b.zagruzitIndeks());
    if (kb === null) return null;
    const { set } = await b.sobratVariantBazy(kb.config, kb.seed, kb.zameny);
    const meta = sanitizeMeta(loadMeta());
    return { payload: { set, meta, workTitle: workTitle(meta, WORK_KINDS) }, warning: null };
  }
  const d = readCode(code);
  if (d === null) return null;
  const { set } = await buildSet(d.config, d.seed, d.zameny);
  const meta = sanitizeMeta(loadMeta());
  const now = currentVersion();
  return {
    payload: { set, meta, workTitle: workTitle(meta, WORK_KINDS) },
    warning: d.version === now ? null : VARIANT_SCREEN.codeOld(d.version, now),
  };
}

/**
 * Лист варианта для печати. Тот же шаблон, что у листов разделов:
 * buildDocument раскладывает куски, paginate.js — страницы A4 после
 * загрузки шрифтов, формулы набирает KaTeX. Готовый лист сразу уходит
 * в печать браузера: «Сохранить как PDF» — и файл на диске.
 */
export function VariantPrint() {
  const query = useSearchParams();
  const raw = query.get('list');
  const choice: SheetChoice = CHOICES.includes(raw as SheetChoice)
    ? (raw as SheetChoice)
    : 'uchenik';
  const code = query.get('kod') ?? '';
  const vRaw = Number(query.get('v'));
  /* Часть 2 на листе ученика: по странице на задание (по умолчанию),
     m2=0 — без места для решения. */
  const mesto2: Mesto2 = query.get('m2') === '0' ? 'net' : 'stranica';
  /* Чертежи к условиям части 2 у ученика — только с ch2=1. */
  const risunki2 = query.get('ch2') === '1';
  const versiya = Number.isInteger(vRaw) && vRaw >= 1 ? vRaw : null;
  const k = povNomer(code);
  const sheet = (
    <PrintSheet key={query.toString()} {...{ code, choice, versiya, mesto2, risunki2 }} />
  );
  if (k === null || choice === 'uchenik') return sheet;
  return (
    <PovPrintGate code={povKod(k)} choice={choice} version={versiya}>
      {sheet}
    </PovPrintGate>
  );
}

function PovPrintGate({
  code,
  choice,
  version,
  children,
}: {
  code: string;
  choice: SheetChoice;
  version: number | null;
  children: React.ReactNode;
}) {
  const works = useArchive();
  const canPrint = usePovPrintAccess(code, works);
  if (canPrint(choice, version)) return children;
  return (
    <p role="status">
      {choice === 'razbor'
        ? 'Разбор доступен после завершения попытки в этой версии варианта.'
        : 'Этот комплект доступен только учителю.'}
    </p>
  );
}

function PrintSheet({
  code,
  choice,
  versiya,
  mesto2,
  risunki2,
}: {
  code: string;
  choice: SheetChoice;
  versiya: number | null;
  mesto2: Mesto2;
  risunki2: boolean;
}) {
  const [spec, setSpec] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [variants, setVariants] = useState(1);
  /* Крупные рисунки (по умолчанию) плотный режим не трогает: лист
     длиннее двух страниц на вариант — цена читаемого рисунка. */
  const [figures, setFigures] = useState<'large' | 'normal'>('large');
  /* Место для решения — из хвоста кода: лист воспроизводится по адресу.
     С полем лист длиннее, плотный режим на него тоже не действует. */
  const spaceToken = spaceOfCode(code);
  const spaced = decodeSpace(spaceToken).mode !== 'none';

  /* Лист варианта строгий, а чертежи — в цветах сайта, сплошными
     линиями: и у «Собрать вариант», и у вариантов повышенной сложности.
     На ч/б печати графики различает их подпись (y = f(x), y = g(x)). */
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.sheetTheme = 'strict';
    root.dataset.sheetLayout = 'single';
    root.dataset.sheetChertezhi = 'color';
    return () => {
      delete root.dataset.sheetTheme;
      delete root.dataset.sheetLayout;
      delete root.dataset.sheetChertezhi;
      delete root.dataset.sheetFigures;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    window.sheetTypeset = (root) => upgrade(root, katex);
    obtain(code, versiya)
      .then(async (got) => {
        if (!alive) return;
        if (got === null) {
          setFailed(true);
          return;
        }
        const { payload } = got;
        const built = variantSheetSpec(payload.set, payload.meta, choice, {
          workTitle: payload.workTitle,
          showCode: true,
          ...(got.variantLabel === undefined
            ? {}
            : { variantLabel: got.variantLabel, istochnik: false }),
          ...(got.chast2 === undefined ? {} : { chast2: got.chast2, mesto2, risunki2 }),
          space: decodeSpace(spaceToken),
          spaceToken: encodeSpace(decodeSpace(spaceToken)),
        });
        const html = buildDocument(built, {});
        await import('@/lib/sheet/paginate.js');
        if (alive) {
          setWarning(got.warning);
          setVariants(payload.set.variants.length);
          setFigures(payload.meta.figures);
          document.documentElement.dataset.sheetFigures = payload.meta.figures;
          setSpec(specJson(html));
        }
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [code, choice, versiya, spaceToken, mesto2, risunki2]);

  useEffect(() => {
    if (spec === null || done) return;
    /* Лист ученика — 1–2 страницы на вариант. Не уложился — набор ещё раз
       в плотном режиме (кегль и рисунки чуть мельче, variant-sheet.css).
       Наружу (печать, проверки) отчёт пагинатора выходит только
       окончательный: промежуточный набор не виден. */
    const root = document.documentElement;
    delete root.dataset.sheetDense;
    let shown: typeof window.sheetPagination;
    /* Промежуточный отчёт виден только пагинатору: он дописывает в него
       поля сразу после присваивания, синхронно; микрозадача убирает отчёт
       раньше любого таймера и кадра, и опрос печати и проверок его не застаёт. */
    let pending: typeof window.sheetPagination;
    Object.defineProperty(window, 'sheetPagination', {
      configurable: true,
      get: () => pending ?? shown,
      set: (report: typeof window.sheetPagination) => {
        if (report === undefined) {
          shown = undefined;
          return;
        }
        /* Правило «до двух страниц на вариант» — про первую часть:
           часть 2 (по странице на задание) в счёт не идёт. */
        const chast2Pages = document.querySelectorAll(
          '#sheet-pages .sheet-page:has(.var-part2-head) ~ .sheet-page, #sheet-pages .sheet-page:has(.var-part2-head)',
        ).length;
        const tooLong =
          choice === 'uchenik' &&
          figures === 'normal' &&
          !spaced &&
          report.error === undefined &&
          (report.pages ?? 0) - chast2Pages > 2 * variants &&
          root.dataset.sheetDense === undefined;
        if (tooLong) {
          root.dataset.sheetDense = '1';
          pending = report;
          queueMicrotask(() => {
            pending = undefined;
          });
          window.setTimeout(() => window.sheetPaginate?.(), 0);
          return;
        }
        shown = report;
      },
    });
    window.sheetPagination = undefined;
    window.sheetPaginate?.();
    const timer = window.setInterval(() => {
      if (window.sheetPagination !== undefined) {
        window.clearInterval(timer);
        setDone(true);
        if (window.sheetPagination.error === undefined && warning === null) {
          void pechatat();
        }
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [spec, done, warning, choice, variants, figures, spaced]);

  return (
    <>
      <div className="var-print-bar" data-print-bar>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => void pechatat()}
          disabled={!done}
        >
          {VARIANT_SCREEN.print}
        </button>
        <span className="var-print-bar__lead">
          {failed ? VARIANT_SCREEN.codeBad : (warning ?? VARIANT_SCREEN.downloadsNote)}
        </span>
      </div>
      <div id="sheet-measure" />
      <div id="sheet-pages" />
      {spec === null ? null : (
        <script
          id="sheet-spec"
          type="application/json"
          dangerouslySetInnerHTML={{ __html: spec }}
        />
      )}
    </>
  );
}
