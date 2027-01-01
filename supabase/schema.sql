-- Run once in the Supabase SQL Editor for the Tuntaz project.
-- Member emails are intentionally not stored in this public schema file.

create table if not exists public.tuntaz_members (
  email text primary key,
  added_at timestamptz not null default now()
);

create table if not exists public.tuntaz_tasks (
  id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.tuntaz_members enable row level security;
alter table public.tuntaz_tasks enable row level security;
revoke all on public.tuntaz_members from anon, authenticated;
grant select, insert, update, delete on public.tuntaz_tasks to authenticated;

create or replace function public.is_tuntaz_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tuntaz_members as member
    where lower(member.email) = lower(auth.jwt() ->> 'email')
  );
$$;

revoke all on function public.is_tuntaz_member() from public, anon;
grant execute on function public.is_tuntaz_member() to authenticated;

drop policy if exists "Tuntaz members can read tasks" on public.tuntaz_tasks;
create policy "Tuntaz members can read tasks"
  on public.tuntaz_tasks for select to authenticated
  using (public.is_tuntaz_member());

drop policy if exists "Tuntaz members can add tasks" on public.tuntaz_tasks;
create policy "Tuntaz members can add tasks"
  on public.tuntaz_tasks for insert to authenticated
  with check (public.is_tuntaz_member());

drop policy if exists "Tuntaz members can edit tasks" on public.tuntaz_tasks;
create policy "Tuntaz members can edit tasks"
  on public.tuntaz_tasks for update to authenticated
  using (public.is_tuntaz_member())
  with check (public.is_tuntaz_member());

drop policy if exists "Tuntaz members can delete tasks" on public.tuntaz_tasks;
create policy "Tuntaz members can delete tasks"
  on public.tuntaz_tasks for delete to authenticated
  using (public.is_tuntaz_member());

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'tuntaz_tasks'
  ) then
    alter publication supabase_realtime add table public.tuntaz_tasks;
  end if;
end;
$$;
