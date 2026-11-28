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
