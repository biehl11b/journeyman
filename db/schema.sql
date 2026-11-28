-- =====================================================================
-- TradeStart database (Supabase / Postgres)
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Safe to run on a brand-new project. Every table has row-level security
-- on, so the app's public key can only do what the rules below allow.
-- =====================================================================


-- ---------- Tables ----------------------------------------------------

-- One row per person who signs up (learner or shop owner).
create table public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  role           text not null check (role in ('learner','shop')),
  full_name      text not null check (char_length(full_name) between 1 and 80),
  town           text not null check (char_length(town) between 1 and 60),
  -- TradeStart is 18+ only: everyone confirms their age when they sign up.
  adult_confirmed boolean not null check (adult_confirmed),
  is_veteran     boolean not null default false,
  has_license    boolean not null default false,
  phone          text check (char_length(phone) <= 30),
  tools          text check (char_length(tools) <= 120),
  about          text check (char_length(about) <= 600),
  trades         text[] not null default '{}',
  created_at     timestamptz not null default now()
);

-- A shop (business). Owned by one shop-role profile.
create table public.shops (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null unique references public.profiles(id) on delete cascade,
  name           text not null check (char_length(name) between 2 and 100),
  town           text not null check (char_length(town) between 1 and 60),
  phone          text check (char_length(phone) <= 30),
  license_number text check (char_length(license_number) <= 60),
  -- Set only by TradeStart after checking the business is real.
  verified       boolean not null default false,
  created_at     timestamptz not null default now()
);

