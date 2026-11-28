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
