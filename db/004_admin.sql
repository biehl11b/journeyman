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
