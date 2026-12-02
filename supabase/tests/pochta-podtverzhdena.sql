-- Только для проверок: новые аккаунты наборов сразу с подтверждённой
-- почтой, как старые (миграция …_registraciya.sql заводит им строку
-- public.pochta без подтверждения). Путь подтверждения ссылкой
-- проверяет registraciya.test.sql — туда этот файл не подключается.
create schema if not exists proverki;
create or replace function proverki.pochta_srazu()
returns trigger language plpgsql as $$
begin
  new.podtverzhdena_at := coalesce(new.podtverzhdena_at, now());
  new.pismo_nuzhno_s := null;
  return new;
end $$;
create trigger pochta_srazu before insert on public.pochta
  for each row execute function proverki.pochta_srazu();
