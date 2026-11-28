-- Two-factor login (authenticator app). Once someone turns it on, the
-- database itself refuses their data to any session that hasn't passed the
-- second step (aal2), so a stolen password alone gets nothing.
create or replace function private.mfa_ok() returns boolean
language sql stable security definer set search_path = auth as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
revoke all on function private.mfa_ok() from public, anon;
grant execute on function private.mfa_ok() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles','shops','jobs','applications','apprenticeships','hour_entries',
                           'skills','reports','blocks','notifications'] loop
    execute format('drop policy if exists "second step passed" on public.%I', t);
    execute format('create policy "second step passed" on public.%I as restrictive for all to authenticated
                    using ((select private.mfa_ok())) with check ((select private.mfa_ok()))', t);
  end loop;
end $$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = private, public, auth as $$
  select private.mfa_ok() and exists (
    select 1 from auth.users u join private.admins a on lower(a.email) = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null)
$$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if not private.mfa_ok() then raise exception 'Enter your authenticator code first'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- The job list policy looked inside applications directly; with the new
-- policy on every table that made Postgres see a loop. Look it up through a
-- helper instead (same rule: you can still see a job you applied to).
create or replace function private.i_applied(p_job uuid) returns boolean
language sql stable security definer set search_path = private, public as $$
  select exists (select 1 from applications a where a.job_id = p_job and a.learner_id = auth.uid()) $$;
revoke all on function private.i_applied(uuid) from public, anon;
grant execute on function private.i_applied(uuid) to authenticated;
drop policy if exists "see open jobs at verified shops, and my own" on public.jobs;
create policy "see open jobs at verified shops, and my own"
  on public.jobs for select to authenticated
  using (shop_id = private.my_shop_id()
         or (not private.is_blocked_between(auth.uid(), private.shop_owner(shop_id))
             and ((is_open and exists (select 1 from shops s where s.id = jobs.shop_id and s.verified))
                  or private.i_applied(jobs.id))));

-- Same for the shop list (a learner can see the shop they work at).
create or replace function private.i_work_at(p_shop uuid) returns boolean
language sql stable security definer set search_path = private, public as $$
  select exists (select 1 from apprenticeships ap where ap.shop_id = p_shop and ap.learner_id = auth.uid()) $$;
revoke all on function private.i_work_at(uuid) from public, anon;
grant execute on function private.i_work_at(uuid) to authenticated;
drop policy if exists "see verified shops and my own" on public.shops;
create policy "see verified shops and my own"
  on public.shops for select to authenticated
  using (owner_id = auth.uid()
         or (not private.is_blocked_between(auth.uid(), owner_id)
             and (verified or private.i_work_at(shops.id))));
