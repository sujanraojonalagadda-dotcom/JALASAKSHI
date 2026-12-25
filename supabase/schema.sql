-- =============================================================================
-- JALASAKHI — Rural Water Complaint & Management System
-- Target: Praturu Gram Panchayat, Andhra Pradesh
-- Database: Supabase PostgreSQL (Single Central Database for All Roles)
--
-- IMPORTANT:
-- - Run this file in the Supabase Dashboard -> SQL Editor.
-- - No fake production records are inserted by this script.
-- - Every table uses UUID primary keys and Row Level Security (RLS).
-- - Never expose the Supabase service_role key in frontend code.
-- =============================================================================

-- Enable pgcrypto for gen_random_uuid()
create extension if not exists pgcrypto;

-- =============================================================================
-- 1. ENUM TYPES
-- =============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum (
      'ADMINISTRATOR',
      'FIELD_WORKER',
      'VILLAGE_VOLUNTEER',
      'CITIZEN'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'account_status') then
    create type public.account_status as enum (
      'ACTIVE',
      'PENDING',
      'SUSPENDED',
      'INACTIVE'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'complaint_status') then
    create type public.complaint_status as enum (
      'Submitted',
      'Pending Verification',
      'Clarification Required',
      'Verified',
      'Assigned',
      'Accepted',
      'Inspection Started',
      'Repair In Progress',
      'Waiting for Materials',
      'Completion Submitted',
      'Rework Required',
      'Resolved',
      'Rejected',
      'Duplicate Linked'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'complaint_priority') then
    create type public.complaint_priority as enum (
      'LOW',
      'MEDIUM',
      'HIGH',
      'CRITICAL'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'reporting_method') then
    create type public.reporting_method as enum (
      'WEB',
      'MOBILE',
      'VOLUNTEER_ASSISTED',
      'IVR',
      'OFFICE_DESK'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'media_type') then
    create type public.media_type as enum (
      'IMAGE',
      'VIDEO',
      'AUDIO',
      'DOCUMENT'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'assignment_status') then
    create type public.assignment_status as enum (
      'ASSIGNED',
      'ACCEPTED',
      'DECLINED',
      'COMPLETED_SUBMITTED',
      'CANCELLED'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum (
      'COMPLAINT_SUBMITTED',
      'VERIFICATION_UPDATE',
      'ASSIGNMENT_CREATED',
      'ASSIGNMENT_UPDATE',
      'REPAIR_PROGRESS',
      'COMPLETION_SUBMITTED',
      'RESOLUTION_APPROVED',
      'CLARIFICATION_REQUESTED',
      'SCHEDULE_UPDATE',
      'SYSTEM_ALERT'
    );
  end if;
end $$;

-- Sequence for human-readable complaint numbers (e.g. JSK-2026-000001)
create sequence if not exists public.complaint_number_seq start 1;

-- =============================================================================
-- 2. TABLES
-- =============================================================================

-- 2.1 Villages
create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(),
  village_name text not null,
  mandal text not null,
  district text not null,
  state text not null default 'Andhra Pradesh',
  pincode text not null check (pincode ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (village_name, mandal, district, state)
);

-- 2.2 Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  mobile_number text unique,
  email text unique,
  role public.user_role not null default 'CITIZEN',
  village_id uuid references public.villages(id) on delete set null,
  account_status public.account_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 Complaints
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_number text not null unique default (
    'JSK-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.complaint_number_seq')::text, 6, '0')
  ),
  citizen_id uuid references public.profiles(id) on delete set null,
  village_id uuid not null references public.villages(id) on delete restrict,
  complaint_category text not null,
  description text not null,
  reporting_method public.reporting_method not null default 'WEB',
  latitude double precision check (latitude is null or (latitude between -90 and 90)),
  longitude double precision check (longitude is null or (longitude between -180 and 180)),
  landmark text,
  priority public.complaint_priority not null default 'MEDIUM',
  status public.complaint_status not null default 'Submitted',
  duplicate_of_complaint_id uuid references public.complaints(id) on delete set null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (duplicate_of_complaint_id is null or duplicate_of_complaint_id <> id)
);