create table public.jobs (
  id          uuid primary key default gen_random_uuid(),
  shop_id     uuid not null references public.shops(id) on delete cascade,
  trade       text not null check (trade in ('hvac','elec','plumb','weld','carp')),
  title       text not null check (char_length(title) between 2 and 100),
  town        text not null check (char_length(town) between 1 and 60),
  pay         text not null check (char_length(pay) between 1 and 40),
  hours       text check (char_length(hours) <= 80),
  teach       text[] not null default '{}',
  needs       text check (char_length(needs) <= 300),
  gi_bill     boolean not null default false,
  is_open     boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.applications (
  id          uuid primary key default gen_random_uuid(),
  job_id      uuid not null references public.jobs(id) on delete cascade,
  learner_id  uuid not null references public.profiles(id) on delete cascade,
  status      text not null default 'applied'
              check (status in ('applied','invited','declined','hired','withdrawn')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (job_id, learner_id)
);

-- A learner working for a shop; hours and skills hang off this.
create table public.apprenticeships (
  id           uuid primary key default gen_random_uuid(),
  shop_id      uuid not null references public.shops(id) on delete cascade,
  learner_id   uuid not null references public.profiles(id) on delete cascade,
  trade        text not null check (trade in ('hvac','elec','plumb','weld','carp')),
  goal_hours   int  not null default 4000 check (goal_hours between 100 and 20000),
  prior_hours  numeric(7,1) not null default 0 check (prior_hours between 0 and 20000),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (shop_id, learner_id, trade)
);

create table public.hour_entries (
  id                uuid primary key default gen_random_uuid(),
  apprenticeship_id uuid not null references public.apprenticeships(id) on delete cascade,
  work_date         date not null check (work_date <= current_date + 1 and work_date >= date '2020-01-01'),
  hours             numeric(4,1) not null check (hours > 0 and hours <= 16),
  description       text not null check (char_length(description) between 1 and 300),
  status            text not null default 'pending' check (status in ('pending','approved','questioned')),
  reviewed_at       timestamptz,
  created_at        timestamptz not null default now()
);

create table public.skills (
  id                uuid primary key default gen_random_uuid(),
  apprenticeship_id uuid not null references public.apprenticeships(id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 120),
  signed_off_at     timestamptz,
  signed_by         text check (char_length(signed_by) <= 80),
  created_at        timestamptz not null default now()
);

-- Report a person or a job post (Apple guideline 1.2).
create table public.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete set null,
  job_id         uuid references public.jobs(id) on delete set null,
  reason         text not null check (reason in ('scam','harassment','unsafe','offensive','fake','other')),
  details        text check (char_length(details) <= 1000),
  status         text not null default 'open' check (status in ('open','reviewed','closed')),
  created_at     timestamptz not null default now()
  -- A report must name a person or a job when filed (see the insert policy);
  -- it stays on record if that account or job is later deleted.
);

-- Block a person (Apple guideline 1.2). Either side blocking hides both ways.
create table public.blocks (
  blocker_id  uuid not null references public.profiles(id) on delete cascade,
  blocked_id  uuid not null references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index on public.jobs (shop_id);
create index on public.jobs (trade) where is_open;
create index on public.applications (learner_id);
create index on public.applications (job_id);
create index on public.apprenticeships (learner_id);
create index on public.apprenticeships (shop_id);
create index on public.hour_entries (apprenticeship_id);
create index on public.skills (apprenticeship_id);
create index on public.blocks (blocked_id);

-- ---------- Helper checks (run with owner rights, so rules stay simple) ----
-- They live in a "private" schema the app's API can't call directly.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.my_shop_id() returns uuid
language sql stable security definer set search_path = private, public as $$
  select id from shops where owner_id = auth.uid()
$$;

create or replace function private.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = private, public as $$
  select exists (select 1 from blocks
                 where (blocker_id = a and blocked_id = b)
                    or (blocker_id = b and blocked_id = a))
$$;

create or replace function private.shop_owner(p_shop uuid) returns uuid
language sql stable security definer set search_path = private, public as $$
  select owner_id from shops where id = p_shop
$$;

create or replace function private.job_shop(p_job uuid) returns uuid
language sql stable security definer set search_path = private, public as $$
  select shop_id from jobs where id = p_job
$$;

create or replace function private.apprenticeship_shop(p_app uuid) returns uuid
language sql stable security definer set search_path = private, public as $$
  select shop_id from apprenticeships where id = p_app
$$;

create or replace function private.apprenticeship_learner(p_app uuid) returns uuid
language sql stable security definer set search_path = private, public as $$
  select learner_id from apprenticeships where id = p_app
$$;

-- Can this shop see this learner? Only if the learner applied to one of
-- its jobs or works there, and nobody has blocked anybody.
create or replace function private.shop_can_see_learner(p_learner uuid) returns boolean
language sql stable security definer set search_path = private, public as $$
  select not private.is_blocked_between(auth.uid(), p_learner) and (
    exists (select 1 from applications a join jobs j on j.id = a.job_id
            where a.learner_id = p_learner and j.shop_id = private.my_shop_id()
              and a.status <> 'withdrawn')
    or exists (select 1 from apprenticeships ap
               where ap.learner_id = p_learner and ap.shop_id = private.my_shop_id()))
$$;

create or replace function private.learner_can_apply() returns boolean
language sql stable security definer set search_path = private, public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role = 'learner')
$$;

-- ---------- Row-level security ----------------------------------------

alter table public.profiles        enable row level security;
alter table public.shops           enable row level security;
alter table public.jobs            enable row level security;
alter table public.applications    enable row level security;
alter table public.apprenticeships enable row level security;
alter table public.hour_entries    enable row level security;
alter table public.skills          enable row level security;
alter table public.reports         enable row level security;
alter table public.blocks          enable row level security;

-- Nobody signed out can read or write anything.
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;
revoke all on all functions in schema private from anon, public;

-- Signed-in users: reads/inserts/deletes go through the policies below;
-- updates are limited to safe columns (no one can mark themselves
-- verified, change their role, or approve their own hours).
revoke update on all tables in schema public from authenticated;
grant select, insert, delete on all tables in schema public to authenticated;
grant update (full_name, town, phone, is_veteran, has_license, tools, about, trades)
  on public.profiles to authenticated;
grant update (name, town, phone, license_number) on public.shops to authenticated;
grant update (trade, title, town, pay, hours, teach, needs, gi_bill, is_open)
  on public.jobs to authenticated;
grant update (status, updated_at) on public.applications to authenticated;
grant update (goal_hours, prior_hours, active) on public.apprenticeships to authenticated;
grant update (work_date, hours, description, status, reviewed_at) on public.hour_entries to authenticated;
grant update (name, signed_off_at, signed_by) on public.skills to authenticated;
revoke delete on public.reports from authenticated;
revoke delete on public.applications from authenticated;

grant execute on function private.my_shop_id(), private.is_blocked_between(uuid,uuid),
  private.shop_owner(uuid), private.job_shop(uuid), private.apprenticeship_shop(uuid),
  private.apprenticeship_learner(uuid), private.shop_can_see_learner(uuid),
  private.learner_can_apply() to authenticated;

-- profiles
create policy "see own profile or learners who applied to my shop"
  on public.profiles for select to authenticated
  using (id = auth.uid() or (role = 'learner' and private.shop_can_see_learner(id)));
create policy "create own profile"
  on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy "edit own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- shops
create policy "see verified shops and my own"
  on public.shops for select to authenticated
  using (owner_id = auth.uid()
         or (not private.is_blocked_between(auth.uid(), owner_id)
             and (verified
                  or exists (select 1 from apprenticeships ap
                             where ap.shop_id = shops.id and ap.learner_id = auth.uid()))));
create policy "shop owners create one shop"
  on public.shops for insert to authenticated
  with check (owner_id = auth.uid() and verified = false
              and exists (select 1 from profiles where id = auth.uid() and role = 'shop'));
create policy "edit my shop"
  on public.shops for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "delete my shop"
  on public.shops for delete to authenticated
  using (owner_id = auth.uid());

-- jobs: open jobs at verified shops are visible; only verified shops post.
create policy "see open jobs at verified shops, and my own"
  on public.jobs for select to authenticated
  using (shop_id = private.my_shop_id()
         or (not private.is_blocked_between(auth.uid(), private.shop_owner(shop_id))
             and ((is_open and exists (select 1 from shops s where s.id = jobs.shop_id and s.verified))
                  or exists (select 1 from applications a
                             where a.job_id = jobs.id and a.learner_id = auth.uid()))));
create policy "verified shops post jobs"
  on public.jobs for insert to authenticated
  with check (shop_id = private.my_shop_id()
              and exists (select 1 from shops s where s.id = shop_id and s.verified));
create policy "edit my jobs"
  on public.jobs for update to authenticated
  using (shop_id = private.my_shop_id()) with check (shop_id = private.my_shop_id());
create policy "delete my jobs"
  on public.jobs for delete to authenticated
  using (shop_id = private.my_shop_id());

-- applications
create policy "learner sees own applications, shop sees ones to its jobs"
  on public.applications for select to authenticated
  using (learner_id = auth.uid()
         or (private.job_shop(job_id) = private.my_shop_id()
             and not private.is_blocked_between(auth.uid(), learner_id)));
create policy "learners apply to open jobs"
  on public.applications for insert to authenticated
  with check (learner_id = auth.uid() and status = 'applied' and private.learner_can_apply()
              and exists (select 1 from jobs j join shops s on s.id = j.shop_id
                          where j.id = job_id and j.is_open and s.verified)
              and not private.is_blocked_between(auth.uid(), private.shop_owner(private.job_shop(job_id))));
create policy "learner or shop updates status"
  on public.applications for update to authenticated
  using (learner_id = auth.uid() or private.job_shop(job_id) = private.my_shop_id())
  with check (learner_id = auth.uid() or private.job_shop(job_id) = private.my_shop_id());

-- Who may set which status: learners can only withdraw; shops can only
-- invite, decline or hire, and never act on a withdrawn application.
create or replace function private.check_application_status() returns trigger
language plpgsql security definer set search_path = private, public as $$
begin
  if auth.uid() is null then return new; end if;  -- TradeStart staff (dashboard)
  if new.status = old.status then new.updated_at = now(); return new; end if;
  if auth.uid() = old.learner_id then
    if new.status <> 'withdrawn' then
      raise exception 'Learners can only withdraw an application';
    end if;
  elsif private.job_shop(old.job_id) = private.my_shop_id() then
    if old.status = 'withdrawn' or new.status not in ('invited','declined','hired') then
      raise exception 'Shops can only invite, decline or hire';
    end if;
  else
    raise exception 'Not allowed';
  end if;
  new.updated_at = now();
  return new;
end $$;
create trigger application_status_rules before update on public.applications
  for each row execute function private.check_application_status();

-- apprenticeships: a shop starts one only for a learner it hired.
create policy "learner and shop see their apprenticeship"
  on public.apprenticeships for select to authenticated
  using (learner_id = auth.uid() or shop_id = private.my_shop_id());
create policy "shop starts apprenticeship for a hired learner"
  on public.apprenticeships for insert to authenticated
  with check (shop_id = private.my_shop_id()
              and exists (select 1 from applications a join jobs j on j.id = a.job_id
                          where a.learner_id = apprenticeships.learner_id
                            and j.shop_id = private.my_shop_id() and a.status = 'hired'));
create policy "shop edits apprenticeship"
  on public.apprenticeships for update to authenticated
  using (shop_id = private.my_shop_id()) with check (shop_id = private.my_shop_id());

-- hour entries: learner logs, shop signs off.
create policy "learner and shop see hours"
  on public.hour_entries for select to authenticated
  using (private.apprenticeship_learner(apprenticeship_id) = auth.uid()
         or private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());
create policy "learner logs hours as pending"
  on public.hour_entries for insert to authenticated
  with check (private.apprenticeship_learner(apprenticeship_id) = auth.uid()
              and status = 'pending' and reviewed_at is null
              and exists (select 1 from apprenticeships ap where ap.id = apprenticeship_id and ap.active));
create policy "learner edits pending hours, shop reviews"
  on public.hour_entries for update to authenticated
  using (private.apprenticeship_learner(apprenticeship_id) = auth.uid()
         or private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id())
  with check (private.apprenticeship_learner(apprenticeship_id) = auth.uid()
              or private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());
create policy "learner deletes pending hours"
  on public.hour_entries for delete to authenticated
  using (private.apprenticeship_learner(apprenticeship_id) = auth.uid() and status = 'pending');

create or replace function private.check_hour_rules() returns trigger
language plpgsql security definer set search_path = private, public as $$
begin
  if auth.uid() is null then return new; end if;  -- TradeStart staff
  if auth.uid() = private.apprenticeship_learner(old.apprenticeship_id) then
    -- Learner: may fix an entry still waiting, never change its status.
    if old.status <> 'pending' then
      raise exception 'Signed-off hours can''t be changed';
    end if;
    if new.status <> old.status or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Only the shop can sign off hours';
    end if;
  else
    -- Shop: may only set the review, not rewrite what the learner logged.
    if new.work_date <> old.work_date or new.hours <> old.hours
       or new.description <> old.description then
      raise exception 'Shops can''t change logged hours, only sign off or ask about them';
    end if;
    new.reviewed_at = now();
  end if;
  return new;
end $$;
create trigger hour_entry_rules before update on public.hour_entries
  for each row execute function private.check_hour_rules();

-- skills: shop manages the checklist, learner reads it.
create policy "learner and shop see skills"
  on public.skills for select to authenticated
  using (private.apprenticeship_learner(apprenticeship_id) = auth.uid()
         or private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());
create policy "shop adds skills"
  on public.skills for insert to authenticated
  with check (private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());
create policy "shop signs off skills"
  on public.skills for update to authenticated
  using (private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id())
  with check (private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());
create policy "shop removes skills"
  on public.skills for delete to authenticated
  using (private.apprenticeship_shop(apprenticeship_id) = private.my_shop_id());

-- reports: anyone signed in can file; only TradeStart staff read them.
create policy "file a report"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open'
              and (target_user_id is not null or job_id is not null));
