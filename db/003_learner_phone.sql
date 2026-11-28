-- Learners can add a phone number so a shop that invites them can call.
-- Only shops the learner applied to (or works for) can see profiles at all.
alter table public.profiles add column if not exists phone text check (char_length(phone) <= 30);
grant update (phone) on public.profiles to authenticated;