-- 2.4 Complaint Media
create table if not exists public.complaint_media (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  media_type public.media_type not null,
  file_url text not null,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

-- 2.5 Complaint Status History (append-only audit trail for workflow transitions)
create table if not exists public.complaint_status_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  previous_status public.complaint_status,
  new_status public.complaint_status not null,
  changed_by uuid references public.profiles(id) on delete set null,
  remarks text,
  changed_at timestamptz not null default now()
);

-- 2.6 Worker Assignments
create table if not exists public.worker_assignments (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  worker_id uuid not null references public.profiles(id) on delete restrict,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  assignment_status public.assignment_status not null default 'ASSIGNED',
  decline_reason text,
  assigned_at timestamptz not null default now(),
  accepted_at timestamptz,
  declined_at timestamptz,
  completed_submitted_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 2.7 Water Supply Schedules
create table if not exists public.water_supply_schedules (
  id uuid primary key default gen_random_uuid(),
  village_id uuid not null references public.villages(id) on delete cascade,
  supply_area text not null,
  supply_day text not null,
  start_time time not null,
  end_time time not null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- 2.8 Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  complaint_id uuid references public.complaints(id) on delete set null,
  title text not null,
  message text not null,
  notification_type public.notification_type not null default 'SYSTEM_ALERT',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2.9 Audit Logs (append-only administrative and system log)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2.10 Volunteer Assistance
create table if not exists public.volunteer_assistance (
  id uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete restrict,
  citizen_name text not null,
  citizen_mobile text,
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  assistance_type text not null,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 3. INDEXES
-- =============================================================================

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_village_id on public.profiles(village_id);
create index if not exists idx_profiles_account_status on public.profiles(account_status);

create index if not exists idx_complaints_village_id on public.complaints(village_id);
create index if not exists idx_complaints_citizen_id on public.complaints(citizen_id);
create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_priority on public.complaints(priority);
create index if not exists idx_complaints_category on public.complaints(complaint_category);
create index if not exists idx_complaints_submitted_at on public.complaints(submitted_at desc);
create index if not exists idx_complaints_duplicate_of on public.complaints(duplicate_of_complaint_id);

create index if not exists idx_complaint_media_complaint_id on public.complaint_media(complaint_id);
create index if not exists idx_complaint_media_uploaded_by on public.complaint_media(uploaded_by);

create index if not exists idx_status_history_complaint_id on public.complaint_status_history(complaint_id, changed_at desc);
create index if not exists idx_status_history_changed_by on public.complaint_status_history(changed_by);

create index if not exists idx_worker_assignments_complaint_id on public.worker_assignments(complaint_id);
create index if not exists idx_worker_assignments_worker_id on public.worker_assignments(worker_id, assignment_status);
create index if not exists idx_worker_assignments_assigned_by on public.worker_assignments(assigned_by);

create index if not exists idx_water_schedules_village_id on public.water_supply_schedules(village_id, supply_day);

create index if not exists idx_notifications_recipient_unread on public.notifications(recipient_id, is_read, created_at desc);
create index if not exists idx_notifications_complaint_id on public.notifications(complaint_id);

create index if not exists idx_audit_logs_actor_id on public.audit_logs(actor_id, created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity_type, entity_id, created_at desc);

create index if not exists idx_volunteer_assistance_volunteer_id on public.volunteer_assistance(volunteer_id, created_at desc);
create index if not exists idx_volunteer_assistance_complaint_id on public.volunteer_assistance(complaint_id);

-- =============================================================================
-- 4. HELPER FUNCTIONS (SECURITY DEFINER WITH FIXED SEARCH_PATH)
-- =============================================================================

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid()
    and account_status = 'ACTIVE'
  limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'ADMINISTRATOR', false);
$$;

create or replace function public.is_field_worker()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'FIELD_WORKER', false);
$$;

create or replace function public.is_village_volunteer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'VILLAGE_VOLUNTEER', false);
$$;