create policy "see my own reports"
  on public.reports for select to authenticated
  using (reporter_id = auth.uid());

-- blocks
create policy "see my blocks"
  on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "block someone"
  on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "unblock"
  on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- ---------- Delete my account (Apple 5.1.1(v), Google Play) -------------
-- Removes the login and, through the links above, everything the person
-- created: profile, shop, jobs, applications, hours. Reports they filed
-- are removed too; reports about them stay (with the name cleared).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;


-- TradeStart admin tools (shop verification and reports).
-- Admins are listed by email. They sign in with the same emailed code as
-- everyone else, so only someone who can read that inbox gets in.

create table if not exists private.admins (email text primary key);
revoke all on private.admins from public, anon, authenticated;
insert into private.admins (email) values ('info@coastlinecode.com') on conflict do nothing;

-- A shop TradeStart couldn't verify. Set only by an admin.
alter table public.shops add column if not exists rejected boolean not null default false;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = private, public, auth as $$
  select exists (select 1 from auth.users u join private.admins a on lower(a.email) = lower(u.email)
                 where u.id = auth.uid() and u.email_confirmed_at is not null)
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function public.am_i_admin() returns boolean
language sql stable security definer set search_path = private, public as $$
  select private.is_admin()
$$;

-- Every shop, newest waiting ones first, with the owner's name and email.
create or replace function public.admin_shops() returns json
language plpgsql stable security definer set search_path = private, public, auth as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  return coalesce((select json_agg(t order by t.sort, t.created_at desc) from (
    select s.id, s.name, s.town, s.phone, s.license_number, s.verified, s.rejected, s.created_at,
           p.full_name as owner_name, u.email as owner_email,
           case when s.verified then 'verified' when s.rejected then 'rejected' else 'pending' end as status,
           case when s.verified or s.rejected then 1 else 0 end as sort,
           (select count(*) from jobs j where j.shop_id = s.id) as job_count
    from shops s join profiles p on p.id = s.owner_id join auth.users u on u.id = s.owner_id) t), '[]'::json);
