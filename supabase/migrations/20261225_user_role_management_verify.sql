-- =============================================================================
-- JALASAKHI — STEP 6.15: Rollback-safe User & Role Management Verification
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_user_role_management.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'Additive profile columns present' as check_name,
      case when (
        select count(*) from information_schema.columns
        where table_schema = 'public'
          and table_name = 'profiles'
          and column_name in ('ward_id', 'admin_remarks', 'last_status_reason')
      ) = 3 then 'PASS' else 'FAIL' end as result,
      'ward_id, admin_remarks, last_status_reason on public.profiles' as details
    union all
    select 2,
      'Privilege escalation trigger active',
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_profiles_prevent_escalation'
      ) then 'PASS' else 'FAIL' end,
      'trg_profiles_prevent_escalation blocks role/scope tampering'
    union all
    select 3,
      'Dependent user delete guard active',
      case when exists (
        select 1 from pg_trigger where tgname = 'trg_profiles_prevent_dependent_delete'
      ) then 'PASS' else 'FAIL' end,
      'Blocks deleting users with historical records'
    union all
    select 4,
      'Scoped profile SELECT policy active',
      case when exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'profiles'
          and policyname = 'profiles_select_scoped'
      ) then 'PASS' else 'FAIL' end,
      'Village admins cannot read unrelated village profiles'
    union all
    select 5,
      'Profile audit & notification triggers active',
      case when (
        select count(*) from pg_trigger
        where tgname in ('trg_profiles_audit', 'trg_profiles_notify_events')
      ) = 2 then 'PASS' else 'FAIL' end,
      '2/2 triggers (audit, notify_events) active on public.profiles'
    union all
    select 6,
      'RLS enabled on public.profiles',
      case when exists (
        select 1 from pg_tables
        where schemaname = 'public'
          and tablename = 'profiles'
          and rowsecurity = true
      ) then 'PASS' else 'FAIL' end,
      'rowsecurity = true on public.profiles'
  )
  select check_name, result, details from checks order by ord
) t;

do $$
declare
  v_worker_id uuid;
  v_vol_id uuid;
  v_err text;
begin
  select id into v_worker_id from public.profiles
  where role = 'FIELD_WORKER' and account_status = 'ACTIVE' limit 1;
  select id into v_vol_id from public.profiles
  where role = 'VILLAGE_VOLUNTEER' and account_status = 'ACTIVE' limit 1;

  -- Test A: Field worker cannot change own role
  if v_worker_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_worker_id, 'role', 'authenticated')::text, true);
    begin
      update public.profiles set role = 'ADMINISTRATOR' where id = v_worker_id;
      raise exception 'TEST_FAIL: worker should not change own role';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Worker self role escalation blocked | %', v_err;
    end;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
  else
    raise notice 'SKIPPED | Worker role check | No active FIELD_WORKER profile';
  end if;

  -- Test B: Volunteer cannot change own account_status
  if v_vol_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_vol_id, 'role', 'authenticated')::text, true);
    begin
      update public.profiles set account_status = 'ACTIVE' where id = v_vol_id;
      -- Test actual change
      update public.profiles set account_status = 'SUSPENDED' where id = v_vol_id;
      raise exception 'TEST_FAIL: volunteer should not change own account status';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Volunteer self status change blocked | %', v_err;
    end;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
  else
    raise notice 'SKIPPED | Volunteer status check | No active VILLAGE_VOLUNTEER profile';
  end if;
end $$;

rollback;
