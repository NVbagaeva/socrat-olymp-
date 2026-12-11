#!/usr/bin/env node
/* scripts/check-soglasiya-sql.mjs — согласия и кабинет в базе.

   Запуск: pnpm test:soglasiya-sql (или pnpm test:kabinet-sql — то же)

   Наборы, каждый в своей базе. Кабинет (роли, приглашения, классы,
   ДЗ, попытки, сессии тренажёра) — supabase/tests/kabinet.test.sql,
   план — docs/kabinet-roli-dz.md. Кабинет репетитора и ДЗ №8 (код
   класса, задачи и проверка ответа в базе) — supabase/tests/dz.test.sql,
   контракт — docs/kabinet-dz-8.md. Согласия:

   Поднимает временный PostgreSQL (initdb в папке ОС для временных
   файлов, свой порт и сокет), применяет заглушку Supabase
   (supabase/tests/supabase-stub.sql), миграцию согласий и проверки
   supabase/tests/soglasiya.test.sql:

     - без двух галочек пользователь не создаётся, даже в обход формы;
     - согласие записывается с типом, редакцией, временем и IP;
     - ученику младше 18 нужна почта родителя, до подтверждения прогресс
       не сохраняется (и RLS не пускает строку прогресса);
     - письмо родителю — не чаще раза в минуту, ссылка одноразовая,
       выдать и подтвердить токен может только сервер;
     - новая редакция требует согласия заново;
     - выгрузка JSON и удаление аккаунта: всё, кроме журнала согласий;
       через три года журнал удалённого аккаунта чистится.

   Нужны программы PostgreSQL 14+ (initdb, pg_ctl, psql): из PATH,
   /usr/lib/postgresql/<версия>/bin или PG_BIN. Под root сервер
   запускается от пользователя postgres. */

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireSrc } from './lib/load-ts.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SUPA = path.join(ROOT, 'supabase');

function pgBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const base = '/usr/lib/postgresql';
  if (fs.existsSync(base)) {
    const v = fs.readdirSync(base).sort((a, b) => Number(b) - Number(a))[0];
    if (v && fs.existsSync(path.join(base, v, 'bin', 'initdb'))) return path.join(base, v, 'bin');
  }
  const which = spawnSync('which', ['initdb'], { encoding: 'utf8' });
  if (which.status === 0) return path.dirname(which.stdout.trim());
  console.error('Не нашёл PostgreSQL (initdb). Укажите PG_BIN=<папка с initdb, pg_ctl, psql>.');
  process.exit(2);
}

const BIN = pgBin();
const asRoot = process.getuid?.() === 0;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soglasiya-pg-'));
const data = path.join(dir, 'data');
const port = String(54000 + Math.floor(Math.random() * 1000));
if (asRoot) execFileSync('chown', ['-R', 'postgres', dir]);

function run(cmd, args, opts = {}) {
  const full = path.join(BIN, cmd);
  const [c, a] = asRoot ? ['runuser', ['-u', 'postgres', '--', full, ...args]] : [full, args];
  return spawnSync(c, a, { encoding: 'utf8', ...opts });
}

function must(res, what) {
  if (res.status !== 0) {
    console.error(`${what}: не получилось\n${res.stdout}\n${res.stderr}`);
    stop();
    process.exit(1);
  }
  return res;
}

function stop() {
  run('pg_ctl', ['-D', data, '-m', 'immediate', 'stop']);
  fs.rmSync(dir, { recursive: true, force: true });
}

must(
  run('initdb', [
    '-D',
    data,
    '-U',
    'postgres',
    '--auth=trust',
    '--encoding=UTF8',
    '--locale=C.UTF-8',
  ]),
  'initdb',
);
must(
  run('pg_ctl', [
    '-D',
    data,
    '-l',
    path.join(dir, 'log'),
    '-w',
    '-o',
    `-p ${port} -k ${dir} -c listen_addresses=''`,
    'start',
  ]),
  'запуск PostgreSQL',
);

const psql = (file, db) =>
  run('psql', [
    '-h',
    dir,
    '-p',
    port,
    '-U',
    'postgres',
    '-d',
    db,
    '-v',
    'ON_ERROR_STOP=1',
    '-q',
    '-f',
    file,
  ]);

