# Тарифы и оплата

Решения владельца (29.11.2026):

1. Срок кончился — платное закрывается сразу, без дней запаса.
2. Ученик, которого ведёт учитель с тарифом «Учитель», получает доступ
   за счёт учителя. Пробный доступ учителя ученикам доступа не даёт.
3. Оплата — через Robokassa.

## Шаг 1. Доступ в базе (миграция `20261130120000_tarify.sql`)

- `tarify_dostup` — сроки: тариф (`probnyy`, `uchenik`, `repetitor`),
  начало, конец, источник (`probnyy`, `oplata`, `admin`). Писать в таблицу
  напрямую нельзя: только функциями базы.
- `moy_dostup()` — доступ вошедшего: свой (платный важнее пробного) или от
  учителя; `admin` — вызвал администратор.
- `probnyy_nachat()` — 7 дней, один раз на аккаунт.
- `admin_vydat_dostup(почта, срок)` — администратор выдаёт доступ по почте;
  тариф по роли аккаунта. Срок продлевается с конца уже купленного.
- Цены — `tarif_tsena(тариф, срок, дата)`, те же, что в
  `app/src/lib/tarify/config.ts`. Сверка — `pnpm test:tarify-tseny`.
  Поменяли цену в `config.ts` — нужна новая миграция с `tarif_tsena`.
- `platezhi` — платежи, `id` — InvId Robokassa. `oplata_sozdat(срок)`
  создаёт счёт по роли и цене базы; `oplata_provesti(InvId, сумма)` —
  только сервер, после проверки подписи; повтор уведомления ничего не меняет.

На сайте (`NEXT_PUBLIC_PAYMENTS_ENABLED=1`):

- генераторы открываются по действующему доступу
  (`lib/tarify/moyDostup.ts` → `usePolnyyDostup`);
- в кабинете — блок «Мой тариф», пробная неделя, ссылка на тарифы;
  администратору — «Выдать доступ».

Проверки: `pnpm test:kabinet-sql` (набор «Тарифы и оплата»),
`pnpm test:tarify-tseny`.

## Шаг 2. Robokassa

Как устроено:

- `infra/lite/notifier/oplata.mjs` — сервер оплаты в контейнере
  рассыльщика, адреса `https://api.budetege.ru/oplata/…` (Caddyfile):
  - `POST /oplata/sozdat` — сайт с токеном вошедшего. База создаёт счёт
    (`oplata_sozdat`: тариф по роли, цена базы), сервер подписывает ссылку
    паролем 1 (SHA-256, с чеком: одна позиция — услуга) и отдаёт её;
    браузер уходит в Robokassa;
  - `POST /oplata/result` — Result URL. Подпись проверяется паролем 2,
    платёж проводится в базе (`oplata_provesti`, только service_role),
    ответ `OK<InvId>`. Чужая подпись — 400, база не вызывается; база
    недоступна — 503, Robokassa повторит.
- Сайт: кнопки на `/tarify/` ведут на `/oplata/?srok=d30|ege` (без входа —
  «Войти», после входа обратно на оплату), пробная — в кабинет.
  `/oplata/uspeh/?InvId=…` ждёт уведомления и показывает срок;
  `/oplata/oshibka/` — «Оплата не прошла».
- Проверки: `node infra/lite/notifier/check-oplata.mjs` (подписи,
  Result URL, повтор, без паролей — 503) и сценарий `runOplata` в
  `scripts/check-auth.mjs` (сборка с `NEXT_PUBLIC_PAYMENTS_ENABLED=1`).

### Что сделать владельцу

1. **Robokassa → Мои магазины → магазин → Технические настройки:**
   - алгоритм расчёта хеша — **SHA256**;
   - Result URL — `https://api.budetege.ru/oplata/result`, метод **POST**;
   - Success URL — `https://budetege.ru/oplata/uspeh/`, метод **GET**;
   - Fail URL — `https://budetege.ru/oplata/oshibka/`, метод **GET**;
   - пароли 1 и 2 — сгенерировать (для тестового режима — отдельные
     тестовые пароли на той же странице).
2. **GitHub → Settings → Environments → server:**
   - Secrets: `ROBOKASSA_PASS1`, `ROBOKASSA_PASS2`;
   - Variables: `ROBOKASSA_LOGIN` (идентификатор магазина) и
     `ROBOKASSA_TEST` = `1`, пока магазин не активирован (тестовые пароли).
3. Кнопка **«Сервер: развернуть»** — пароли попадут на сервер.
4. **GitHub → Settings → Secrets and variables → Actions → Variables:**
   `NEXT_PUBLIC_PAYMENTS_ENABLED` = `1` и выкладка сайта — появятся кнопки
   оплаты, «Мой тариф» и доступ по тарифу.
5. Магазин активирован — боевые пароли вместо тестовых в Secrets,
   `ROBOKASSA_TEST` удалить, снова «Сервер: развернуть».