create or replace function public.is_worker_assigned_to_complaint(p_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.worker_assignments wa
    where wa.complaint_id = p_complaint_id
      and wa.worker_id = auth.uid()
      and wa.assignment_status in ('ASSIGNED', 'ACCEPTED', 'COMPLETED_SUBMITTED')
  );
$$;

create or replace function public.is_volunteer_for_complaint(p_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.volunteer_assistance va
    where va.complaint_id = p_complaint_id
      and va.volunteer_id = auth.uid()
  );
$$;

create or replace function public.is_complaint_owner(p_complaint_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.complaints c
    where c.id = p_complaint_id
      and c.citizen_id = auth.uid()
  );
$$;

-- =============================================================================
-- 5. WORKFLOW & INTEGRITY TRIGGERS
-- =============================================================================

-- 5.1 Generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_villages_updated_at on public.villages;
create trigger trg_villages_updated_at
  before update on public.villages
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

drop trigger if exists trg_worker_assignments_updated_at on public.worker_assignments;
create trigger trg_worker_assignments_updated_at
  before update on public.worker_assignments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_water_schedules_updated_at on public.water_supply_schedules;
create trigger trg_water_schedules_updated_at
  before update on public.water_supply_schedules
  for each row execute function public.set_updated_at();

-- 5.2 Prevent non-admins from changing their own role or account_status
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow server/service_role contexts where auth.uid() is null
  if auth.uid() is null then
    return new;
  end if;

  if not public.is_admin() then
    if new.id is distinct from old.id then
      raise exception 'Profile ID cannot be modified.';
    end if;
    if new.role is distinct from old.role then
      raise exception 'Users are not permitted to change their own role.';
    end if;
    if new.account_status is distinct from old.account_status then
      raise exception 'Users are not permitted to change their own account status.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_prevent_escalation on public.profiles;
create trigger trg_profiles_prevent_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 5.3 Enforce complaint status transition authority
create or replace function public.enforce_complaint_status_rules()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role public.user_role;
begin
  -- Allow trusted server/service_role maintenance operations
  if auth.uid() is null then
    return new;
  end if;

  v_role := public.current_user_role();

  if tg_op = 'INSERT' then
    -- Citizens and Volunteers can only submit complaints with initial status 'Submitted'
    if v_role <> 'ADMINISTRATOR' and new.status <> 'Submitted' then
      raise exception 'New complaints must start with status Submitted.';
    end if;
    return new;
  end if;

  -- On UPDATE, check status changes strictly
  if new.status is distinct from old.status then
    if v_role = 'ADMINISTRATOR' then
      -- Administrators may transition across official workflow statuses
      return new;
    end if;

    if v_role = 'FIELD_WORKER' then
      if not public.is_worker_assigned_to_complaint(new.id) then
        raise exception 'Field workers may only update complaints assigned to them.';
      end if;

      -- Workers may submit completion evidence, but CANNOT independently mark Resolved/Verified/Rejected
      if new.status not in (
        'Accepted',
        'Inspection Started',
        'Repair In Progress',
        'Waiting for Materials',
        'Completion Submitted'
      ) then
        raise exception 'Field workers cannot transition a complaint to status %.', new.status;
      end if;

      return new;
    end if;

    -- Citizens and Volunteers cannot change complaint status directly
    raise exception 'Role % is not authorised to change complaint status.', v_role;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_complaints_enforce_status on public.complaints;
create trigger trg_complaints_enforce_status
  before insert or update on public.complaints
  for each row execute function public.enforce_complaint_status_rules();