const migrations = fs
  .readdirSync(path.join(SUPA, 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort();
const migration = (f) => [f, path.join(SUPA, 'migrations', f)];
const stub = ['supabase-stub.sql', path.join(SUPA, 'tests', 'supabase-stub.sql')];
/* Почта новых аккаунтов сразу подтверждена — во всех наборах, кроме «Регистрации». */
const pochtaOk = ['pochta-podtverzhdena.sql', path.join(SUPA, 'tests', 'pochta-podtverzhdena.sql')];

/* Каждый набор проверок — в своей базе: тест согласий создаёт
   пользователей без приглашения, и на полной схеме (с регистрацией
   только по приглашению) его не прогнать. */
/* Таблица случаев нормализации ответа — временной таблицей в сессии теста. */
function normalizeCasesSql() {
  const { cases } = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'app/src/lib/variant/online/normalizeCases.json'), 'utf8'),
  );
  const lit = (v) => (v === null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
  const ok = (want) => /^-?\d+(\.\d+)?$/.test(want);
  const rows = cases.map(([input, want]) => `(${lit(input)}, ${lit(ok(want) ? want : null)})`);
  return (
    'create temp table normalize_cases (input text, expected text);\n' +
    `insert into normalize_cases values\n${rows.join(',\n')};\n`
  );
}

/* Таблица сверки рейтинговых форматов устного счёта — та же, по которой
   проверяются генераторы сайта (check-ustnyy-schet.mjs). */
function formatyCasesSql() {
  const cases = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'app/src/lib/ustnyySchet/formatyCases.json'), 'utf8'),
  );
  const lit = (v) =>
    v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;
  const rows = Object.entries(cases)
    .filter(([id]) => id !== '_')
    .map(
      ([id, c]) =>
        `(${lit(id)}, ${lit(c.tip)}, ${c.sek ?? 'null'}, ${c.n ?? 'null'}, ${c.min}, ${c.max}, ${c.cifrOtveta}, ` +
        `array[${c.priyomy.map(lit).join(', ')}]::text[])`,
    );
  return (
    'create temp table formaty_cases (id text, tip text, sek int, n int, mn numeric, mx numeric, cifr int, priyomy text[]);\n' +
    `insert into formaty_cases values\n${rows.join(',\n')};\n`
  );
}

/* Примеры всех приёмов устного счёта — из генераторов сайта, каждый раз
   заново: база считает ответ ДЗ по выражению примера
   (…_dz2_ustnyy_podhody.sql) и должна сойтись с сайтом. Уравнения —
   с корнями (otvety), их база проверяет по Виету. */
function ustnyyPrimerySql() {
  const { VSE } = requireSrc('lib/ustnyySchet/registry.ts');
  const { sozdatGenerator } = requireSrc('lib/ustnyySchet/nabor.ts');
  const lit = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
  const arr = (a) => (a === undefined ? 'null' : `array[${a.map(lit).join(', ')}]::text[]`);
  const rows = [];
  for (const pr of VSE) {
    for (const u of [1, 2, 3]) {
      for (const vk of [true, false]) {
        const rezhimy = pr.gruppa === 'uravneniya' ? [undefined, 'men', 'bol'] : [undefined];
        for (const ege of rezhimy) {
          const nast = { uroven: u, desyatichnye: vk, otricatelnye: vk, predel: null };
          if (ege !== undefined) nast.ege = ege;
          const gen = sozdatGenerator({ tip: 'priyomy', ids: [pr.id] }, nast, {
            seed: `dz2-${pr.id}-${u}-${vk}-${ege}`,
          });
          for (let i = 0; i < 25; i += 1) {
            const p = gen.next();
            if (p === null) break;
            rows.push(
              `(${lit(p.priyom)}, ${arr(p.d)}, ${lit(p.v)}, ${lit(p.expr)}, ${lit(p.text)}, ${lit(p.otvet)}, ${arr(p.otvety)})`,
            );
          }
        }
      }
    }
  }
  return (
    'create temp table ustnyy_primery (priyom text, d text[], v text, expr text, tekst text, otvet text,' +
    ' otvety text[]);\n' +
    `insert into ustnyy_primery values\n${rows.join(',\n')};\n`
  );
}

