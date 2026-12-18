-- RestoOcean · conectare cu nume și parolă (aditiv, nu modifică tabelele existente)
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ro_logins(
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.ro_restaurants on delete cascade,
  username text not null unique check (username = lower(username) and length(username) between 3 and 40),
  pass_hash text not null,
  role text not null check (role in ('kitchen','cashier','admin')),
  station_id uuid references public.ro_stations on delete set null,
  created_at timestamptz not null default now());
alter table public.ro_logins enable row level security;
revoke all on public.ro_logins from anon, authenticated;

create or replace function public.ro_create_login(p_user text, p_pass text, p_role text default 'kitchen', p_station uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare rid uuid := public.ro_rid(); sid uuid := p_station; lid uuid; u text := lower(trim(p_user)); begin
  if not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  if p_role not in ('kitchen','cashier','admin') then raise exception 'bad role'; end if;
  if length(u) < 3 then raise exception 'username too short'; end if;
  if length(coalesce(p_pass,'')) < 6 then raise exception 'password too short'; end if;
  if exists(select 1 from public.ro_logins where username=u) then raise exception 'username taken'; end if;
  if p_role='kitchen' and sid is null then
    insert into public.ro_stations(restaurant_id,name,sort) values(rid,u,(select coalesce(max(sort),0)+1 from public.ro_stations where restaurant_id=rid)) returning id into sid;
  end if;
  insert into public.ro_logins(restaurant_id,username,pass_hash,role,station_id)
    values(rid,u,extensions.crypt(p_pass,extensions.gen_salt('bf')),p_role,sid) returning id into lid;
  return lid; end $$;

create or replace function public.ro_list_logins()
returns table(id uuid, username text, role text, station_id uuid, created_at timestamptz)
language plpgsql security definer set search_path='' as $$
begin
  if not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  return query select l.id,l.username,l.role,l.station_id,l.created_at from public.ro_logins l where l.restaurant_id=public.ro_rid() order by l.created_at;
end $$;

create or replace function public.ro_delete_login(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.ro_is_mgr() then raise exception 'forbidden'; end if;
  delete from public.ro_logins where id=p_id and restaurant_id=public.ro_rid();
end $$;

create or replace function public.ro_login(p_user text, p_pass text, p_lang text default 'ro', p_platform text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare r public.ro_logins; begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select * into r from public.ro_logins where username=lower(trim(p_user));
  if not found or r.pass_hash <> extensions.crypt(p_pass, r.pass_hash) then
    perform pg_sleep(1); raise exception 'invalid credentials'; end if;
  insert into public.ro_devices(id,restaurant_id,role,station_id,name,lang,platform)
    values(auth.uid(),r.restaurant_id,r.role,r.station_id,r.username,p_lang,p_platform)
    on conflict(id) do update set restaurant_id=excluded.restaurant_id, role=excluded.role, station_id=excluded.station_id, name=excluded.name, lang=excluded.lang;
  return r.restaurant_id; end $$;

revoke all on function public.ro_create_login(text,text,text,uuid), public.ro_list_logins(), public.ro_delete_login(uuid), public.ro_login(text,text,text,text) from public, anon;
grant execute on function public.ro_create_login(text,text,text,uuid), public.ro_list_logins(), public.ro_delete_login(uuid), public.ro_login(text,text,text,text) to authenticated;