-- 5.4 Automatically record every complaint status change in complaint_status_history
create or replace function public.log_complaint_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.complaint_status_history (
      complaint_id,
      previous_status,
      new_status,
      changed_by,
      remarks,
      changed_at
    ) values (
      new.id,
      null,
      new.status,
      auth.uid(),
      'Complaint registered',
      now()
    );
  elsif new.status is distinct from old.status then
    insert into public.complaint_status_history (
      complaint_id,
      previous_status,
      new_status,
      changed_by,
      remarks,
      changed_at
    ) values (
      new.id,
      old.status,
      new.status,
      auth.uid(),
      nullif(current_setting('app.status_change_remarks', true), ''),
      now()
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_complaints_log_status on public.complaints;
create trigger trg_complaints_log_status
  after insert or update of status on public.complaints
  for each row execute function public.log_complaint_status_change();

-- =============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

alter table public.villages enable row level security;
alter table public.profiles enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_media enable row level security;
alter table public.complaint_status_history enable row level security;
alter table public.worker_assignments enable row level security;
alter table public.water_supply_schedules enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.volunteer_assistance enable row level security;

-- 6.1 villages
create policy "villages_select_authenticated"
  on public.villages for select
  to authenticated
  using (true);

create policy "villages_admin_manage"
  on public.villages for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6.2 profiles
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles_insert_own_citizen"
  on public.profiles for insert
  to authenticated
  with check (
    id = auth.uid()
    and role = 'CITIZEN'
    and account_status = 'ACTIVE'
  );

create policy "profiles_admin_insert"
  on public.profiles for insert
  to authenticated
  with check (public.is_admin());

create policy "profiles_update_own_non_privileged"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_admin_update"
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "profiles_admin_delete"
  on public.profiles for delete
  to authenticated
  using (public.is_admin());

-- 6.3 complaints
create policy "complaints_select_by_role"
  on public.complaints for select
  to authenticated
  using (
    public.is_admin()
    or citizen_id = auth.uid()
    or (public.is_field_worker() and public.is_worker_assigned_to_complaint(id))
    or (public.is_village_volunteer() and public.is_volunteer_for_complaint(id))
  );

create policy "complaints_insert_authorized"
  on public.complaints for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.current_user_role() = 'CITIZEN'
      and citizen_id = auth.uid()
      and status = 'Submitted'
    )
    or (
      public.is_village_volunteer()
      and status = 'Submitted'
    )
  );

create policy "complaints_update_admin"
  on public.complaints for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "complaints_update_assigned_worker"
  on public.complaints for update
  to authenticated
  using (
    public.is_field_worker()
    and public.is_worker_assigned_to_complaint(id)
  )
  with check (
    public.is_field_worker()
    and public.is_worker_assigned_to_complaint(id)
    and status in (
      'Accepted',
      'Inspection Started',
      'Repair In Progress',
      'Waiting for Materials',
      'Completion Submitted'
    )
  );

create policy "complaints_admin_delete"
  on public.complaints for delete
  to authenticated
  using (public.is_admin());

-- 6.4 complaint_media
create policy "complaint_media_select_by_access"
  on public.complaint_media for select
  to authenticated
  using (
    public.is_admin()
    or public.is_complaint_owner(complaint_id)
    or (public.is_field_worker() and public.is_worker_assigned_to_complaint(complaint_id))
    or (public.is_village_volunteer() and public.is_volunteer_for_complaint(complaint_id))
  );

create policy "complaint_media_insert_authorized"
  on public.complaint_media for insert
  to authenticated
  with check (
    uploaded_by = auth.uid()
    and (
      public.is_admin()
      or public.is_complaint_owner(complaint_id)
      or (public.is_field_worker() and public.is_worker_assigned_to_complaint(complaint_id))
      or (public.is_village_volunteer() and public.is_volunteer_for_complaint(complaint_id))
    )
  );

create policy "complaint_media_admin_delete"
  on public.complaint_media for delete
  to authenticated
  using (public.is_admin());

-- 6.5 complaint_status_history (read-only for authorized viewers; writes via trigger/admin)
create policy "status_history_select_by_access"
  on public.complaint_status_history for select
  to authenticated
  using (
    public.is_admin()
    or public.is_complaint_owner(complaint_id)
    or (public.is_field_worker() and public.is_worker_assigned_to_complaint(complaint_id))
    or (public.is_village_volunteer() and public.is_volunteer_for_complaint(complaint_id))
  );

