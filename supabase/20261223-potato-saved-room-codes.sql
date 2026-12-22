-- Requires 20261222-potato-room-codes.sql. Permanent code, temporary host presence.
-- Old and new RPCs share the existing primary key, so an old client cannot recycle
-- a saved factory's code. No new table/schema privileges or Realtime policy changes.
begin;

alter table potato_room_private.room_codes
  add column if not exists reserved_at timestamptz,
  add column if not exists lease_id uuid,
  add column if not exists lease_until timestamptz;
create unique index if not exists potato_saved_code_per_host_factory
  on potato_room_private.room_codes (owner_uid, room, host) where reserved_at is not null;
alter table potato_room_private.room_code_limits drop constraint if exists room_code_limits_operation_check;
alter table potato_room_private.room_code_limits add constraint room_code_limits_operation_check
  check (operation in ('open', 'find', 'close', 'touch'));

create or replace function potato_room_private.open_saved_room_code(p_room text, p_host text, p_preferred text default null)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
  at_time timestamptz := pg_catalog.clock_timestamp();
  lease uuid := pg_catalog.gen_random_uuid();
  expiry timestamptz;
  prior_code text;
  candidate text;
  assigned text;
  entropy bytea;
  word bigint;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if caller is null then return null; end if;
  -- Same caller/operation row serializes permanent opens, including against older opens.
  if not potato_room_private.take_room_code_attempt(caller, 'open', 6, at_time) then
    raise sqlstate 'PT429' using message = 'Too many room-code requests';
  end if;
  if p_room is null or pg_catalog.octet_length(p_room) <> 48
     or p_room collate "C" !~ '^[a-f0-9]{48}$'
     or p_room collate "C" ~ '^700000000000000000000000000000000000(?:[01][0-9a-f]){6}$'
     or p_host is null or pg_catalog.octet_length(p_host) <> 64
     or p_host collate "C" !~ '^[a-f0-9]{64}$' then return null; end if;

  at_time := pg_catalog.clock_timestamp();
  expiry := at_time + interval '2 minutes';
  update potato_room_private.room_codes
    set lease_id = lease, lease_until = expiry
    where owner_uid = caller and room = p_room and host = p_host and reserved_at is not null
    returning code into assigned;
  if assigned is not null then
    return pg_catalog.jsonb_build_object('code', assigned, 'expires_at', expiry, 'lease', lease);
  end if;

  -- Count only new bindings, after attempting to reopen an existing save. The
  -- caller's rate-limit row also serializes this count against concurrent opens.
  if (select pg_catalog.count(*) from potato_room_private.room_codes
      where owner_uid=caller and reserved_at is not null) >= 64 then
    raise sqlstate 'PT409' using message = 'Saved factory code limit reached';
  end if;

  -- Old UI generated codes only on demand and did not store them locally. Upgrade a
  -- previous code when the registry can still prove it belongs to this exact factory.
  -- Expired rows are eligible if still present; never claim an unverified preferred value.
  if p_preferred is not null and pg_catalog.octet_length(p_preferred) = 6 then
    prior_code := pg_catalog.upper(p_preferred collate "C");
  end if;
  select r.code into candidate
    from potato_room_private.room_codes as r
    where r.owner_uid = caller and r.room = p_room and r.host = p_host and r.reserved_at is null
    order by (r.code = prior_code) desc nulls last, r.expires_at desc, r.code
    limit 1 for update;
  if candidate is not null then
    -- Legacy RPCs test retired_at and prune by expires_at. Keep the saved code outside
    -- the legacy rotation/cleanup protocol; only the new online lease governs lookup.
    update potato_room_private.room_codes
      set reserved_at = at_time, retired_at = coalesce(retired_at, at_time),
          expires_at = 'infinity', lease_id = lease, lease_until = expiry
      where code = candidate returning code into assigned;
    return pg_catalog.jsonb_build_object('code', assigned, 'expires_at', expiry, 'lease', lease);
  end if;

  for attempt in 1..16 loop
    entropy := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    word := (pg_catalog.get_byte(entropy, 0)::bigint << 24)
         | (pg_catalog.get_byte(entropy, 1)::bigint << 16)
         | (pg_catalog.get_byte(entropy, 2)::bigint << 8)
         | pg_catalog.get_byte(entropy, 3)::bigint;
    candidate := '';
    for digit in 0..5 loop
      candidate := candidate || pg_catalog.substr(alphabet, ((word >> (27 - 5 * digit)) & 31)::integer + 1, 1);
    end loop;
    insert into potato_room_private.room_codes
      (code, owner_uid, room, host, expires_at, retired_at, reserved_at, lease_id, lease_until)
      values (candidate, caller, p_room, p_host, 'infinity', at_time, at_time, lease, expiry)
      on conflict (code) do nothing returning code into assigned;
    if assigned is not null then
      return pg_catalog.jsonb_build_object('code', assigned, 'expires_at', expiry, 'lease', lease);
    end if;
  end loop;
  return null;
end;
$function$;

create or replace function potato_room_private.touch_saved_room_code(p_room text, p_code text, p_lease uuid)
returns jsonb
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
  at_time timestamptz := pg_catalog.clock_timestamp();
  expiry timestamptz;
