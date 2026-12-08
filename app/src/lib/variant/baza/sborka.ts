/**
 * Сборка варианта базы в браузере: настройки + seed + замены → тот же
 * `VariantSet`, что у профиля, — с ним работают предпросмотр и листы
 * печати (/variant/pechat/). Задачи — банк базы (lib/baza/bank.ts):
 * файлы прототипов и решатели грузит lib/baza/dannye.ts, как тренажёр.
 *
 * Детерминирована, как у профиля (lib/variant/build.ts): задание k
 * варианта v берёт прототип и задачу по зерну «seed:v:k:замена», в
 * параллельных вариантах прототип общий с вариантом 1, задачи партии
 * не повторяются. Выбор прототипа — по группам задания (подтипам).
 */

import { rngOf } from '@/lib/vychisleniya/rng';
import { klyuchZadachi } from '@/lib/baza/bank';
import { otvetBazy, razborBazy, uslovieSRisunkom } from '@/lib/baza/listBazy';
import { dataUrl } from '@/lib/dataUrl';
import { tipOtpechatka } from '@/lib/baza/secret';
import { answerHtml, hintSteps } from '../adapters/common';
import type { EgeNo, Variant, VariantConfig, VariantSet, VariantTask } from '../types';
import { VERSIYA_BAZY, zashifrovat } from './kod';
import type { IndeksBazy, PrototipIndeksa, ZadanieIndeksa } from './tipy';

let indeksP: Promise<IndeksBazy> | null = null;

/** Индекс банка базы (public/data/baza/indeks.json), один на страницу. */
export function zagruzitIndeks(): Promise<IndeksBazy> {
  if (indeksP === null) {
    indeksP = fetch(dataUrl('/data/baza/indeks.json')).then((r) => {
      if (!r.ok) throw new Error(`нет индекса базы: ${r.status}`);
      return r.json() as Promise<IndeksBazy>;
    });
    indeksP.catch(() => {
      indeksP = null;
    });
  }
  return indeksP;
}

interface Plan {
  z: ZadanieIndeksa;
  proto: PrototipIndeksa;
  id: string;
}

/** Прототипы задания по выбранным группам; не осталось — все. */
function prototipyPoGruppam(z: ZadanieIndeksa, config: VariantConfig): PrototipIndeksa[] {
  const g = config.subtypes[z.no as EgeNo];
  const po = g === undefined ? z.prototipy : z.prototipy.filter((p) => g.includes(p.gruppa));
  return po.length > 0 ? po : z.prototipy;
}

/** Задача прототипа, ещё не взятая в партию. */
function zadachaPrototipa(
  p: PrototipIndeksa,
  rng: ReturnType<typeof rngOf>,
  vzyato: ReadonlySet<string>,
): string {
  const start = rng.int(1, p.zadach);
  for (let k = 0; k < p.zadach; k += 1) {
    const id = klyuchZadachi(p.id, ((start - 1 + k) % p.zadach) + 1, p.zadach);
    if (!vzyato.has(id)) return id;
  }
  return klyuchZadachi(p.id, start, p.zadach);
}

function plan(
  indeks: IndeksBazy,
  config: VariantConfig,
  seed: string,
  zameny: Record<string, number>,
): Plan[][] {
  const zadaniya = [...config.tasks]
    .sort((a, b) => a - b)
    .map((n) => indeks.zadaniya.find((z) => z.no === n))
    .filter((z): z is ZadanieIndeksa => z !== undefined);
  const vzyato = new Map<number, Set<string>>();
  const pervyy = new Map<number, PrototipIndeksa>();
  const out: Plan[][] = [];
  for (let v = 1; v <= config.count; v += 1) {
    out.push(
      zadaniya.map((z) => {
        const zam = zameny[`${v}.${z.no}`] ?? 0;
        const rng = rngOf(`baza:${seed}:${v}:${z.no}:${zam}`);
        const svoi = vzyato.get(z.no) ?? new Set<string>();
        vzyato.set(z.no, svoi);
        const nachalo = pervyy.get(z.no);
        const proto =
          config.parallel && v > 1 && nachalo !== undefined
            ? nachalo
            : rng.pick(prototipyPoGruppam(z, config));
        if (v === 1) pervyy.set(z.no, proto);
        const id = zadachaPrototipa(proto, rng, svoi);
        svoi.add(id);
        return { z, proto, id };
      }),
    );
  }
  return out;
}

