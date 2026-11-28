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
