-- RestoOcean · cod numeric pentru fiecare preparat (introducere rapidă la casier) și numere de comandă 1–30
-- (aplicat în Supabase ca migrarea „menu_item_codes_and_order_max_30”; aditiv, nu șterge nimic)
alter table public.ro_menu_items add column if not exists code integer;
alter table public.ro_menu_items drop constraint if exists ro_menu_items_code_range;
alter table public.ro_menu_items add constraint ro_menu_items_code_range check (code is null or (code >= 1 and code <= 9999));

-- preparatele existente primesc coduri 1, 2, 3 … în ordinea din meniu (se pot schimba oricând din Casier › Meniu)
with n as (
  select id, row_number() over (partition by restaurant_id order by sort, names->>'ro', id) as rn
  from public.ro_menu_items where code is null
)
update public.ro_menu_items m set code = n.rn from n where m.id = n.id;

-- un cod nu se repetă în același restaurant
create unique index if not exists ro_menu_items_code_uniq on public.ro_menu_items (restaurant_id, code) where code is not null;

-- numerele comenzilor: implicit de la 1 la 30 (setarea se poate schimba din Consolă › Stații și praguri)
alter table public.ro_restaurants alter column order_number_max set default 30;
update public.ro_restaurants set order_number_max = 30 where order_number_max = 20;