async function zadacha(p: Plan): Promise<VariantTask> {
  const { brauzerRazdela } = await import('@/lib/baza/dannye');
  const { zagruzka } = brauzerRazdela(p.z.slug);
  await zagruzka.zagruzit([p.proto.id]);
  const x = zagruzka.izKesha(p.id);
  if (x === undefined) throw new Error(`База №${p.z.no}: нет задачи ${p.id}`);
  const r = zagruzka.reshenie(x);
  if (r === null) throw new Error(`База №${p.z.no}: нет решателя ${p.proto.id}`);
  const otvet = otvetBazy(r.otvet);
  const razbor = razborBazy(r.etapy);
  return {
    egeNumber: p.z.no as EgeNo,
    nomer: p.z.no,
    taskId: `${p.z.slug}:${p.id}`,
    prototypeId: p.proto.id,
    subtype: p.proto.gruppa,
    source: { kind: 'own', label: `Банк базы, №${p.z.no}, прототип ${p.proto.id}` },
    difficulty: null,
    statement: uslovieSRisunkom(x),
    figure: null,
    figureTeacher: null,
    answer: otvet,
    answerHtml: answerHtml(otvet),
    klyuch: {
      tip: tipOtpechatka(x.seal),
      otvet: r.otvet,
      ...(r.dopustimye === undefined ? {} : { dopustimye: r.dopustimye }),
    },
    solutionTeacher: razbor,
    solutionStudent: razbor,
    /* Подсказки-вопросы тренажёра базы: онлайн-вариант, ДЗ и работа над ошибками. */
    hints: hintSteps(r.hints),
    fallbacks: [],
    ref: { baza: p.z.slug, id: p.id },
  };
}

/**
 * Аналог задачи для «Работы над ошибками»: тот же прототип, другие
 * числа, не из партии. Детерминирован по соли. null — других задач нет.
 */
export async function analogBazy(
  task: VariantTask,
  exclude: ReadonlySet<string>,
  salt: string,
): Promise<VariantTask | null> {
  const indeks = await zagruzitIndeks();
  const z = indeks.zadaniya.find((x) => x.no === task.nomer);
  const proto = z?.prototipy.find((p) => p.id === task.prototypeId);
  if (z === undefined || proto === undefined || proto.zadach < 2) return null;
  const svoi = `${z.slug}:`;
  const vzyato = new Set(
    [...exclude, task.taskId].filter((t) => t.startsWith(svoi)).map((t) => t.slice(svoi.length)),
  );
  const rng = rngOf(`baza:oshibki|${salt}|${z.no}|${task.taskId}`);
  const id = zadachaPrototipa(proto, rng, vzyato);
  if (vzyato.has(id)) return null;
  return zadacha({ z, proto, id });
}

/**
 * Задача прототипа для запаса тренажёра в ДЗ: задание no, прототип
 * protoId, задача по зерну и не из vzyato (ключи «slug:id»). null —
 * прототипа нет или все его задачи уже взяты.
 */
export async function zadachaZapasaBazy(
  no: number,
  protoId: string,
  zerno: string,
  vzyato: ReadonlySet<string>,
): Promise<VariantTask | null> {
  const indeks = await zagruzitIndeks();
  const z = indeks.zadaniya.find((x) => x.no === no);
  const proto = z?.prototipy.find((p) => p.id === protoId);
  if (z === undefined || proto === undefined) return null;
  const svoi = `${z.slug}:`;
  const uzhe = new Set(
    [...vzyato].filter((t) => t.startsWith(svoi)).map((t) => t.slice(svoi.length)),
  );
  const id = zadachaPrototipa(proto, rngOf(`baza:dz|${zerno}|${no}|${protoId}`), uzhe);
  if (uzhe.has(id)) return null;
  return zadacha({ z, proto, id });
}

/** Партия вариантов базы. failed — задания, чьи задачи не загрузились. */
export async function sobratVariantBazy(
  config: VariantConfig,
  seed: string,
  zameny: Record<string, number>,
): Promise<{ set: VariantSet; failed: EgeNo[] }> {
  const indeks = await zagruzitIndeks();
  const p = plan(indeks, config, seed, zameny);
  const failed = new Set<EgeNo>();
  const variants: Variant[] = await Promise.all(
    p.map(async (ryad, i) => ({
      index: i + 1,
      tasks: (
        await Promise.all(
          ryad.map((x) =>
            zadacha(x).catch(() => {
              failed.add(x.z.no as EgeNo);
              return null;
            }),
          ),
        )
      ).filter((t): t is VariantTask => t !== null),
    })),
  );
  return {
    set: {
      code: zashifrovat({ seed, config, zameny }, indeks),
      seed,
      version: VERSIYA_BAZY,
      config,
      zameny,
      variants,
      createdAt: new Date().toISOString(),
      uroven: 'base',
    },
    failed: [...failed],
  };
}
