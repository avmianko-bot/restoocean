-- RestoOcean · stație aleasă manual pe linia comenzii (opțional); altfel stația preparatului din meniu
create or replace function public.ro_create_order(p_number int, p_table text, p_waiter text, p_items jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare rid uuid := public.ro_rid(); oid uuid; it jsonb; mi public.ro_menu_items; mx int; sid uuid; begin
  if not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  select order_number_max into mx from public.ro_restaurants where id=rid;
  if p_number<1 or p_number>mx then raise exception 'number out of range'; end if;
  if jsonb_array_length(coalesce(p_items,'[]'))=0 then raise exception 'empty order'; end if;
  insert into public.ro_orders(restaurant_id,number,table_label,waiter_name) values(rid,p_number,p_table,p_waiter) returning id into oid;
  for it in select * from jsonb_array_elements(p_items) loop
    select * into mi from public.ro_menu_items where id=(it->>'menu_item_id')::uuid and restaurant_id=rid and active;
    if not found then raise exception 'menu item unavailable'; end if;
    sid := mi.station_id;
    if nullif(it->>'station_id','') is not null then
      select id into sid from public.ro_stations where id=(it->>'station_id')::uuid and restaurant_id=rid;
      if sid is null then raise exception 'station unavailable'; end if;
    end if;
    insert into public.ro_order_items(order_id,restaurant_id,menu_item_id,station_id,qty,removed_ingredient_ids,removed_group_ids,extra_ids,free_note,timer_mode,target_seconds)
    values(oid,rid,mi.id,sid,coalesce((it->>'qty')::int,1),
      coalesce(array(select jsonb_array_elements_text(it->'removed_ingredient_ids'))::uuid[],'{}'),
      coalesce(array(select jsonb_array_elements_text(it->'removed_group_ids'))::uuid[],'{}'),
      coalesce(array(select jsonb_array_elements_text(it->'extra_ids'))::uuid[],'{}'),
      it->>'free_note', coalesce(it->>'timer_mode','down'), coalesce((it->>'target_seconds')::int,mi.prep_seconds));
  end loop;
  return oid; end $$;
