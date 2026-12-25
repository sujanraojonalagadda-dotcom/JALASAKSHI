-- =============================================================================
-- JALASAKHI — Optional IVR Call Log Migration (Non-destructive / Additive Only)
--
-- Notes:
-- - The existing public.reporting_method enum already includes 'IVR'.
-- - Existing public.complaints, complaint_status_history, water_supply_schedules,
--   and notifications tables work out of the box without running this file.
-- - Run this file only if you want persistent masked IVR call logs stored in
--   Supabase alongside complaints.
-- =============================================================================

create table if not exists public.ivr_call_logs (
  id uuid primary key default gen_random_uuid(),
  call_id text not null,
  caller_masked text not null,
  language text not null check (language in ('te', 'en')),
  action_taken text not null,
  complaint_id uuid references public.complaints(id) on delete set null,
  village_id uuid references public.villages(id) on delete set null,
  consent_confirmed boolean not null default false,
  consent_confirmed_at timestamptz,
  recording_url text,
  provider text not null default 'none',
  created_at timestamptz not null default now()
);

create index if not exists idx_ivr_call_logs_created_at
  on public.ivr_call_logs(created_at desc);

create index if not exists idx_ivr_call_logs_complaint_id
  on public.ivr_call_logs(complaint_id);

alter table public.ivr_call_logs enable row level security;

-- Read-only for ACTIVE Administrators. Inserts are performed strictly by the
-- trusted backend server using SUPABASE_SERVICE_ROLE_KEY.
drop policy if exists "ivr_call_logs_select_admin" on public.ivr_call_logs;
create policy "ivr_call_logs_select_admin"
  on public.ivr_call_logs for select
  to authenticated
  using (public.is_admin());

grant select on public.ivr_call_logs to authenticated;
