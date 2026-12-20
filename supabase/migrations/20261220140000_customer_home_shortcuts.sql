-- Lead review required. Apply only through the project's reviewed migration process.
create table public.customer_home_shortcuts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null default 0 check (version >= 0),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array')
);

alter table public.customer_home_shortcuts enable row level security;
create policy customer_home_shortcuts_read_own on public.customer_home_shortcuts
  for select to authenticated using (user_id = auth.uid());
revoke all on public.customer_home_shortcuts from public, anon, authenticated;
grant select on public.customer_home_shortcuts to authenticated;

create function public.save_customer_home_shortcuts(p_owner_id uuid, p_expected_version integer, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  owner_id uuid := auth.uid();
  current_row public.customer_home_shortcuts%rowtype;
  item jsonb;
begin
  if owner_id is null then raise exception 'authentication_required'; end if;
  if p_owner_id is distinct from owner_id then raise exception 'account_changed'; end if;
  if p_expected_version is null or p_expected_version < 0 or
     p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'invalid_shortcuts';
  end if;
  if jsonb_array_length(p_items) > 30 then raise exception 'invalid_shortcuts'; end if;
  for item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) <> 'object' or jsonb_typeof(item->'id') is distinct from 'string' or
       length(trim(item->>'id')) not between 1 and 100 or
       jsonb_typeof(item->'name') is distinct from 'string' or length(trim(item->>'name')) not between 1 and 60 or
       (item->'placeId' is not null and jsonb_typeof(item->'placeId') not in ('string', 'null')) then
      raise exception 'invalid_shortcuts';
    end if;
    if item->>'placeId' is not null then
      perform 1 from public.saved_places
        where id::text = item->>'placeId' and user_id = owner_id for key share;
      if not found then raise exception 'invalid_saved_place'; end if;
    end if;
  end loop;
  if (select count(*) from jsonb_array_elements(p_items)) <>
     (select count(distinct value->>'id') from jsonb_array_elements(p_items)) then
    raise exception 'invalid_shortcuts';
  end if;
  insert into public.customer_home_shortcuts(user_id) values (owner_id) on conflict do nothing;
  update public.customer_home_shortcuts set items = p_items, version = version + 1
    where user_id = owner_id and version = p_expected_version returning * into current_row;
  if found then
    return jsonb_build_object('applied', true, 'version', current_row.version, 'items', current_row.items);
  end if;
  select * into current_row from public.customer_home_shortcuts where user_id = owner_id;
  return jsonb_build_object('applied', false, 'version', current_row.version, 'items', current_row.items);
end;
$$;
revoke all on function public.save_customer_home_shortcuts(uuid, integer, jsonb) from public, anon;
grant execute on function public.save_customer_home_shortcuts(uuid, integer, jsonb) to authenticated;

create function public.unlink_deleted_home_shortcut_place()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.customer_home_shortcuts s set
    items = (select coalesce(jsonb_agg(case when value->>'placeId' = old.id::text
      then jsonb_set(value, '{placeId}', 'null'::jsonb) else value end order by ord), '[]'::jsonb)
      from jsonb_array_elements(s.items) with ordinality as entries(value, ord)),
    version = s.version + 1
  where s.user_id = old.user_id and exists (
    select 1 from jsonb_array_elements(s.items) where value->>'placeId' = old.id::text
  );
  return old;
end;
$$;
revoke all on function public.unlink_deleted_home_shortcut_place() from public, anon, authenticated;
create trigger unlink_deleted_home_shortcut_place after delete on public.saved_places
  for each row execute function public.unlink_deleted_home_shortcut_place();
