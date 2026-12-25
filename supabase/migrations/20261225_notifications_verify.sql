-- =============================================================================
-- JALASAKHI — STEP 6.10 Rollback-Safe Live Notification Verification Script
-- Run this AFTER running 20261225_notifications_system.sql.
-- Everything executes inside a transaction that rolls back cleanly (zero junk data).
-- =============================================================================

begin;

create or replace function pg_temp.verify_notifications_rls()
returns table (check_name text, result text, details text)
language plpgsql
as $$
declare
  v_admin_id uuid;
  v_worker_id uuid;
  v_vol_id uuid;
  v_village_id uuid;
  v_complaint_id uuid;
  v_notif_id uuid;
  v_count int;
  v_err text;
begin
  select id, village_id into v_admin_id, v_village_id
  from public.profiles
  where role = 'ADMINISTRATOR' and account_status = 'ACTIVE'
  limit 1;

  select id into v_worker_id
  from public.profiles
  where role = 'FIELD_WORKER' and account_status = 'ACTIVE'
  limit 1;

  select id into v_vol_id
  from public.profiles
  where role = 'VILLAGE_VOLUNTEER' and account_status = 'ACTIVE'
  limit 1;

  -- Check 1: dedupe index exists
  if exists (
    select 1 from pg_indexes
    where schemaname = 'public' and indexname = 'idx_notifications_recipient_dedupe'
  ) then
    return query select 'Idempotency unique index present', 'PASS', 'idx_notifications_recipient_dedupe exists';
  else
    return query select 'Idempotency unique index present', 'FAIL', 'Missing idx_notifications_recipient_dedupe';
  end if;

  -- Check 2: tamper trigger exists
  if exists (
    select 1 from pg_trigger
    where tgname = 'trg_notifications_prevent_tamper'
  ) then
    return query select 'Tamper-protection trigger present', 'PASS', 'trg_notifications_prevent_tamper active';
  else
    return query select 'Tamper-protection trigger present', 'FAIL', 'Missing trg_notifications_prevent_tamper';
  end if;

  if v_admin_id is null or v_village_id is null then
    return query select 'Live trigger tests', 'SKIPPED', 'No ACTIVE ADMINISTRATOR with village_id found';
    return;
  end if;

  -- Check 3: duplicate dedupe_key insert does not duplicate
  insert into public.notifications (recipient_id, title, message, notification_type, dedupe_key)
  values (v_admin_id, 'Temp Test', 'Check 1', 'SYSTEM_ALERT', 'verify_step_610_key')
  on conflict (recipient_id, dedupe_key) where dedupe_key is not null do nothing;

  insert into public.notifications (recipient_id, title, message, notification_type, dedupe_key)
  values (v_admin_id, 'Temp Test Dup', 'Check 2', 'SYSTEM_ALERT', 'verify_step_610_key')
  on conflict (recipient_id, dedupe_key) where dedupe_key is not null do nothing;

  select count(*) into v_count
  from public.notifications
  where recipient_id = v_admin_id and dedupe_key = 'verify_step_610_key';

  if v_count = 1 then
    return query select 'Duplicate event suppression', 'PASS', '1 row created across 2 identical inserts';
  else
    return query select 'Duplicate event suppression', 'FAIL', 'Expected 1 row, got ' || v_count;
  end if;

  select id into v_notif_id
  from public.notifications
  where recipient_id = v_admin_id and dedupe_key = 'verify_step_610_key'
  limit 1;

  -- Check 4: authenticated user can mark own notification as read, cannot modify content
  perform set_config('request.jwt.claim.sub', v_admin_id::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;

  begin
    update public.notifications set is_read = true where id = v_notif_id;
    return query select 'Mark own notification read', 'PASS', 'is_read update allowed';
  exception when others then
    return query select 'Mark own notification read', 'FAIL', sqlerrm;
  end;

  begin
    update public.notifications set message = 'TAMPERED' where id = v_notif_id;
    return query select 'Block content tampering', 'FAIL', 'Content edit succeeded unexpectedly';
  exception when others then
    return query select 'Block content tampering', 'PASS', sqlerrm;
  end;

  reset role;

  -- Check 5: Cross-user isolation
  if v_worker_id is not null then
    perform set_config('request.jwt.claim.sub', v_worker_id::text, true);
    perform set_config('request.jwt.claim.role', 'authenticated', true);
    set local role authenticated;

    select count(*) into v_count from public.notifications where id = v_notif_id;
    if v_count = 0 then
      return query select 'Block cross-user notification read', 'PASS', 'Worker cannot read admin notification';
    else
      return query select 'Block cross-user notification read', 'FAIL', 'Worker read ' || v_count || ' admin row(s)';
    end if;

    begin
      insert into public.notifications (recipient_id, title, message, notification_type)
      values (v_admin_id, 'Spoof', 'Fake alert', 'SYSTEM_ALERT');
      return query select 'Block worker arbitrary insert', 'FAIL', 'Worker inserted notification for admin';
    exception when others then
      return query select 'Block worker arbitrary insert', 'PASS', sqlerrm;
    end;

    reset role;
  end if;
end;
$$;

select * from pg_temp.verify_notifications_rls();

rollback;
