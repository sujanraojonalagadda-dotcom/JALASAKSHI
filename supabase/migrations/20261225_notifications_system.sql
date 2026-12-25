-- =============================================================================
-- JALASAKHI — STEP 6.10: Notifications & Communication Management Migration
--
-- Non-destructive, additive-only migration.
-- Preserves all existing tables, triggers, and RLS protections.
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Optional additive idempotency key on public.notifications
-- Prevents duplicate notifications when an event or webhook is retried.
alter table public.notifications
  add column if not exists dedupe_key text;

create unique index if not exists idx_notifications_recipient_dedupe
  on public.notifications (recipient_id, dedupe_key)
  where dedupe_key is not null;

-- 2. Tamper-protection trigger on public.notifications
-- Ensures non-admin authenticated users can ONLY update is_read on their own rows
-- and cannot modify title, message, recipient_id, complaint_id, type, created_at,
-- or dedupe_key.
create or replace function public.prevent_notification_tampering()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Trusted backend/service_role/trigger context (auth.uid() is null)
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.recipient_id is distinct from old.recipient_id
     or new.complaint_id is distinct from old.complaint_id
     or new.title is distinct from old.title
     or new.message is distinct from old.message
     or new.notification_type is distinct from old.notification_type
     or new.created_at is distinct from old.created_at
     or new.dedupe_key is distinct from old.dedupe_key then
    raise exception 'Only the read/unread status (is_read) of a notification may be updated.';
  end if;

  if old.recipient_id <> auth.uid() then
    raise exception 'Users may only update their own notifications.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notifications_prevent_tamper on public.notifications;
create trigger trg_notifications_prevent_tamper
  before update on public.notifications
  for each row execute function public.prevent_notification_tampering();

-- 3. Tighten SELECT policy so each user reads ONLY their own notifications
-- (Matches Step 6.10 strict privacy requirement; avoids cross-user reads.)
drop policy if exists "notifications_select_own_or_admin" on public.notifications;
drop policy if exists "notifications_select_own_only" on public.notifications;
create policy "notifications_select_own_only"
  on public.notifications for select
  to authenticated
  using (recipient_id = auth.uid());

-- Ensure UPDATE policy strictly restricts to own notifications
drop policy if exists "notifications_update_own_read_state" on public.notifications;
create policy "notifications_update_own_read_state"
  on public.notifications for update
  to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