begin
  if caller is null then return null; end if;
  if not potato_room_private.take_room_code_attempt(caller, 'touch', 24, at_time) then
    raise sqlstate 'PT429' using message = 'Too many room-code requests';
  end if;
  if p_room is null or pg_catalog.octet_length(p_room) <> 48
     or p_code is null or pg_catalog.octet_length(p_code) <> 6 or p_lease is null then return null; end if;
  -- Old renewal/close packets cannot touch another open session. The current host
  -- may resume the same generation after OS/browser suspension if it is still its own.
  update potato_room_private.room_codes
    set lease_until = pg_catalog.clock_timestamp() + interval '2 minutes'
    where owner_uid = caller and room = p_room and code = pg_catalog.upper(p_code collate "C")
      and reserved_at is not null and lease_id = p_lease
    returning lease_until into expiry;
  return case when expiry is null then null else pg_catalog.jsonb_build_object('expires_at', expiry) end;
end;
$function$;

create or replace function potato_room_private.close_saved_room_code(p_room text, p_code text, p_lease uuid)
returns boolean
language plpgsql volatile security definer
set search_path = ''
as $function$
declare
  caller uuid := auth.uid();
begin
  if caller is null or not potato_room_private.take_room_code_attempt(caller, 'close', 12, pg_catalog.clock_timestamp()) then return false; end if;
  if p_room is null or pg_catalog.octet_length(p_room) <> 48
     or p_code is null or pg_catalog.octet_length(p_code) <> 6 or p_lease is null then return false; end if;
  update potato_room_private.room_codes
    set lease_id = null, lease_until = null
    where owner_uid = caller and room = p_room and code = pg_catalog.upper(p_code collate "C")
      and reserved_at is not null and lease_id = p_lease;
  return found;
end;
$function$;

create or replace function potato_room_private.find_saved_room_code(p_code text)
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
  if caller is null then return null; end if;
  if not potato_room_private.take_room_code_attempt(caller, 'find', 12, at_time) then
    raise sqlstate 'PT429' using message = 'Too many room-code requests';
  end if;
  if p_code is null or pg_catalog.octet_length(p_code) <> 6 then return null; end if;
  candidate := pg_catalog.upper(p_code collate "C");
  if candidate collate "C" !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$' then return null; end if;
  perform potato_room_private.prune_room_codes(at_time);
  select case when r.reserved_at is not null and (r.lease_until is null or r.lease_until <= pg_catalog.clock_timestamp())
      then pg_catalog.jsonb_build_object('offline', true)
      else pg_catalog.jsonb_build_object('room', r.room, 'host', r.host)
    end into result from potato_room_private.room_codes as r
    where code = candidate and (r.reserved_at is not null
      or (r.retired_at is null and r.expires_at > pg_catalog.clock_timestamp()));
  return result;
end;
$function$;

-- Only these thin invokers are exposed by the default public Data API. The
-- privileged bodies remain in the non-exposed schema, with no table privileges.
create or replace function public.potato_open_saved_room_code(p_room text, p_host text, p_preferred text default null)
returns jsonb language sql volatile security invoker set search_path = ''
as $wrapper$ select potato_room_private.open_saved_room_code(p_room, p_host, p_preferred); $wrapper$;
create or replace function public.potato_touch_saved_room_code(p_room text, p_code text, p_lease uuid)
returns jsonb language sql volatile security invoker set search_path = ''
as $wrapper$ select potato_room_private.touch_saved_room_code(p_room, p_code, p_lease); $wrapper$;
create or replace function public.potato_close_saved_room_code(p_room text, p_code text, p_lease uuid)
returns boolean language sql volatile security invoker set search_path = ''
as $wrapper$ select potato_room_private.close_saved_room_code(p_room, p_code, p_lease); $wrapper$;
create or replace function public.potato_find_saved_room_code(p_code text)
returns jsonb language sql volatile security invoker set search_path = ''
as $wrapper$ select potato_room_private.find_saved_room_code(p_code); $wrapper$;

-- Already loaded clients can still use the same code when an old invitation is
-- promoted. Keep their original null response for offline, unknown, and rate-limited.
create or replace function public.potato_find_room_code(p_code text)
returns jsonb
language plpgsql volatile security invoker
set search_path = ''
as $function$
declare
  response jsonb;
begin
  response := public.potato_find_saved_room_code(p_code);
  return case when response->>'offline' = 'true' then null else response end;
exception when sqlstate 'PT429' then
  return null;
end;
$function$;

grant usage on schema potato_room_private to authenticated;
revoke all on function potato_room_private.open_saved_room_code(text, text, text),
  potato_room_private.touch_saved_room_code(text, text, uuid), potato_room_private.close_saved_room_code(text, text, uuid),
  potato_room_private.find_saved_room_code(text) from public, anon, authenticated, service_role;
grant execute on function potato_room_private.open_saved_room_code(text, text, text),
  potato_room_private.touch_saved_room_code(text, text, uuid), potato_room_private.close_saved_room_code(text, text, uuid),
  potato_room_private.find_saved_room_code(text) to authenticated;
revoke all on function public.potato_open_saved_room_code(text, text, text),
  public.potato_touch_saved_room_code(text, text, uuid), public.potato_close_saved_room_code(text, text, uuid),
  public.potato_find_saved_room_code(text) from public, anon, authenticated, service_role;
grant execute on function public.potato_open_saved_room_code(text, text, text),
  public.potato_touch_saved_room_code(text, text, uuid), public.potato_close_saved_room_code(text, text, uuid),
  public.potato_find_saved_room_code(text) to authenticated;
notify pgrst, 'reload schema';
commit;
