-- Journeyman is 18+ only (decided Nov 27, 2026).
-- Run once on the live project, which was created with the first schema.
drop policy if exists "create own profile" on public.profiles;

create or replace function private.learner_can_apply() returns boolean
language sql stable security definer set search_path = private, public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role = 'learner')
$$;

alter table public.profiles drop constraint if exists shop_owners_are_adults;
alter table public.profiles drop column if exists parent_consent;
alter table public.profiles drop column if exists age_group;
alter table public.profiles add column adult_confirmed boolean not null check (adult_confirmed);

create policy "create own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());
