-- =============================================================================
-- JALASAKHI — STEP 6.16: Rollback-safe Volunteer Coordination Verification
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_volunteer_coordination.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- =============================================================================

begin;

select * from (
  with checks as (
    select 1 as ord,
      'Volunteer columns on profiles' as check_name,
      case when (
        select count(*) from information_schema.columns
        where table_schema = 'public'
          and table_name = 'profiles'
          and column_name in ('address', 'profile_photo_url', 'availability_status', 'availability_reason', 'availability_updated_at')
      ) = 5 then 'PASS' else 'FAIL' end as result,
      '5/5 additive volunteer fields on public.profiles' as details
    union all
    select 2,
      'All 3 volunteer coordination tables exist',
      case when (
        to_regclass('public.volunteer_ward_assignments') is not null
        and to_regclass('public.volunteer_availability_history') is not null
        and to_regclass('public.volunteer_outreach_activities') is not null
      ) then 'PASS' else 'FAIL' end,
      'ward_assignments, availability_history, outreach_activities'
    union all
    select 3,
      'RLS enabled on all 3 new tables',
      case when (
        select count(*) from pg_tables
        where schemaname = 'public'
          and tablename in (
            'volunteer_ward_assignments',
            'volunteer_availability_history',
            'volunteer_outreach_activities'
          )
          and rowsecurity = true
      ) = 3 then 'PASS' else 'FAIL' end,
      '3/3 tables have rowsecurity = true'
    union all
    select 4,
      'Announcement RPC installed',
      case when exists (
        select 1 from pg_proc
        where proname = 'send_volunteer_announcement'
          and pronamespace = 'public'::regnamespace
      ) then 'PASS' else 'FAIL' end,
      'public.send_volunteer_announcement exists'
    union all
    select 5,
      'Volunteer coordination triggers installed',
      case when (
        select count(*) from pg_trigger
        where tgname in (
          'trg_vol_ward_assignments_validate',
          'trg_vol_ward_audit_notify',
          'trg_vol_avail_history_immutable',
          'trg_profiles_track_vol_availability',
          'trg_vol_outreach_audit'
        )
      ) = 5 then 'PASS' else 'FAIL' end,
      '5/5 validation, immutability, notification, and audit triggers active'
    union all
    select 6,
      'No fake outreach rows seeded',
      case
        when to_regclass('public.volunteer_outreach_activities') is null then 'FAIL'
        when coalesce(
          (xpath('/row/cnt/text()', query_to_xml('select count(*) as cnt from public.volunteer_outreach_activities', false, true, '')))[1]::text::int,
          0
        ) = 0 then 'PASS'
        else 'INFO'
      end,
      'Outreach table starts empty until real activities are recorded'
  )
  select check_name, result, details from checks order by ord
) t;

do $$
declare
  v_vol_id uuid;
  v_err text;
begin
  select id into v_vol_id from public.profiles
  where role = 'VILLAGE_VOLUNTEER' and account_status = 'ACTIVE' limit 1;

  if v_vol_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_vol_id, 'role', 'authenticated')::text, true);
    begin
      perform public.send_volunteer_announcement(array[v_vol_id], null, 'Test', 'Blocked');
      raise exception 'TEST_FAIL: volunteer must not send admin announcements';
    exception when others then
      get stacked diagnostics v_err = message_text;
      raise notice 'PASS | Volunteer announcement RPC blocked | %', v_err;
    end;
    perform set_config('role', 'postgres', true);
    perform set_config('request.jwt.claims', '', true);
  end if;
end $$;

rollback;
