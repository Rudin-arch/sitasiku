-- Run once in the Supabase SQL editor before enabling cloud workspaces.
create table if not exists public.sitasiku_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now(),
  constraint workspace_is_object check (jsonb_typeof(data) = 'object')
);

alter table public.sitasiku_workspaces enable row level security;
revoke all on public.sitasiku_workspaces from anon;
grant select, insert, update on public.sitasiku_workspaces to authenticated;

create policy "Users can read their own workspace"
  on public.sitasiku_workspaces for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users can create their own workspace"
  on public.sitasiku_workspaces for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users can update their own workspace"
  on public.sitasiku_workspaces for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Revision check prevents silent overwrites when two devices edit concurrently.
create or replace function public.sitasiku_save_workspace(expected_revision bigint, next_data jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_revision bigint;
begin
  if auth.uid() is null or jsonb_typeof(next_data) <> 'object' then
    raise exception 'Invalid workspace request';
  end if;
  if expected_revision = 0 then
    insert into public.sitasiku_workspaces (user_id, data, revision)
    values (auth.uid(), next_data, 1)
    on conflict (user_id) do nothing
    returning revision into new_revision;
    if new_revision is not null then return new_revision; end if;
  end if;
  update public.sitasiku_workspaces
    set data = next_data, revision = revision + 1, updated_at = now()
    where user_id = auth.uid() and revision = expected_revision
    returning revision into new_revision;
  if new_revision is null then raise exception 'WORKSPACE_CONFLICT'; end if;
  return new_revision;
end;
$$;

revoke all on function public.sitasiku_save_workspace(bigint, jsonb) from public;
grant execute on function public.sitasiku_save_workspace(bigint, jsonb) to authenticated;
