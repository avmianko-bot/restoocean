-- RestoOcean 1.9.5 · coduri cu litere la produse (12A, B1) și coduri pentru etichete (30 = ceapă: 12-30 = „FĂRĂ CEAPĂ”, 12+30 = „+ CEAPĂ”)
-- (aplicat în Supabase ca migrarea „letter_codes_and_labels”; aditiv: nu schimbă și nu șterge niciun rând)

-- Codurile din cifre (1–9999) rămân în `code`, ca aplicațiile mai vechi de 1.9.5 să le vadă în continuare; cele cu litere stau în `code_text`.
alter table public.ro_menu_items add column if not exists code_text text
  constraint ro_menu_items_code_text_format check (code_text ~ '^[A-Z0-9]{1,8}$');
create unique index if not exists ro_menu_items_code_text_uniq on public.ro_menu_items (restaurant_id, code_text) where code_text is not null;

-- Etichetele sunt rândurile din `ro_extras` (fostele „Extra”): primesc un cod, cel scris după minus sau plus la „Comandă nouă”.
-- În comandă, cele cu minus ajung în `ro_order_items.removed_ingredient_ids`, cele cu plus în `extra_ids` (coloane care existau deja).
alter table public.ro_extras add column if not exists code text
  constraint ro_extras_code_format check (code ~ '^[A-Z0-9]{1,8}$');
create unique index if not exists ro_extras_code_uniq on public.ro_extras (restaurant_id, code) where code is not null;

-- O etichetă nouă sau schimbată ajunge imediat pe tablete, ca produsele.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ro_extras') then
    alter publication supabase_realtime add table public.ro_extras;
  end if;
end $$;

notify pgrst, 'reload schema';