end $$;

create or replace function public.admin_set_shop_status(p_shop uuid, p_status text) returns void
language plpgsql security definer set search_path = private, public as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  if p_status not in ('verified', 'rejected', 'pending') then raise exception 'Unknown status'; end if;
  update shops set verified = (p_status = 'verified'), rejected = (p_status = 'rejected') where id = p_shop;
  -- A shop that isn't verified can't keep jobs up.
  if p_status <> 'verified' then update jobs set is_open = false where shop_id = p_shop; end if;
end $$;

-- Reports, open ones first, with names so they're easy to act on.
create or replace function public.admin_reports() returns json
language plpgsql stable security definer set search_path = private, public, auth as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  return coalesce((select json_agg(t order by t.sort, t.created_at desc) from (
    select r.id, r.reason, r.details, r.status, r.created_at,
           case when r.status = 'open' then 0 else 1 end as sort,
           rp.full_name as reporter_name, ru.email as reporter_email,
           tp.full_name as target_name, tu.email as target_email, tp.role as target_role,
           r.job_id, j.title as job_title, j.is_open as job_open, s.name as shop_name
    from reports r
    join profiles rp on rp.id = r.reporter_id join auth.users ru on ru.id = r.reporter_id
    left join profiles tp on tp.id = r.target_user_id left join auth.users tu on tu.id = r.target_user_id
    left join jobs j on j.id = r.job_id left join shops s on s.id = j.shop_id) t), '[]'::json);
