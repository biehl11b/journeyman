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
