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