end $$;

create or replace function public.admin_set_report_status(p_report uuid, p_status text) returns void
language plpgsql security definer set search_path = private, public as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  if p_status not in ('open', 'reviewed', 'closed') then raise exception 'Unknown status'; end if;
  update reports set status = p_status where id = p_report;
end $$;

create or replace function public.admin_close_job(p_job uuid) returns void
language plpgsql security definer set search_path = private, public as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  update jobs set is_open = false where id = p_job;
end $$;

revoke all on function public.am_i_admin(), public.admin_shops(), public.admin_set_shop_status(uuid, text),
  public.admin_reports(), public.admin_set_report_status(uuid, text), public.admin_close_job(uuid) from public, anon;
grant execute on function public.am_i_admin(), public.admin_shops(), public.admin_set_shop_status(uuid, text),
  public.admin_reports(), public.admin_set_report_status(uuid, text), public.admin_close_job(uuid) to authenticated;

-- 005 programs
-- Shops say whether they run (or want help setting up) a VA-approved
-- apprenticeship and a college / registered apprenticeship program.
-- approved = already approved, interested = wants info, no = not now.
alter table public.shops add column if not exists va_program text not null default 'no'
  check (va_program in ('approved', 'interested', 'no'));
alter table public.shops add column if not exists college_program text not null default 'no'
  check (college_program in ('approved', 'interested', 'no'));
grant update (va_program, college_program) on public.shops to authenticated;

create or replace function public.admin_shops() returns json
language plpgsql stable security definer set search_path = private, public, auth as $$
begin
  if not private.is_admin() then raise exception 'Not allowed'; end if;
  return coalesce((select json_agg(t order by t.sort, t.created_at desc) from (
    select s.id, s.name, s.town, s.phone, s.license_number, s.verified, s.rejected, s.created_at,
           s.va_program, s.college_program,
           p.full_name as owner_name, u.email as owner_email,
           case when s.verified then 'verified' when s.rejected then 'rejected' else 'pending' end as status,
           case when s.verified or s.rejected then 1 else 0 end as sort,
           (select count(*) from jobs j where j.shop_id = s.id) as job_count
    from shops s join profiles p on p.id = s.owner_id join auth.users u on u.id = s.owner_id) t), '[]'::json);
end $$;

-- 007 messages
-- Messages: an in-app inbox for every event that matters to someone, plus
-- the email switch. Rows are written only by the triggers below (they run
-- as the database owner); people can read their own and mark them read.
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        text not null,
  title       text not null,
  body        text not null default '',
  job_id      uuid references public.jobs(id) on delete set null,
  app_id      uuid references public.applications(id) on delete set null,
  read_at     timestamptz,
  emailed_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
drop policy if exists "see my messages" on public.notifications;
create policy "see my messages" on public.notifications for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "mark my messages read" on public.notifications;
create policy "mark my messages read" on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Email copies of messages can be turned off in Account.
alter table public.profiles add column if not exists email_updates boolean not null default true;
grant update (email_updates) on public.profiles to authenticated;

create or replace function private.trade_name(t text) returns text language sql immutable as $$
  select case t when 'hvac' then 'HVAC' when 'elec' then 'Electrical' when 'plumb' then 'Plumbing'
                when 'weld' then 'Welding' when 'carp' then 'Carpentry' else t end $$;