const SUITES = [
  {
    name: 'Согласия',
    db: 'soglasiya',
    files: [
      stub,
      ...migrations.filter((f) => f <= '20261011120000_soglasiya.sql').map(migration),
      ['soglasiya.test.sql', path.join(SUPA, 'tests', 'soglasiya.test.sql')],
    ],
  },
  {
    name: 'Кабинет',
    db: 'kabinet',
    files: [
      stub,
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['kabinet.test.sql', path.join(SUPA, 'tests', 'kabinet.test.sql')],
    ],
  },
  {
    /* Правила доступа единой схемы на фоне прав своего сервера: аноним,
       чужой ученик, чужой класс, репетитор без класса; регистрация по
       списку адресов. */
    name: 'Правила доступа (RLS)',
    db: 'rls',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['rls.test.sql', path.join(SUPA, 'tests', 'rls.test.sql')],
    ],
  },
  {
    /* Онлайн-вариант через кабинет: выдача, проверка в базе, ключ закрыт
       от ученика. В начало теста — таблица случаев нормализации ответа,
       общая с сайтом (тот же файл проверяет check-variant-online.mjs). */
    name: 'Онлайн-вариант',
    db: 'variant',
    files: [
      stub,
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['variant.test.sql', path.join(SUPA, 'tests', 'variant.test.sql'), normalizeCasesSql],
    ],
  },
  {
    /* Кабинет репетитора и ДЗ №8 (docs/kabinet-dz-8.md): код класса и
       вступление по коду, имя ученика для репетитора, задачи ДЗ и ключ,
       проверка ответа в базе, когда ученик видит решение. На фоне прав
       своего сервера — как правила доступа. */
    name: 'Кабинет репетитора и ДЗ №8',
    db: 'dz',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['dz.test.sql', path.join(SUPA, 'tests', 'dz.test.sql')],
    ],
  },
  {
    /* Журнал решения задач (docs/kabinet-zhurnal.md): запись только
       учеником и только функцией, повтор без дублей, №6 и разделы вне
       флага не пишутся; учитель не видит чужих учеников, свой виден с дня
       связи и пока связь действует; ученику — без пометок учителя;
       выгрузка, срок хранения, удаление. На фоне прав своего сервера. */
    name: 'Журнал и права доступа',
    db: 'zhurnal',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['zhurnal-prava.test.sql', path.join(SUPA, 'tests', 'zhurnal-prava.test.sql')],
    ],
  },
  {
    /* Варианты всех своих учеников одним запросом (…_uchitel_varianty.sql,
       perf/kabinet.md): только свои ученики и с дня связи; чужой учитель,
       ученик и аноним — ничего. На фоне прав своего сервера. */
    name: 'Варианты учеников учителя',
    db: 'uchitel_varianty',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['uchitel-varianty.test.sql', path.join(SUPA, 'tests', 'uchitel-varianty.test.sql')],
    ],
  },
  {
    /* Условие задачи в журнале (…_zhurnal_uslovie.sql): формулы и текст
       хранятся как есть, скрипты, картинки, обработчики, javascript: и
       url() — нет; условие видит только свой учитель. На фоне прав своего
       сервера. */
    name: 'Условие в журнале',
    db: 'zhurnal_uslovie',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['zhurnal-uslovie.test.sql', path.join(SUPA, 'tests', 'zhurnal-uslovie.test.sql')],
    ],
  },
  {
    /* Письмо родителю (…_roditel_pismo.sql) и класс по коду до
       вступления (…_klass_po_kodu.sql). На фоне прав своего сервера. */
    name: 'Письмо родителю и класс по коду',
    db: 'roditel_klass',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['roditel-klass.test.sql', path.join(SUPA, 'tests', 'roditel-klass.test.sql')],
    ],
  },
  {
    /* Новая выдача ДЗ (docs/kabinet-dz2.md): черновик, публикация и
       отложенная публикация, проверка ответа в базе, подсказки, попытки,
       решения, цели тренажёра, карточки и теория, сдача и опоздание,
       итоги, возврат, копия и шаблон; ключ ученику не уходит, чужое ДЗ
       не открыть; запись в журнал. На фоне прав своего сервера. */
    name: 'Новая выдача ДЗ',
    db: 'dz2',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['dz2.test.sql', path.join(SUPA, 'tests', 'dz2.test.sql')],
    ],
  },
  {
    /* Устный счёт в ДЗ с подробностями (…_dz2_ustnyy_podhody.sql): ответ
       считает база по выражению (сверка со всеми приёмами сайта) и корни
       по Виету, «верно» от браузера не принимается, повтор подхода не
       удваивает, мусор и чужие — отказ. На фоне прав своего сервера. */
    name: 'Устный счёт в ДЗ: подходы',
    db: 'dz2_ustnyy',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      [
        'dz2-ustnyy-podhody.test.sql',
        path.join(SUPA, 'tests', 'dz2-ustnyy-podhody.test.sql'),
        ustnyyPrimerySql,
      ],
    ],
  },
  {
    /* Карточки в ДЗ (…_dz2_kartochki.sql): каждый ответ пишется, число
       пройденных считает база, мусор и чужие — отказ, после сдачи —
       нельзя. На фоне прав своего сервера. */
    name: 'Карточки в ДЗ: ответы',
    db: 'dz2_kartochki',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['dz2-kartochki.test.sql', path.join(SUPA, 'tests', 'dz2-kartochki.test.sql')],
    ],
  },
  {
    /* Отчёт «Посмотреть подробнее» (…_dz2_otchet.sql): свой учитель
       видит всё по своему получателю, ученик — своё после сдачи
       (контрольная — после срока), ключ — по правилу решений ДЗ; чужой
       учитель, другой ученик и аноним — нет. */
    name: 'Отчёт по ДЗ: права',
    db: 'dz2_otchet',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['dz2-otchet.test.sql', path.join(SUPA, 'tests', 'dz2-otchet.test.sql')],
    ],
  },
  {
    /* Тарифы и оплата (docs/tarify-oplata.md): пробный доступ один раз,
       конец срока закрывает сразу, ученик за счёт учителя, цена платежа
       из базы, провести платёж может только сервер; чужое не видно. */
    name: 'Тарифы и оплата',
    db: 'tarify',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['tarify.test.sql', path.join(SUPA, 'tests', 'tarify.test.sql')],
    ],
  },
  {
    /* Регистрация в один экран (docs/registraciya.md): галочка 14+
       вместо года рождения и почты родителя; без подтверждённой почты
       нельзя платить и выдавать ДЗ и варианты. */
    name: 'Регистрация',
    db: 'registraciya',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      ['registraciya.test.sql', path.join(SUPA, 'tests', 'registraciya.test.sql')],
    ],
  },
  {
    /* События воронки (docs/voronka-analitika.md): гость и вошедший
       пишут только разрешённые события, таблицы закрыты, оплату пишет
       база, метка доезжает до оплаты, отчёт — только администратору. */
    name: 'События воронки',
    db: 'events',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['events.test.sql', path.join(SUPA, 'tests', 'events.test.sql')],
    ],
  },
  {
    /* Лид-магнит (docs/lid-magnit.md): почта с согласием текущей
       редакции, honeypot и лимит по IP, письмо забирает только сервер,
       ссылка на PDF, отписка и удаление через 30 дней. */
    name: 'Лид-магнит',
    db: 'lidy',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      ['lidy.test.sql', path.join(SUPA, 'tests', 'lidy.test.sql')],
    ],
  },
  {
    /* Школы (docs/shkoly.md): заявка на пилот с согласием, honeypot и
       лимит, письмо о заявке — администраторам сайта; пилот, приглашения,
       доступ на срок пилота; завуч видит только сводные числа. */
    name: 'Школы',
    db: 'shkoly',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['shkoly.test.sql', path.join(SUPA, 'tests', 'shkoly.test.sql')],
    ],
  },
  {
    /* Письма по расписанию (docs/pisma.md): серия лиду по дням, сбой и
       повтор, отписка и оплата её останавливают; брошенный чекаут через
       сутки; пробная — только с согласием; за 3 дня до конца 30 дней. */
    name: 'Письма',
    db: 'pisma',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['pisma.test.sql', path.join(SUPA, 'tests', 'pisma.test.sql')],
    ],
  },
  {
    /* Доски математической лаборатории в аккаунте: владелец сохраняет,
       читает, меняет и удаляет свою доску; чужие и аноним — нет;
       владельца не подменить; пределы размера и числа досок. */
    name: 'Доски лаборатории',
    db: 'lab_doski',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['lab-doski.test.sql', path.join(SUPA, 'tests', 'lab-doski.test.sql')],
    ],
  },
  {
    /* Короткие ссылки на доску: снимок создаёт и удаляет только вошедший
       владелец, код назначает база; аноним читает один снимок по точному
       коду через lab_share_get и больше ничего. */
    name: 'Короткие ссылки лаборатории',
    db: 'lab_ssylki',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['lab-ssylki.test.sql', path.join(SUPA, 'tests', 'lab-ssylki.test.sql')],
    ],
  },
  {
    /* Уведомления (docs/kabinet-uvedomleniya.md): события ДЗ →
       колокольчик и очередь отправки, напоминания за 24 и 3 ч только
       несдавшим и без дублей, перенос дедлайна, закрытое ДЗ, «срок» и «не
       сдали», тихие часы в поясе получателя, настройки, флаги; чужое не
       читается, очередь не видна, notify_tick — только сервер. */
    name: 'Уведомления',
    db: 'uvedomleniya',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['uvedomleniya.test.sql', path.join(SUPA, 'tests', 'uvedomleniya.test.sql')],
    ],
  },
  {
    /* Уведомления, почта (PR 3в): рассыльщик забирает пачку,
       перепроверяет и отменяет ненужное, повторы и «не отправлено»,
       зависшие возвращаются, «Отписаться» по подписи без входа, сводка
       учителю в 19:00 без дублей; функции — только сервер. */
    name: 'Уведомления: почта',
    db: 'uvedomleniya_pochta',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['uvedomleniya-pochta.test.sql', path.join(SUPA, 'tests', 'uvedomleniya-pochta.test.sql')],
    ],
  },
  {
    /* Напоминание позаниматься: после 2 дней без задач, в 17:00 по поясу
       ученика, раз в день, план из ошибок ДЗ и давних разделов, младше 14 —
       без письма (supabase/tests/zanyatiya.test.sql). */
    name: 'Напоминания позаниматься',
    db: 'zanyatiya',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['zanyatiya.test.sql', path.join(SUPA, 'tests', 'zanyatiya.test.sql')],
    ],
  },
  {
    /* Уведомления, push (PR 3г): подписка только на адрес известного
       сервиса push, своя, переход адреса к другому аккаунту, не больше 10;
       строка push — только с подпиской; в пачке без названия ДЗ и имён
       (В-5); ответы сервиса, ключи VAPID, флаг push; права. */
    name: 'Уведомления: push',
    db: 'uvedomleniya_push',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['kabinet_katalog.sql', path.join(SUPA, 'seed', 'kabinet_katalog.sql')],
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['uvedomleniya-push.test.sql', path.join(SUPA, 'tests', 'uvedomleniya-push.test.sql')],
    ],
  },
  {
    /* Регистрация на любую почту: хук, смена почты, скрытое поле
       формы, предел регистраций с одного IP, «*» в списке
       (supabase/tests/domeny.test.sql). */
    name: 'Почтовые домены',
    db: 'domeny',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny.test.sql', path.join(SUPA, 'tests', 'domeny.test.sql')],
    ],
  },
  {
    /* Устный счёт: рейтинговые тренировки — аноним не пишет, чужое не
       видно, в обход функций не записать, ответ не прочесть до ответа,
       предел стартов, ники, рейтинг класса, генераторы форматов против
       таблицы сверки сайта. На фоне прав своего сервера. */
    name: 'Устный счёт',
    db: 'ustnyy',
    files: [
      stub,
      ['lite-defaults.sql', path.join(SUPA, 'tests', 'lite-defaults.sql')],
      ...migrations.map(migration),
      pochtaOk,
      ['domeny-x-ru.sql', path.join(SUPA, 'tests', 'domeny-x-ru.sql')],
      ['ustnyy-schet.test.sql', path.join(SUPA, 'tests', 'ustnyy-schet.test.sql'), formatyCasesSql],
    ],
  },
];

