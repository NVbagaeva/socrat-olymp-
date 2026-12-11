-- Отчёт «Посмотреть подробнее» (perf/kabinet.md): у ученика 1 в «ДЗ № 1»
-- шесть подходов устного счёта по 50 примеров (300 примеров, каждый
-- седьмой — неверный) и ответы по 10 карточкам. Пишется напрямую: ДЗ в
-- seed-3 уже сдано, а функции ученика после сдачи запись не принимают.
\set ON_ERROR_STOP on
set client_min_messages = warning;
do $$
declare
  hw uuid := (select id from public.homework2 where title = 'ДЗ № 1');
  u uuid := 'c0000000-0000-0000-0000-000000000001';
  us uuid := (select id from public.homework2_items where homework_id = hw and kind = 'ustnyy');
  ka uuid := (select id from public.homework2_items where homework_id = hw and kind = 'kartochki');
  ph uuid; n int; k int; a int; ok boolean;
begin
  for n in 1..6 loop
    ph := gen_random_uuid();
    insert into public.homework2_ustnyy_podhody (id, item_id, homework_id, user_id, created_at, rezhim, sek, vsego,
                                                 verno, plus)
      values (ph, us, hw, u, now() - (7 - n) * interval '1 hour', 'seriya', 150, 50, 0, 0);
    for k in 1..50 loop
      a := 11 + (n * 50 + k) % 20;
      ok := (n * 50 + k) % 7 <> 0;
      insert into public.homework2_ustnyy_primery (podhod_id, user_id, pos, priyom, d, expr, tekst, otvet, vvod, verno, ms)
        values (ph, u, k, 'kvadraty-11-30', array[a::text], a || '^2', a || '²', (a * a)::text,
                case when ok then (a * a)::text else (a * a + 10)::text end, ok, 1500 + (k * 37) % 2000);
    end loop;
    update public.homework2_ustnyy_podhody set verno = (select count(*) from public.homework2_ustnyy_primery
                                                          where podhod_id = ph and verno), plus = 0
     where id = ph;
  end loop;
  for k in 1..10 loop
    insert into public.homework2_kartochki (item_id, user_id, homework_id, card_id, tekst, znayu, ne_znayu, posledniy)
      values (ka, u, hw, '5-karta-' || k, 'Карточка ' || k || ': $P(A) = \frac{m}{n}$', 1 + k % 2, k % 3, k % 3 = 0);
  end loop;
end $$;
