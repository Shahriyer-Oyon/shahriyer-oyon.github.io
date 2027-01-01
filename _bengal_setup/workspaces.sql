-- One private, revision-checked workspace per confirmed Supabase user.
begin;
create table if not exists public.bs_workspaces (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision >= 1),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'
     and octet_length(snapshot::text) <= 3000000),
  changed_at timestamptz not null default now()
);
alter table public.bs_workspaces enable row level security;
revoke all on table public.bs_workspaces from public, anon, authenticated;
grant select on table public.bs_workspaces to authenticated;
grant insert (snapshot) on public.bs_workspaces to authenticated;
grant update (snapshot) on public.bs_workspaces to authenticated;
drop policy if exists bs_personal on public.bs_workspaces;
create policy bs_personal on public.bs_workspaces for all to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);
create or replace function public.bs_workspace_version() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  new.revision = old.revision + 1;
  new.changed_at = now();
  return new;
end;
$$;
revoke execute on function public.bs_workspace_version() from public, anon, authenticated;
drop trigger if exists bs_revision on public.bs_workspaces;
create trigger bs_revision before update on public.bs_workspaces
  for each row execute function public.bs_workspace_version();
commit;