create or replace function private.notify(p_user uuid, p_kind text, p_title text, p_body text,
                                          p_job uuid default null, p_app uuid default null) returns void
language sql security definer set search_path = public as $$
  insert into notifications(user_id, kind, title, body, job_id, app_id)
  select p_user, p_kind, left(p_title, 140), left(coalesce(p_body, ''), 400), p_job, p_app
  where p_user is not null $$;

-- New job: tell job seekers who picked that trade (and haven't blocked the shop).
create or replace function private.on_job() returns trigger
language plpgsql security definer set search_path = private, public as $$
declare s record;
begin
  select id, name, owner_id into s from shops where id = new.shop_id;
  if tg_op = 'INSERT' and new.is_open then
    insert into notifications(user_id, kind, title, body, job_id)
    select p.id, 'job_posted', 'New ' || trade_name(new.trade) || ' job: ' || left(new.title, 80),
           s.name || ' in ' || new.town || ' · ' || new.pay, new.id
    from profiles p
    where p.role = 'learner' and new.trade = any(p.trades)
      and not private.is_blocked_between(p.id, s.owner_id);
  elsif tg_op = 'UPDATE' and old.is_open and not new.is_open then
    insert into notifications(user_id, kind, title, body, job_id, app_id)
    select a.learner_id, 'job_closed', left(new.title, 100) || ' is closed',
           s.name || ' closed this opening. New jobs show up under Find jobs.', new.id, a.id
    from applications a where a.job_id = new.id and a.status in ('applied', 'invited');
  end if;
  return new;
end $$;
drop trigger if exists notify_job on public.jobs;
create trigger notify_job after insert or update of is_open on public.jobs
  for each row execute function private.on_job();

create or replace function private.on_application() returns trigger
language plpgsql security definer set search_path = private, public as $$
declare j record; who text;
begin
  select jb.id, jb.title, s.name as shop, s.owner_id into j
    from jobs jb join shops s on s.id = jb.shop_id where jb.id = new.job_id;
  select full_name into who from profiles where id = new.learner_id;
  if tg_op = 'INSERT' then
    perform notify(j.owner_id, 'applied', 'New applicant: ' || coalesce(who, 'Someone'),
                   'Applied for ' || j.title || '. Open Applicants to see their info.', j.id, new.id);
  elsif new.status is distinct from old.status then
    if new.status = 'invited' then
      perform notify(new.learner_id, 'invited', j.shop || ' wants to interview you',
                     'For ' || j.title || '. They''ll call the number on your profile.', j.id, new.id);
    elsif new.status = 'hired' then
      perform notify(new.learner_id, 'hired', 'You''re hired!', j.shop || ' hired you for ' || j.title || '.', j.id, new.id);
    elsif new.status = 'declined' then
      perform notify(new.learner_id, 'declined', 'Update on ' || j.title,
                     j.shop || ' went with someone else this time. Keep applying. New jobs show up under Find jobs.', j.id, new.id);
    elsif new.status = 'withdrawn' then
      perform notify(j.owner_id, 'withdrawn', coalesce(who, 'An applicant') || ' withdrew',
                     'They''re no longer applying for ' || j.title || '.', j.id, new.id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists notify_application on public.applications;
create trigger notify_application after insert or update of status on public.applications
  for each row execute function private.on_application();

create or replace function private.on_apprenticeship() returns trigger
language plpgsql security definer set search_path = private, public as $$
begin
  perform notify(new.learner_id, 'tracking', (select name from shops where id = new.shop_id) || ' is tracking your hours',
                 'Log the hours you work under My hours. Your shop approves them.');
  return new;
end $$;
drop trigger if exists notify_apprenticeship on public.apprenticeships;
create trigger notify_apprenticeship after insert on public.apprenticeships
  for each row execute function private.on_apprenticeship();

create or replace function private.on_hours() returns trigger
language plpgsql security definer set search_path = private, public as $$
declare a record;
begin
  select ap.learner_id, s.owner_id, s.name as shop, p.full_name into a
    from apprenticeships ap join shops s on s.id = ap.shop_id join profiles p on p.id = ap.learner_id
    where ap.id = new.apprenticeship_id;
  if tg_op = 'INSERT' then
    perform notify(a.owner_id, 'hours_logged', coalesce(a.full_name, 'Your apprentice') || ' logged ' || trim(to_char(new.hours, 'FM990.0')) || ' hours',
                   to_char(new.work_date, 'Mon DD') || ': ' || left(new.description, 120) || '. Approve them under Hours.');
  elsif new.status is distinct from old.status and new.status = 'approved' then
    perform notify(a.learner_id, 'hours_approved', trim(to_char(new.hours, 'FM990.0')) || ' hours approved',
                   a.shop || ' approved your hours for ' || to_char(new.work_date, 'Mon DD') || '.');
  elsif new.status is distinct from old.status and new.status = 'questioned' then
    perform notify(a.learner_id, 'hours_questioned', 'Question about your hours',
                   a.shop || ' has a question about ' || to_char(new.work_date, 'Mon DD') || '. Talk with them.');
  end if;
  return new;
end $$;
drop trigger if exists notify_hours on public.hour_entries;
create trigger notify_hours after insert or update of status on public.hour_entries
  for each row execute function private.on_hours();

create or replace function private.on_shop() returns trigger
language plpgsql security definer set search_path = private, public as $$
begin
  if new.verified and not old.verified then
    perform notify(new.owner_id, 'verified', 'Your shop is verified', 'You can post jobs now. Tap Post a job to get started.');
  elsif new.rejected and not old.rejected then
    perform notify(new.owner_id, 'rejected', 'We couldn''t verify your shop',
                   'Email info@coastlinecode.com with your business license or website and we''ll take another look.');
  end if;
  return new;
end $$;
drop trigger if exists notify_shop on public.shops;
create trigger notify_shop after update of verified, rejected on public.shops
  for each row execute function private.on_shop();

revoke all on function private.trade_name(text), private.notify(uuid, text, text, text, uuid, uuid),
  private.on_job(), private.on_application(), private.on_apprenticeship(), private.on_hours(), private.on_shop()
  from public, anon, authenticated;

-- 008 two-factor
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

-- 009 automotive
-- Add Automotive as a trade.
alter table public.jobs drop constraint if exists jobs_trade_check;
alter table public.jobs add constraint jobs_trade_check check (trade in ('hvac','elec','plumb','weld','carp','auto'));
alter table public.apprenticeships drop constraint if exists apprenticeships_trade_check;
alter table public.apprenticeships add constraint apprenticeships_trade_check check (trade in ('hvac','elec','plumb','weld','carp','auto'));
create or replace function private.trade_name(t text) returns text language sql immutable as $$
  select case t when 'hvac' then 'HVAC' when 'elec' then 'Electrical' when 'plumb' then 'Plumbing'
                when 'weld' then 'Welding' when 'carp' then 'Carpentry' when 'auto' then 'Automotive' else t end $$;
revoke all on function private.trade_name(text) from public, anon, authenticated;

-- 010 email copies
-- Email a copy of each new message (unless the person turned emails off).
-- The database calls the notify-email Edge Function through pg_net with a
-- shared secret. Where pg_net isn't installed (local tests) nothing is sent.
create table if not exists private.settings (key text primary key, value text not null);
revoke all on private.settings from public, anon, authenticated;

create or replace function private.on_note_email() returns trigger
language plpgsql security definer set search_path = private, public, auth as $$
declare url text; secret text; who record;
begin
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return new; end if;
  select value into url from settings where key = 'email_function_url';
  select value into secret from settings where key = 'email_secret';
  if url is null or secret is null then return new; end if;
  select u.email, p.full_name, p.email_updates into who
    from auth.users u join profiles p on p.id = u.id where u.id = new.user_id;
  if who.email is null or who.email_updates is false then return new; end if;
  perform net.http_post(
    url := url,
    body := jsonb_build_object('to', who.email, 'name', who.full_name, 'title', new.title, 'body', new.body),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tradestart-secret', secret));
  update notifications set emailed_at = now() where id = new.id;
  return new;
end $$;
revoke all on function private.on_note_email() from public, anon, authenticated;
drop trigger if exists email_note on public.notifications;
create trigger email_note after insert on public.notifications
  for each row execute function private.on_note_email();

-- 011 contact preferences
-- Best time to reach someone, and whether they'd rather get a call or a text.
-- Learners keep it on their profile; shops keep it on the shop.
alter table public.profiles add column if not exists contact_times text[] not null default '{}'
  check (contact_times <@ array['morning','midday','afternoon','evening','anytime']);
alter table public.profiles add column if not exists contact_method text not null default 'either'
  check (contact_method in ('call','text','either'));
alter table public.shops add column if not exists contact_times text[] not null default '{}'
  check (contact_times <@ array['morning','midday','afternoon','evening','anytime']);
alter table public.shops add column if not exists contact_method text not null default 'either'
  check (contact_method in ('call','text','either'));
grant update (contact_times, contact_method) on public.profiles to authenticated;
grant update (contact_times, contact_method) on public.shops to authenticated;

-- The interview message now tells the learner how the shop will reach them.
create or replace function private.contact_words(times text[], method text) returns text
language sql immutable as $$
  select concat_ws(' · ',
    case method when 'call' then 'Prefers a call' when 'text' then 'Prefers a text' else null end,
    case when coalesce(array_length(times, 1), 0) = 0 or 'anytime' = any(times) then null
         else 'Best: ' || array_to_string(times, ', ') end)
$$;
revoke all on function private.contact_words(text[], text) from public, anon, authenticated;

create or replace function private.on_application() returns trigger
language plpgsql security definer set search_path = private, public as $$
declare j record; who text;
begin
  select jb.id, jb.title, s.name as shop, s.owner_id, s.phone, s.contact_times, s.contact_method into j
    from jobs jb join shops s on s.id = jb.shop_id where jb.id = new.job_id;
  select full_name into who from profiles where id = new.learner_id;
  if tg_op = 'INSERT' then
    perform notify(j.owner_id, 'applied', 'New applicant: ' || coalesce(who, 'Someone'),
                   'Applied for ' || j.title || '. Open Applicants to see their info and best time to reach them.', j.id, new.id);
  elsif new.status is distinct from old.status then
    if new.status = 'invited' then
      perform notify(new.learner_id, 'invited', j.shop || ' wants to interview you',
                     'For ' || j.title || '. They''ll reach out at the number on your profile.'
                     || coalesce(' You can also reach them at ' || j.phone || '.', '')
                     || coalesce(' (' || nullif(contact_words(j.contact_times, j.contact_method), '') || ')', ''), j.id, new.id);
    elsif new.status = 'hired' then
      perform notify(new.learner_id, 'hired', 'You''re hired!', j.shop || ' hired you for ' || j.title || '.', j.id, new.id);
    elsif new.status = 'declined' then
      perform notify(new.learner_id, 'declined', 'Update on ' || j.title,
                     j.shop || ' went with someone else this time. Keep applying. New jobs show up under Find jobs.', j.id, new.id);
    elsif new.status = 'withdrawn' then
      perform notify(j.owner_id, 'withdrawn', coalesce(who, 'An applicant') || ' withdrew',
                     'They''re no longer applying for ' || j.title || '.', j.id, new.id);
    end if;
  end if;
  return new;
end $$;

-- 012 feedback
-- "Send feedback" from Account: saved here and emailed to info@coastlinecode.com
-- (reply goes straight to the person). Nobody can read feedback through the app.
create table if not exists public.feedback (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('bug','idea','other')),
  message    text not null check (char_length(message) between 3 and 2000),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to authenticated;
drop policy if exists "send my feedback" on public.feedback;
create policy "send my feedback" on public.feedback for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists "second step passed" on public.feedback;
create policy "second step passed" on public.feedback as restrictive for all to authenticated
  using ((select private.mfa_ok())) with check ((select private.mfa_ok()));

create or replace function private.on_feedback() returns trigger
language plpgsql security definer set search_path = private, public, auth as $$
declare url text; secret text; who record;
begin
  -- No more than 10 in an hour from one person (stops accidental floods).
  if (select count(*) from feedback where user_id = new.user_id and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many feedback messages. Try again later.';
  end if;
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return new; end if;
  select value into url from settings where key = 'email_function_url';
  select value into secret from settings where key = 'email_secret';
  if url is null or secret is null then return new; end if;
  select u.email, p.full_name, p.role, s.name as shop into who
    from auth.users u join profiles p on p.id = u.id left join shops s on s.owner_id = u.id where u.id = new.user_id;
  perform net.http_post(
    url := url,
    body := jsonb_build_object('to', 'info@coastlinecode.com', 'reply_to', who.email, 'long', true,
      'title', 'TradeStart feedback (' || case new.kind when 'bug' then 'problem' when 'idea' then 'idea' else 'other' end || ') from '
               || coalesce(who.full_name, 'someone') || coalesce(', ' || who.shop, ''),
      'body', new.message || E'\n\n' || coalesce(who.full_name, '') || ' · ' || coalesce(who.role, '') || ' · ' || coalesce(who.email, '')),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tradestart-secret', secret));
  return new;
end $$;
revoke all on function private.on_feedback() from public, anon, authenticated;
drop trigger if exists feedback_email on public.feedback;
create trigger feedback_email before insert on public.feedback
  for each row execute function private.on_feedback();
