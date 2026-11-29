-- Служебная схема Supabase Realtime (совместная доска лаборатории,
-- infra/lite/compose.yml, сервис realtime). Таблицы в ней Realtime
-- создаёт сам при запуске; данных сайта он не читает.
create schema if not exists _realtime;
revoke all on schema _realtime from public;
