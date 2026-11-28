-- Add Automotive as a trade.
alter table public.jobs drop constraint if exists jobs_trade_check;
alter table public.jobs add constraint jobs_trade_check check (trade in ('hvac','elec','plumb','weld','carp','auto'));
alter table public.apprenticeships drop constraint if exists apprenticeships_trade_check;
alter table public.apprenticeships add constraint apprenticeships_trade_check check (trade in ('hvac','elec','plumb','weld','carp','auto'));
create or replace function private.trade_name(t text) returns text language sql immutable as $$
  select case t when 'hvac' then 'HVAC' when 'elec' then 'Electrical' when 'plumb' then 'Plumbing'
                when 'weld' then 'Welding' when 'carp' then 'Carpentry' when 'auto' then 'Automotive' else t end $$;
revoke all on function private.trade_name(text) from public, anon, authenticated;
