-- Direktanslutning med kort kod, i samma projekt som den befintliga Realtime-policyn.
-- Endast de tre uttryckligen beviljade RPC:erna exponeras via Data API.
begin;

create schema if not exists potato_room_private;
revoke all on schema potato_room_private from public, anon, authenticated, service_role;

create table if not exists potato_room_private.room_codes (
  code text primary key check (code collate "C" ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$'),
  owner_uid uuid not null,
  room text not null check (room collate "C" ~ '^[a-f0-9]{48}$'),
  host text not null check (host collate "C" ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null,
  retired_at timestamptz
);
create unique index if not exists potato_active_code_per_owner_room
  on potato_room_private.room_codes (owner_uid, room) where retired_at is null;
create index if not exists potato_room_code_expiry_index
  on potato_room_private.room_codes (expires_at);

create table if not exists potato_room_private.room_code_limits (
  owner_uid uuid not null,
  operation text not null check (operation in ('open', 'find', 'close')),
  window_started_at timestamptz not null,
  used integer not null check (used > 0),
  primary key (owner_uid, operation)
);
create index if not exists potato_room_code_limit_age_index
  on potato_room_private.room_code_limits (window_started_at);

alter table potato_room_private.room_codes enable row level security;
alter table potato_room_private.room_code_limits enable row level security;
revoke all on table potato_room_private.room_codes, potato_room_private.room_code_limits
  from public, anon, authenticated, service_role;

-- Samma rad låser konkurrerande anrop för samma konto och operation.
-- Överskriden gräns returnerar falskt utan att flytta fram tidsfönstret.
create or replace function potato_room_private.take_room_code_attempt(
  p_uid uuid, p_operation text, p_limit integer, p_at timestamptz
) returns boolean
language sql volatile security invoker strict
set search_path = ''
as $function$
  with counted as (
    insert into potato_room_private.room_code_limits as prior
      (owner_uid, operation, window_started_at, used)
    values (p_uid, p_operation, p_at, 1)
    on conflict (owner_uid, operation) do update
      set window_started_at = case
            when prior.window_started_at <= p_at - interval '1 minute' then p_at
            else prior.window_started_at end,
          used = case when prior.window_started_at <= p_at - interval '1 minute' then 1
                      else prior.used + 1 end
      where prior.window_started_at <= p_at - interval '1 minute' or prior.used < p_limit
    returning 1
  )
  select exists (select 1 from counted);
$function$;

-- En liten mängd städas per lyckat anrop. Utgångna och återkallade koder
-- är redan osynliga för find, men reserveras en stund så de inte återanvänds direkt.
create or replace function potato_room_private.prune_room_codes(p_at timestamptz)
returns void
language plpgsql volatile security invoker
set search_path = ''
as $function$
begin
  delete from potato_room_private.room_codes
  where code in (
    select code from potato_room_private.room_codes
    where expires_at <= p_at - interval '15 minutes'
    order by expires_at, code limit 48 for update skip locked
  );
  delete from potato_room_private.room_code_limits as target
  using (
    select owner_uid, operation from potato_room_private.room_code_limits
    where window_started_at <= p_at - interval '24 hours'
    order by window_started_at, owner_uid, operation limit 48 for update skip locked
  ) as stale
  where target.owner_uid = stale.owner_uid and target.operation = stale.operation;
end;
$function$;

create or replace function public.potato_open_room_code(p_room text, p_host text)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
  at_time timestamptz := pg_catalog.clock_timestamp();
  expires timestamptz;
  prior_code text;
  candidate text;
  assigned text;
  entropy bytea;
  word bigint;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if caller is null or not potato_room_private.take_room_code_attempt(caller, 'open', 6, at_time) then
    return null;
  end if;
  if p_room is null or pg_catalog.octet_length(p_room) <> 48 or p_room collate "C" !~ '^[a-f0-9]{48}$'
     or p_host is null or pg_catalog.octet_length(p_host) <> 64 or p_host collate "C" !~ '^[a-f0-9]{64}$' then
    return null;
  end if;
  perform potato_room_private.prune_room_codes(at_time);
  at_time := pg_catalog.clock_timestamp();
  expires := at_time + interval '5 minutes';
  update potato_room_private.room_codes
    set retired_at = at_time
    where owner_uid = caller and room = p_room and retired_at is null
    returning code into prior_code;

  for attempt in 1..16 loop
    -- De första fyra byten i ett slump-UUID saknar versions- och variantbitar.
    entropy := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    word := (pg_catalog.get_byte(entropy, 0)::bigint << 24)
         | (pg_catalog.get_byte(entropy, 1)::bigint << 16)
         | (pg_catalog.get_byte(entropy, 2)::bigint << 8)
         | pg_catalog.get_byte(entropy, 3)::bigint;
    candidate := '';
    for digit in 0..5 loop
      candidate := candidate || pg_catalog.substr(alphabet, ((word >> (27 - 5 * digit)) & 31)::integer + 1, 1);
    end loop;
    insert into potato_room_private.room_codes (code, owner_uid, room, host, expires_at)
      values (candidate, caller, p_room, p_host, expires)
      on conflict (code) do nothing
      returning code into assigned;
    if assigned is not null then
      return pg_catalog.jsonb_build_object('code', assigned, 'expires_at', expires);
    end if;
  end loop;

  -- Behåll ursprunglig generation om ingen ledig kod hann väljas.
  if prior_code is not null then
    update potato_room_private.room_codes set retired_at = null where code = prior_code;
  end if;
  return null;
end;
$function$;

create or replace function public.potato_find_room_code(p_code text)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
  at_time timestamptz := pg_catalog.clock_timestamp();
  candidate text;
  result jsonb;
begin
  if caller is null or not potato_room_private.take_room_code_attempt(caller, 'find', 12, at_time) then
    return null;
  end if;
  if p_code is null or pg_catalog.octet_length(p_code) <> 6 then return null; end if;
  candidate := pg_catalog.upper(p_code collate "C");
  if candidate collate "C" !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then return null; end if;
  perform potato_room_private.prune_room_codes(at_time);
  select pg_catalog.jsonb_build_object('room', r.room, 'host', r.host)
    into result
    from potato_room_private.room_codes as r
    where r.code = candidate and r.retired_at is null and r.expires_at > pg_catalog.clock_timestamp();
  return result;
end;
$function$;

create or replace function public.potato_close_room_code(p_room text, p_code text)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
  at_time timestamptz := pg_catalog.clock_timestamp();
  candidate text;
begin
  if caller is null or not potato_room_private.take_room_code_attempt(caller, 'close', 12, at_time) then
    return false;
  end if;
  if p_room is null or pg_catalog.octet_length(p_room) <> 48 or p_room collate "C" !~ '^[a-f0-9]{48}$'
     or p_code is null or pg_catalog.octet_length(p_code) <> 6 then return false; end if;
  candidate := pg_catalog.upper(p_code collate "C");
  if candidate collate "C" !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then return false; end if;
  update potato_room_private.room_codes
    set retired_at = at_time
    where owner_uid = caller and room = p_room and code = candidate
      and retired_at is null and expires_at > pg_catalog.clock_timestamp();
  return found;
end;
$function$;

revoke all on function potato_room_private.take_room_code_attempt(uuid, text, integer, timestamptz),
  potato_room_private.prune_room_codes(timestamptz) from public, anon, authenticated, service_role;
revoke all on function public.potato_open_room_code(text, text), public.potato_find_room_code(text),
  public.potato_close_room_code(text, text) from public, anon, authenticated, service_role;
grant execute on function public.potato_open_room_code(text, text), public.potato_find_room_code(text),
  public.potato_close_room_code(text, text) to authenticated;

notify pgrst, 'reload schema';
commit;
