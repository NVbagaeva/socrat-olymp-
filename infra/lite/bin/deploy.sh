#!/bin/sh
# Запуск и обновление набора на сервере. Его вызывает кнопка
# «Развернуть» после того, как скопировала файлы и .env.github.
#
# 1. Секреты сервера — один раз (bin/gen-env.sh).
# 2. Таймеры ночной копии и проверки здоровья (systemd).
# 3. Образы, свободные порты 80 и 443 (bin/free-ports.sh), контейнеры:
#    docker compose pull и up --wait.
set -eu
. "$(dirname "$0")/lib.sh"
cd "$LITE_DIR"

mkdir -p "$STATE_DIR"
[ -f "$STATE_DIR/installed-at" ] || date -u +%s > "$STATE_DIR/installed-at"

"$LITE_DIR/bin/gen-env.sh"
# Ключи Realtime (совместная доска) — серверам, развёрнутым до него,
# дописываются один раз; значения не печатаются.
if ! grep -q '^REALTIME_DB_ENC_KEY=' "$LITE_DIR/.env.generated"; then
  printf "REALTIME_DB_ENC_KEY='%s'\nREALTIME_SECRET_KEY_BASE='%s'\n" "$(openssl rand -hex 8)" "$(openssl rand -hex 48)" >> "$LITE_DIR/.env.generated"
  log "Дописаны ключи Realtime в .env.generated"
fi
load_env

if [ "${SKIP_TIMERS:-}" != "1" ]; then
  log "Таймеры: ночная копия и проверка здоровья"
  sudo install -m 644 "$LITE_DIR"/server/systemd/budetege-*.service "$LITE_DIR"/server/systemd/budetege-*.timer /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable --now budetege-backup.timer budetege-health.timer
fi

# Docker Hub ограничивает число скачиваний с одного адреса; зеркало
# mirror.gcr.io (server/files/docker-daemon.json) помогает, но не всегда.
# Если скачать не вышло, а нужные версии уже есть на сервере, — идём
# дальше с ними.
log "Образы"
attempt=1
until dc pull --quiet; do
  if [ "$attempt" -ge 3 ]; then
    missing=0
    for image in $(dc config --images); do
      docker image inspect "$image" >/dev/null 2>&1 || { log "Нет образа $image"; missing=1; }
    done
    if [ "$missing" = 1 ]; then
      log "Образы не скачались за 3 попытки"
      exit 1
    fi
    log "Скачать не удалось, но все версии из compose.yml уже есть на сервере — запускаю с ними"
    break
  fi
  attempt=$((attempt + 1))
  sleep $((attempt * 15))
done

"$LITE_DIR/bin/free-ports.sh"

log "Контейнеры"
# Какие из сервисов со своим кодом уже работали: новый контейнер up
# создаст сам, и пересоздавать его следом незачем.
byli=" $(dc ps --services --status running 2>/dev/null | tr '\n' ' ') "
dc up -d --wait --wait-timeout 180 --remove-orphans
# Caddyfile подключён в контейнер одним файлом, а копирование на сервер
# кладёт на его место новый файл: работающий Caddy продолжает читать
# прежний, и новые маршруты (например, /realtime/v1) не появляются.
# Если файл в контейнере отличается от лежащего на сервере, — контейнер
# создаётся заново (секунды; сертификаты лежат в томе caddy-data).
want=$(sha256sum < "$LITE_DIR/Caddyfile" | cut -d' ' -f1)
have=$(dc exec -T caddy sha256sum /etc/caddy/Caddyfile 2>/dev/null | cut -d' ' -f1 || true)
if [ "$want" != "$have" ]; then
  log "Caddyfile изменился — пересоздаю caddy"
  dc up -d --no-deps --force-recreate --wait --wait-timeout 180 caddy
fi
# Рассыльщик и Realtime читают свой код (папку или файл из набора) один
# раз при старте. Код изменился с запуска контейнера — пересоздаём его
# (секунды); хеш кода, с которым он запущен, — в state/kod-<сервис>.
for pair in $KOD_SERVISOV; do
  service=${pair%%:*}
  want=$(kod_hash "${pair#*:}")
  have=$(cat "$STATE_DIR/kod-$service" 2>/dev/null || true)
  case "$byli" in *" $service "*) bylo=1 ;; *) bylo=0 ;; esac
  if [ "$bylo" = 0 ]; then
    printf '%s\n' "$want" > "$STATE_DIR/kod-$service"
  elif [ "$want" != "$have" ]; then
    log "Код $service изменился — пересоздаю $service"
    dc up -d --no-deps --force-recreate --wait --wait-timeout 180 "$service"
    printf '%s\n' "$want" > "$STATE_DIR/kod-$service"
  fi
done
dc ps --format 'table {{.Service}}\t{{.Status}}'
docker image prune -f >/dev/null
