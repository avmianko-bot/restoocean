-- RestoOcean 2.0.0 · „La pachet”, „S-a terminat”, minutele de întârziere, trimiterea fără dubluri (și produse adăugate la o comandă trimisă), vânzările pe zile
-- (aplicat în Supabase ca migrarea „version_2_0_0”; aditiv: nu schimbă și nu șterge niciun rând, iar aplicațiile mai vechi merg mai departe)

-- Semnul „La pachet” de pe comandă.
alter table public.ro_orders add column if not exists takeaway boolean not null default false;

-- „S-a terminat”: produsul e oprit cu mâna, din Casier sau de pe tabletă, fără să se atingă cantitatea numărată.
alter table public.ro_stock add column if not exists stopped boolean not null default false;

-- După câte minute se colorează o comandă: întâi galben, apoi roșu. Aceleași pentru Casier și pentru toate tabletele.
alter table public.ro_restaurants add column if not exists warn_minutes integer not null default 10
  constraint ro_restaurants_warn_minutes_check check (warn_minutes between 1 and 240);
alter table public.ro_restaurants add column if not exists late_minutes integer not null default 20
  constraint ro_restaurants_late_minutes_check check (late_minutes between 1 and 240);
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ro_restaurants') then
    alter publication supabase_realtime add table public.ro_restaurants;
  end if;
end $$;

-- Trimite produse la bucătar. Fiecare produs vine cu id-ul lui, făcut de Casier: dacă răspunsul s-a pierdut și aceeași trimitere ajunge a doua oară, nu se dublează nimic.
-- Unde ajung: la comanda `p_order`, dacă e încă activă; altfel la comanda cu același număr aflată la bucătar; altfel într-o comandă nouă
-- (una gata, cu același număr, se închide ca servită și îi lasă numărul). Întoarce id-ul comenzii.
create or replace function public.ro_send_order(p_number integer, p_items jsonb, p_takeaway boolean default null, p_order uuid default null)
 returns uuid
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare rid uuid := public.ro_rid(); oid uuid; it jsonb; mi public.ro_menu_items; mx int; sid uuid; begin
  if rid is null or not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  if jsonb_array_length(coalesce(p_items,'[]'))=0 then raise exception 'empty order'; end if;
  perform pg_advisory_xact_lock(hashtextextended('ro_send_order:' || rid::text, 0));

  -- a ajuns deja (toate produsele unei trimiteri se scriu odată, deci e destul unul)
  select i.order_id into oid from public.ro_order_items i where i.id=(p_items->0->>'id')::uuid and i.restaurant_id=rid;
  if found then return oid; end if;

  select o.id into oid from public.ro_orders o where o.id=p_order and o.restaurant_id=rid and o.status in ('open','complete');
  if oid is null then
    select order_number_max into mx from public.ro_restaurants where id=rid;
    if p_number<1 or p_number>mx then raise exception 'number out of range'; end if;
    select o.id into oid from public.ro_orders o where o.restaurant_id=rid and o.number=p_number and o.status='open'
      and exists(select 1 from public.ro_order_items i where i.order_id=o.id and i.status<>'done');
  end if;
  if oid is null then
    update public.ro_orders set status='served' where restaurant_id=rid and number=p_number and status in ('open','complete');
    insert into public.ro_orders(restaurant_id,number,takeaway) values(rid,p_number,coalesce(p_takeaway,false)) returning id into oid;
  elsif p_takeaway is not null then
    update public.ro_orders set takeaway=p_takeaway where id=oid and takeaway<>p_takeaway;
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into mi from public.ro_menu_items where id=(it->>'menu_item_id')::uuid and restaurant_id=rid and active;
    if not found then raise exception 'menu item unavailable'; end if;
    sid := mi.station_id;
    if nullif(it->>'station_id','') is not null then
      select id into sid from public.ro_stations where id=(it->>'station_id')::uuid and restaurant_id=rid;
      if sid is null then raise exception 'station unavailable'; end if;
    end if;
    insert into public.ro_order_items(id,order_id,restaurant_id,menu_item_id,station_id,qty,removed_ingredient_ids,extra_ids,free_note,timer_mode,target_seconds)
    values(coalesce((it->>'id')::uuid,gen_random_uuid()),oid,rid,mi.id,sid,coalesce((it->>'qty')::int,1),
      coalesce(array(select jsonb_array_elements_text(it->'removed_ingredient_ids'))::uuid[],'{}'),
      coalesce(array(select jsonb_array_elements_text(it->'extra_ids'))::uuid[],'{}'),
      it->>'free_note', coalesce(it->>'timer_mode','down'), coalesce((it->>'target_seconds')::int,mi.prep_seconds));
  end loop;
  -- la o comandă care era gata, produsul adăugat o trimite înapoi la bucătar
  update public.ro_orders set status='open', completed_at=null where id=oid and status='complete';
  return oid; end $function$;
revoke all on function public.ro_send_order(integer,jsonb,boolean,uuid) from public, anon;
grant execute on function public.ro_send_order(integer,jsonb,boolean,uuid) to authenticated;

-- Ce s-a vândut între două momente, pe produs și pe bucătar. Ora la care începe ziua o știe aplicația, nu serverul.
-- `with_ids` = produsele scrise ca literă după cod (12E = produsul 12 cu produsul E); ele stau în `extra_ids`, lângă etichetele cu plus.
create or replace function public.ro_sales(p_from timestamptz, p_to timestamptz)
 returns table(menu_item_id uuid, with_ids uuid[], station_id uuid, total integer)
 language sql
 stable
 set search_path to ''
as $function$
  select i.menu_item_id, v.ids, i.station_id, sum(i.qty)::integer
  from public.ro_order_items i
  cross join lateral (select coalesce(array_agg(m.id order by m.id),'{}'::uuid[]) as ids from public.ro_menu_items m where m.id=any(i.extra_ids)) v
  where i.restaurant_id=public.ro_rid() and i.status='done' and i.done_at>=p_from and i.done_at<p_to
  group by i.menu_item_id, v.ids, i.station_id
$function$;
revoke all on function public.ro_sales(timestamptz,timestamptz) from public, anon;
grant execute on function public.ro_sales(timestamptz,timestamptz) to authenticated;

notify pgrst, 'reload schema';
