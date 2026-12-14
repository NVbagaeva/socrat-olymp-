#!/bin/bash
# «Перезапустить сервис»: сначала снимок для разбора (состояние
# контейнеров, память, журнал сервиса, долгие запросы в базе), затем
# перезапуск и ожидание здоровья. Нужен, когда контейнер завис в
# unhealthy: «Развернуть» и «Обновить» делают `up -d --wait` и такой
# контейнер не пересоздают (так было с rest 14.12.2026).
#
# SERVICE — rest, notifier, auth или caddy. Файлы на сервере не меняются.
. "$(dirname "$0")/lib.sh"

case "${SERVICE:-}" in
  rest | notifier | auth | caddy) ;;
  *) echo "Неизвестный сервис: '${SERVICE:-}'" >&2; exit 2 ;;
esac

ssh_setup
dc="$REMOTE_DIR/bin/dc"
snimok="$WORK/restart.log"
: > "$snimok"

{
  log "Контейнеры до перезапуска"
  on_server "$dc ps --format 'table {{.Service}}\t{{.Status}}'" || true
  log "Память"
  on_server "docker stats --no-stream --format 'table {{.Name}}\t{{.MemUsage}}\t{{.CPUPerc}}'" || true
  log "Журнал $SERVICE за 3 часа (последние 150 строк)"
  on_server "$dc logs --no-color --since 3h --tail 150 $SERVICE" 2>&1 || true
  log "Запросы в базе дольше минуты"
  on_server "$dc exec -T db psql -U postgres -d postgres -X -P pager=off -c \"
    select pid, usename, state, wait_event_type, now() - query_start as dlitsya, left(query, 160) as zapros
    from pg_stat_activity
    where state <> 'idle' and pid <> pg_backend_pid() and now() - query_start > interval '1 minute'
    order by query_start\"" || true
  log "Подключения к базе по ролям"
  on_server "$dc exec -T db psql -U postgres -d postgres -X -P pager=off -c \"
    select usename, state, count(*) from pg_stat_activity group by 1, 2 order by 1, 2\"" || true
} 2>&1 | tee -a "$snimok"

log "Перезапуск $SERVICE" | tee -a "$snimok"
on_server "$dc restart $SERVICE" 2>&1 | tee -a "$snimok"

# Здоровье: до 2 минут, раз в 5 секунд.
status=1
for _ in $(seq 24); do
  sostoyanie=$(on_server "docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' \$($dc ps -q $SERVICE)" 2>/dev/null || true)
  if [ "$sostoyanie" = healthy ] || [ "$sostoyanie" = running ]; then
    status=0
    break
  fi
  sleep 5
done
if [ "$status" = 0 ]; then
  log "$SERVICE: $sostoyanie" | tee -a "$snimok"
else
  log "$SERVICE не стал здоровым за 2 минуты (сейчас: ${sostoyanie:-неизвестно})" | tee -a "$snimok"
fi

summary <<MD
### Перезапуск $SERVICE

\`\`\`
$(cat "$snimok")
\`\`\`
MD
exit "$status"
