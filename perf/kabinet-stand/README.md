# Стенд замеров кабинета

Для `perf/kabinet.md`. Кабинет целиком клиентский, поэтому мерить его без
базы нельзя. Полный стек своего сервера (`infra/lite`, Docker) здесь не
нужен — достаточно трёх частей, все на этой машине:

| Часть | Что это | Отличие от прода |
|---|---|---|
| PostgreSQL | схема как на сервере: `infra/lite/db` + миграции по `infra/lite/migrations.txt` + каталог банка | версия из системы (16), на проде 17 |
| PostgREST | официальный бинарник, настройки как в `infra/lite/compose.yml` (`postgrest.conf`) | — |
| `gateway.mjs` | вместо Caddy: CORS и OPTIONS как в `infra/lite/Caddyfile`, `/rest/v1` → PostgREST; вместо GoTrue — заглушка `/auth/v1/user`, `/token`, `/logout` (≈8 мс на ответ) | вход не настоящий: сессию выдаёт `/__stand/session?id=…` |

Данные синтетические (`seed-*.sql`, домен `stand.test`): учитель, 2 класса
по 15 учеников, чужой учитель с одним учеником; у каждого ученика журнал
за 30 дней (8 задач в день) и 4 варианта; 10 ДЗ (теория, опорные ×10,
тренажёр, карточки, устный счёт), часть учеников решала и сдала.

## Запуск

```bash
perf/kabinet-stand/setup.sh
```

```bash
postgrest perf/kabinet-stand/postgrest.conf
```

```bash
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/key.pem -out /tmp/cert.pem -days 30 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

```bash
HTTPS_KEY=/tmp/key.pem HTTPS_CERT=/tmp/cert.pem node perf/kabinet-stand/gateway.mjs
```

Сборка сайта на стенд — с флагами прода и адресом API стенда (другой
origin, как `api.budetege.ru` у `budetege.ru`, — с теми же preflight-запросами):

```bash
cd app && NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_DZ2=1 NEXT_PUBLIC_PAYMENTS_ENABLED=1 NEXT_PUBLIC_SHKOLY=1 NEXT_PUBLIC_UVEDOMLENIYA=1 NEXT_PUBLIC_LEGAL_READY=1 NEXT_PUBLIC_SUPABASE_URL=https://127.0.0.1:4400 NEXT_PUBLIC_SUPABASE_ANON_KEY=<JWT роли anon, подписанный секретом из postgrest.conf> pnpm build
```

```bash
HTTPS_KEY=/tmp/key.pem HTTPS_CERT=/tmp/cert.pem node perf/scripts/serve.mjs app/out 4300
```

Замер (HTTP/2 с обеих сторон, как на проде):

```bash
HW1=$(psql -h 127.0.0.1 -p 55432 -U postgres -Atc "select id from homework2 where title='ДЗ № 1'") NODE_TLS_REJECT_UNAUTHORIZED=0 node perf/scripts/kabinet.mjs https://localhost:4300 https://127.0.0.1:4400 perf/kabinet-stand/scenarii.json
```

`RUNS=1 WATERFALL=1` — водопад запросов к API по каждой странице.
После новой миграции PostgREST нужно перечитать схему:
`psql … -c "notify pgrst, 'reload schema'"`.

Секрет в `postgrest.conf` и `gateway.mjs` — только для стенда на своей
машине, к серверу отношения не имеет.
