-- RestoOcean 3.1.0 · ștergerea istoricului, doar din Casier
-- (aditiv: doar adaugă o funcție; nu schimbă și nu șterge niciun rând, iar aplicațiile mai vechi merg mai departe)

-- Șterge ce s-a gătit între două momente, din comenzile închise (servite sau anulate); cele active rămân întregi. Întoarce câte comenzi au fost atinse.
-- Perioada se socotește ca în `ro_sales`, după ora la care produsul a fost gata, ca să dispară exact ce se vede în Istoric.
create or replace function public.ro_clear_history(p_from timestamptz, p_to timestamptz)
 returns integer
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare rid uuid := public.ro_rid(); n integer; begin
  if rid is null or not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  if p_from is null or p_to is null or p_from >= p_to then raise exception 'bad period'; end if;
  with gone as (
    delete from public.ro_order_items i using public.ro_orders o
    where o.id=i.order_id and o.restaurant_id=rid and i.restaurant_id=rid and o.status in ('served','cancelled')
      and coalesce(i.done_at,i.created_at)>=p_from and coalesce(i.done_at,i.created_at)<p_to
    returning i.order_id)
  select count(distinct order_id)::integer into n from gone;
  delete from public.ro_orders o where o.restaurant_id=rid and o.status in ('served','cancelled')
    and not exists(select 1 from public.ro_order_items i where i.order_id=o.id);
  return n; end $function$;
revoke all on function public.ro_clear_history(timestamptz,timestamptz) from public, anon;
grant execute on function public.ro_clear_history(timestamptz,timestamptz) to authenticated;

notify pgrst, 'reload schema';