-- 4. Internal helper to insert idempotent notifications (NOT callable by clients)
create or replace function public.emit_notification_safe(
  p_recipient_id uuid,
  p_complaint_id uuid,
  p_title text,
  p_message text,
  p_notification_type public.notification_type,
  p_dedupe_key text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_recipient_id is null then
    return;
  end if;

  insert into public.notifications (
    recipient_id,
    complaint_id,
    title,
    message,
    notification_type,
    is_read,
    dedupe_key
  ) values (
    p_recipient_id,
    p_complaint_id,
    left(coalesce(p_title, 'Notification'), 200),
    left(coalesce(p_message, ''), 1200),
    coalesce(p_notification_type, 'SYSTEM_ALERT'::public.notification_type),
    false,
    p_dedupe_key
  )
  on conflict (recipient_id, dedupe_key) where dedupe_key is not null do nothing;
end;
$$;

revoke all on function public.emit_notification_safe(uuid, uuid, text, text, public.notification_type, text) from public;
revoke all on function public.emit_notification_safe(uuid, uuid, text, text, public.notification_type, text) from anon;
revoke all on function public.emit_notification_safe(uuid, uuid, text, text, public.notification_type, text) from authenticated;

-- 5. Helper to notify active administrators scoped to a village (or unassigned global admins)
create or replace function public.notify_village_admins(
  p_village_id uuid,
  p_complaint_id uuid,
  p_title text,
  p_message text,
  p_notification_type public.notification_type,
  p_dedupe_key text,
  p_exclude_user_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
begin
  for v_admin_id in
    select p.id
    from public.profiles p
    where p.role = 'ADMINISTRATOR'
      and p.account_status = 'ACTIVE'
      and (p.village_id is null or p.village_id = p_village_id)
      and (p_exclude_user_id is null or p.id <> p_exclude_user_id)
  loop
    perform public.emit_notification_safe(
      v_admin_id,
      p_complaint_id,
      p_title,
      p_message,
      p_notification_type,
      p_dedupe_key
    );
  end loop;
end;
$$;

revoke all on function public.notify_village_admins(uuid, uuid, text, text, public.notification_type, text, uuid) from public;
revoke all on function public.notify_village_admins(uuid, uuid, text, text, public.notification_type, text, uuid) from anon;
revoke all on function public.notify_village_admins(uuid, uuid, text, text, public.notification_type, text, uuid) from authenticated;

-- 6. Trigger: Complaint INSERT & STATUS UPDATE notifications
create or replace function public.trg_fn_notify_complaint_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_village_name text;
  v_notif_type public.notification_type;
  v_title text;
  v_msg text;
  v_vol_id uuid;
  v_worker_id uuid;
  v_event_key text;
begin
  select village_name into v_village_name
  from public.villages
  where id = new.village_id;

  v_village_name := coalesce(v_village_name, 'your village');

  if tg_op = 'INSERT' then
    -- Notify authorized administrators (new complaint + pending verification alert)
    perform public.notify_village_admins(
      new.village_id,
      new.id,
      'New Complaint: ' || new.complaint_number,
      'Category: ' || new.complaint_category || ' in ' || v_village_name || '. Pending verification.',
      'COMPLAINT_SUBMITTED'::public.notification_type,
      'complaint_submitted:' || new.id::text,
      auth.uid()
    );

    -- Notify citizen who registered the complaint
    if new.citizen_id is not null then
      perform public.emit_notification_safe(
        new.citizen_id,
        new.id,
        'Complaint Registered: ' || new.complaint_number,
        'Your water complaint (' || new.complaint_category || ') has been received and is pending Panchayat verification.',
        'COMPLAINT_SUBMITTED'::public.notification_type,
        'complaint_registered_citizen:' || new.id::text
      );
    end if;

    return new;
  end if;

  -- On UPDATE, react only when status actually changes
  if new.status is distinct from old.status then
    v_event_key := 'complaint_status:' || new.id::text || ':' || replace(new.status::text, ' ', '_') || ':' || to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI');

    case new.status
      when 'Verified' then
        v_notif_type := 'VERIFICATION_UPDATE';
        v_title := 'Complaint Verified: ' || new.complaint_number;
        v_msg := 'Your complaint (' || new.complaint_category || ') has been verified by the Gram Panchayat.';
      when 'Rejected' then
        v_notif_type := 'VERIFICATION_UPDATE';
        v_title := 'Complaint Rejected: ' || new.complaint_number;
        v_msg := 'Complaint ' || new.complaint_number || ' was closed without approval. Please check remarks for details.';
      when 'Clarification Required' then
        v_notif_type := 'CLARIFICATION_REQUESTED';
        v_title := 'Clarification Needed: ' || new.complaint_number;
        v_msg := 'The Gram Panchayat requested more details for complaint ' || new.complaint_number || '.';
      when 'Duplicate Linked' then
        v_notif_type := 'VERIFICATION_UPDATE';
        v_title := 'Marked Duplicate: ' || new.complaint_number;
        v_msg := 'Complaint ' || new.complaint_number || ' was linked to an existing complaint for the same problem.';
      when 'Inspection Started' then
        v_notif_type := 'REPAIR_PROGRESS';
        v_title := 'Inspection Started: ' || new.complaint_number;
        v_msg := 'Site inspection has started for ' || new.complaint_category || ' (' || v_village_name || ').';
      when 'Repair In Progress' then
        v_notif_type := 'REPAIR_PROGRESS';
        v_title := 'Repair Started: ' || new.complaint_number;
        v_msg := 'Repair work is in progress for complaint ' || new.complaint_number || '.';
      when 'Waiting for Materials' then
        v_notif_type := 'REPAIR_PROGRESS';
        v_title := 'Waiting for Materials: ' || new.complaint_number;
        v_msg := 'Complaint ' || new.complaint_number || ' is paused while repair materials are arranged.';
      when 'Completion Submitted' then
        v_notif_type := 'COMPLETION_SUBMITTED';
        v_title := 'Completion Submitted: ' || new.complaint_number;
        v_msg := 'Work completion was submitted for ' || new.complaint_number || ' and awaits final Panchayat approval.';
      when 'Rework Required' then
        v_notif_type := 'ASSIGNMENT_UPDATE';
        v_title := 'Rework Requested: ' || new.complaint_number;
        v_msg := 'Additional repair work has been requested for complaint ' || new.complaint_number || '.';
      when 'Resolved' then
        v_notif_type := 'RESOLUTION_APPROVED';
        v_title := 'Complaint Resolved: ' || new.complaint_number;
        v_msg := 'Complaint ' || new.complaint_number || ' (' || new.complaint_category || ') has been resolved.';
      else
        v_notif_type := 'ASSIGNMENT_UPDATE';
        v_title := 'Status Updated: ' || new.complaint_number;
        v_msg := 'Complaint ' || new.complaint_number || ' moved to status: ' || new.status::text || '.';
    end case;

    -- Notify complaint owner citizen
    if new.citizen_id is not null and new.citizen_id is distinct from auth.uid() then
      perform public.emit_notification_safe(
        new.citizen_id,
        new.id,
        v_title,
        v_msg,
        v_notif_type,
        'cit:' || v_event_key
      );
    end if;

    -- Notify assisting volunteer(s)
    for v_vol_id in
      select distinct va.volunteer_id
      from public.volunteer_assistance va
      where va.complaint_id = new.id
        and va.volunteer_id is distinct from auth.uid()
    loop
      perform public.emit_notification_safe(
        v_vol_id,
        new.id,
        v_title,
        v_msg,
        v_notif_type,
        'vol:' || v_event_key
      );
    end loop;

    -- Notify assigned worker on rework or resolution approval
    if new.status in ('Rework Required', 'Resolved', 'Clarification Required') then
      for v_worker_id in
        select distinct wa.worker_id
        from public.worker_assignments wa
        where wa.complaint_id = new.id
          and wa.assignment_status in ('ASSIGNED', 'ACCEPTED', 'COMPLETED_SUBMITTED')
          and wa.worker_id is distinct from auth.uid()
      loop
        perform public.emit_notification_safe(
          v_worker_id,
          new.id,
          v_title,
          v_msg,
          v_notif_type,
          'wrk:' || v_event_key
        );
      end loop;
    end if;

    -- Notify authorized administrators on worker field progress / completion
    if new.status in (
      'Accepted',
      'Inspection Started',
      'Repair In Progress',
      'Waiting for Materials',
      'Completion Submitted',
      'Clarification Required'
    ) then
      perform public.notify_village_admins(
        new.village_id,
        new.id,
        v_title,
        v_msg,
        v_notif_type,
        'adm:' || v_event_key,
        auth.uid()
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_complaints_notify_events on public.complaints;
create trigger trg_complaints_notify_events
  after insert or update of status on public.complaints
  for each row execute function public.trg_fn_notify_complaint_events();

-- 7. Trigger: Worker assignment events (assigned, reassigned, accepted, declined, cancelled, completed)
create or replace function public.trg_fn_notify_assignment_events()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number text;
  v_village_id uuid;
  v_category text;
begin
  select complaint_number, village_id, complaint_category
    into v_number, v_village_id, v_category
  from public.complaints
  where id = new.complaint_id;

  v_number := coalesce(v_number, 'Complaint');
  v_category := coalesce(v_category, 'Water issue');

  if tg_op = 'INSERT' then
    perform public.emit_notification_safe(
      new.worker_id,
      new.complaint_id,
      'New Assignment: ' || v_number,
      'You have been assigned to handle ' || v_category || ' (' || v_number || '). Please accept or decline.',
      'ASSIGNMENT_CREATED'::public.notification_type,
      'assign_created:' || new.id::text
    );

    perform public.notify_village_admins(
      v_village_id,
      new.complaint_id,
      'Worker Assigned: ' || v_number,
      'Complaint ' || v_number || ' was assigned to a field worker.',
      'ASSIGNMENT_CREATED'::public.notification_type,
      'assign_created_adm:' || new.id::text,
      auth.uid()
    );
    return new;
  end if;

  -- Reassignment (worker_id changed)
  if new.worker_id is distinct from old.worker_id then
    perform public.emit_notification_safe(
      new.worker_id,
      new.complaint_id,
      'Task Reassigned to You: ' || v_number,
      'Complaint ' || v_number || ' (' || v_category || ') has been assigned to you.',
      'ASSIGNMENT_CREATED'::public.notification_type,
      'reassign_new:' || new.id::text || ':' || new.worker_id::text
    );
    perform public.emit_notification_safe(
      old.worker_id,
      new.complaint_id,
      'Assignment Changed: ' || v_number,
      'Complaint ' || v_number || ' has been reassigned to another field worker.',
      'ASSIGNMENT_UPDATE'::public.notification_type,
      'reassign_old:' || new.id::text || ':' || old.worker_id::text
    );
  end if;

  -- Assignment status changes
  if new.assignment_status is distinct from old.assignment_status then
    if new.assignment_status = 'CANCELLED' then
      perform public.emit_notification_safe(
        new.worker_id,
        new.complaint_id,
        'Assignment Cancelled: ' || v_number,
        'Your assignment for complaint ' || v_number || ' has been cancelled by the Panchayat.',
        'ASSIGNMENT_UPDATE'::public.notification_type,
        'assign_cancelled:' || new.id::text
      );
    elsif new.assignment_status in ('ACCEPTED', 'DECLINED', 'COMPLETED_SUBMITTED') then
      perform public.notify_village_admins(
        v_village_id,
        new.complaint_id,
        'Assignment ' || replace(new.assignment_status::text, '_', ' ') || ': ' || v_number,
        'Field worker updated assignment ' || v_number || ' to ' || replace(new.assignment_status::text, '_', ' ') ||
          case when new.assignment_status = 'DECLINED' and new.decline_reason is not null
            then '. Reason: ' || left(new.decline_reason, 200)
            else '.'
          end,
        case when new.assignment_status = 'COMPLETED_SUBMITTED'
          then 'COMPLETION_SUBMITTED'::public.notification_type
          else 'ASSIGNMENT_UPDATE'::public.notification_type
        end,
        'assign_status_adm:' || new.id::text || ':' || new.assignment_status::text,
        auth.uid()
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_worker_assignments_notify on public.worker_assignments;
create trigger trg_worker_assignments_notify
  after insert or update on public.worker_assignments
  for each row execute function public.trg_fn_notify_assignment_events();

-- 8. Trigger: Volunteer assisted complaint confirmation
create or replace function public.trg_fn_notify_volunteer_assistance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_number text;
begin
  select complaint_number into v_number
  from public.complaints
  where id = new.complaint_id;

  perform public.emit_notification_safe(
    new.volunteer_id,
    new.complaint_id,
    'Assisted Report Submitted: ' || coalesce(v_number, ''),
    'Assisted complaint ' || coalesce(v_number, '') || ' has been linked to your account for status updates.',
    'COMPLAINT_SUBMITTED'::public.notification_type,
    'vol_assist:' || new.id::text
  );

  return new;
end;
$$;

drop trigger if exists trg_volunteer_assistance_notify on public.volunteer_assistance;
create trigger trg_volunteer_assistance_notify
  after insert on public.volunteer_assistance
  for each row execute function public.trg_fn_notify_volunteer_assistance();

-- 9. Trigger: Water supply schedule updates -> notify ACTIVE citizens in that village only
create or replace function public.trg_fn_notify_schedule_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_citizen_id uuid;
  v_village_name text;
begin
  select village_name into v_village_name
  from public.villages
  where id = new.village_id;

  for v_citizen_id in
    select p.id
    from public.profiles p
    where p.role = 'CITIZEN'
      and p.account_status = 'ACTIVE'
      and p.village_id = new.village_id
  loop
    perform public.emit_notification_safe(
      v_citizen_id,
      null,
      'Water Supply Schedule Updated',
      coalesce(v_village_name, 'Your village') || ' (' || new.supply_area || '): ' ||
        new.supply_day || ' ' || left(new.start_time::text, 5) || ' - ' || left(new.end_time::text, 5) || '.',
      'SCHEDULE_UPDATE'::public.notification_type,
      'schedule:' || new.id::text || ':' || to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI')
    );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_water_schedules_notify on public.water_supply_schedules;
create trigger trg_water_schedules_notify
  after insert or update on public.water_supply_schedules
  for each row execute function public.trg_fn_notify_schedule_update();

-- 10. Trigger: Worker account activation / deactivation notifications
create or replace function public.trg_fn_notify_profile_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.account_status is distinct from old.account_status
     and new.role = 'FIELD_WORKER' then
    perform public.emit_notification_safe(
      new.id,
      null,
      'Account Status Updated: ' || new.account_status::text,
      'Your field worker account status has been updated to ' || new.account_status::text || '.',
      'SYSTEM_ALERT'::public.notification_type,
      'profile_status:' || new.id::text || ':' || new.account_status::text || ':' || to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI')
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_notify_status on public.profiles;
create trigger trg_profiles_notify_status
  after update of account_status on public.profiles
  for each row execute function public.trg_fn_notify_profile_status();

-- 11. Enable Supabase Realtime publication for public.notifications (idempotent)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'notifications'
    ) then
      alter publication supabase_realtime add table public.notifications;
    end if;
  end if;
end $$;