let failed = false;
// SUITE=shkoly — прогнать один набор (по полю db).
const ONLY = process.env.SUITE;
for (const suite of SUITES) {
  if (ONLY && suite.db !== ONLY) continue;
  console.log(`\n${suite.name}:`);
  must(run('createdb', ['-h', dir, '-p', port, '-U', 'postgres', suite.db]), `база ${suite.db}`);
  for (const [name, src, prefix] of suite.files) {
    // Файлы читает пользователь postgres — копируем во временную папку.
    const copy = path.join(dir, name);
    fs.writeFileSync(copy, (prefix?.() ?? '') + fs.readFileSync(src, 'utf8'));
    if (asRoot) execFileSync('chown', ['postgres', copy]);
    const res = psql(copy, suite.db);
    const notices = `${res.stderr}`
      .split('\n')
      .filter((l) => l.includes('NOTICE:'))
      .map((l) => l.replace(/^.*NOTICE:\s*/, '  '));
    if (notices.length) console.log(notices.join('\n'));
    if (res.status !== 0) {
      console.error(
        `\n${name}:\n${res.stderr
          .split('\n')
          .filter((l) => !l.includes('NOTICE:'))
          .join('\n')}`,
      );
      failed = true;
      break;
    }
  }
  if (failed) break;
}

stop();
if (failed) process.exit(1);
console.log(
  '\nСогласия, кабинет, правила доступа, онлайн-вариант, ДЗ №8, журнал, новая выдача ДЗ, уведомления (колокольчик, почта, push), почтовые домены и устный счёт в базе: все проверки прошли.',
);
