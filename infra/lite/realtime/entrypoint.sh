#!/bin/sh
# Supabase Realtime на одном узле: «печенье» Erlang никому не передаётся,
# поэтому создаётся случайным при каждом запуске (как в официальном
# docker/volumes/realtime/docker-entrypoint.sh Supabase).
set -e
if [ -z "${RELEASE_COOKIE:-}" ]; then
  RELEASE_COOKIE="$(openssl rand -hex 28)"
  export RELEASE_COOKIE
fi
exec /usr/bin/tini -s -g -- /app/run.sh "$@"