create policy "status_history_insert_admin_or_assigned_worker"
  on public.complaint_status_history for insert
  to authenticated
  with check (
    changed_by = auth.uid()
    and (
      public.is_admin()
      or (
        public.is_field_worker()
        and public.is_worker_assigned_to_complaint(complaint_id)
        and new_status in (
          'Accepted',
          'Inspection Started',
          'Repair In Progress',
          'Waiting for Materials',
          'Completion Submitted'
        )
      )
    )
  );

-- 6.6 worker_assignments
create policy "worker_assignments_select_admin_or_worker"
  on public.worker_assignments for select
  to authenticated
  using (
    public.is_admin()
    or worker_id = auth.uid()
  );

create policy "worker_assignments_admin_insert"
  on public.worker_assignments for insert
  to authenticated
  with check (public.is_admin());

create policy "worker_assignments_admin_update"
  on public.worker_assignments for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "worker_assignments_worker_respond"
  on public.worker_assignments for update
  to authenticated
  using (
    public.is_field_worker()
    and worker_id = auth.uid()
  )
  with check (
    public.is_field_worker()
    and worker_id = auth.uid()
    and assignment_status in ('ACCEPTED', 'DECLINED', 'COMPLETED_SUBMITTED')
  );

create policy "worker_assignments_admin_delete"
  on public.worker_assignments for delete
  to authenticated
  using (public.is_admin());

-- 6.7 water_supply_schedules
create policy "water_schedules_select_authenticated"
  on public.water_supply_schedules for select
  to authenticated
  using (true);

create policy "water_schedules_admin_manage"
  on public.water_supply_schedules for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6.8 notifications
create policy "notifications_select_own_or_admin"
  on public.notifications for select
  to authenticated
  using (
    recipient_id = auth.uid()
    or public.is_admin()
  );

create policy "notifications_update_own_read_state"
  on public.notifications for update
  to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

create policy "notifications_admin_manage"
  on public.notifications for insert
  to authenticated
  with check (public.is_admin());

create policy "notifications_admin_delete"
  on public.notifications for delete
  to authenticated
  using (public.is_admin());

-- 6.9 audit_logs (read-only for administrators; no update/delete allowed)
create policy "audit_logs_select_admin"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

create policy "audit_logs_insert_admin"
  on public.audit_logs for insert
  to authenticated
  with check (public.is_admin() and actor_id = auth.uid());

-- 6.10 volunteer_assistance
create policy "volunteer_assistance_select_own_or_admin"
  on public.volunteer_assistance for select
  to authenticated
  using (
    public.is_admin()
    or volunteer_id = auth.uid()
  );

create policy "volunteer_assistance_insert_volunteer_or_admin"
  on public.volunteer_assistance for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      public.is_village_volunteer()
      and volunteer_id = auth.uid()
    )
  );

create policy "volunteer_assistance_admin_update_delete"
  on public.volunteer_assistance for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- 7. ROLE PRIVILEGES (GRANTS) — REQUIRED ON TIGHTENED SUPABASE PROJECTS
-- Note: Row Level Security (RLS) policies above strictly filter every row.
-- =============================================================================

grant usage on schema public to authenticated;
grant usage, select on sequence public.complaint_number_seq to authenticated;

grant select, insert, update, delete on public.villages to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.complaints to authenticated;
grant select, insert, update, delete on public.complaint_media to authenticated;
grant select, insert on public.complaint_status_history to authenticated;
grant select, insert, update, delete on public.worker_assignments to authenticated;
grant select, insert, update, delete on public.water_supply_schedules to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert on public.audit_logs to authenticated;
grant select, insert, update, delete on public.volunteer_assistance to authenticated;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_field_worker() to authenticated;
grant execute on function public.is_village_volunteer() to authenticated;
grant execute on function public.is_worker_assigned_to_complaint(uuid) to authenticated;
grant execute on function public.is_volunteer_for_complaint(uuid) to authenticated;
grant execute on function public.is_complaint_owner(uuid) to authenticated;

