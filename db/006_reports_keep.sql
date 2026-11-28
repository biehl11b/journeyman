-- Fix: deleting an account (or a job) that had been reported failed, because
-- the report would be left pointing at nothing. Keep the report for the
-- record and require a target only when the report is filed.
alter table public.reports drop constraint if exists reports_check;
drop policy if exists "file a report" on public.reports;
create policy "file a report"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open'
              and (target_user_id is not null or job_id is not null));
