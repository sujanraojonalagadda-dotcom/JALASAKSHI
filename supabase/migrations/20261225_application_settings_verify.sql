-- =============================================================================
-- JALASAKHI — STEP 6.18: Rollback-safe Application Settings Verification Script
-- Run in Supabase Dashboard -> SQL Editor AFTER 20261225_application_settings.sql
-- Everything runs inside a transaction and rolls back cleanly (zero test data kept).
-- Safe even if the migration has not been executed yet (reports FAIL cleanly).
-- =============================================================================

begin;

select check_name, result, details
from (
  with checks as (
    select 1 as ord,
      'application_settings table exists' as check_name,
      case when to_regclass('public.application_settings') is not null then 'PASS' else 'FAIL' end as result,
      case when to_regclass('public.application_settings') is not null
        then 'public.application_settings table created'
        else 'Run supabase/migrations/20261225_application_settings.sql FIRST'
      end as details

    union all

    select 2,
      'complaint_categories table & baseline rows',
      case when to_regclass('public.complaint_categories') is not null
        and (
          coalesce((xpath('/row/cnt/text()', query_to_xml('select count(*)::int as cnt from public.complaint_categories', false, true, '')))[1]::text::int, 0) >= 9
        )
        then 'PASS' else 'FAIL' end,
      case when to_regclass('public.complaint_categories') is not null
        then '9+ baseline water complaint categories present'
        else 'Table missing — run migration FIRST'
      end

    union all

    select 3,
      'RLS enabled on settings & categories tables',
      case when (
        select count(*) from pg_tables
        where schemaname = 'public'
          and tablename in ('application_settings', 'complaint_categories')
          and rowsecurity = true
      ) = 2 then 'PASS' else 'FAIL' end,
      '2/2 tables have rowsecurity = true'

    union all

    select 4,
      'Secret-blocking & delete-guard triggers active',
      case when (
        select count(*) from pg_trigger t
        join pg_class c on c.oid = t.tgrelid
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and not t.tgisinternal
          and t.tgname in (
            'trg_application_settings_guard',
            'trg_complaint_categories_delete_guard'
          )
      ) = 2 then 'PASS' else 'FAIL' end,
      '2/2 security & historical integrity triggers active'

    union all

    select 5,
      'Immutable audit triggers installed',
      case when (
        select count(*) from pg_trigger t
        join pg_class c on c.oid = t.tgrelid
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and not t.tgisinternal
          and t.tgname in (
            'trg_application_settings_audit',
            'trg_complaint_categories_audit'
          )
      ) = 2 then 'PASS' else 'FAIL' end,
      '2/2 audit triggers reusing record_audit_event() active'

    union all

    select 6,
      'No secret keys stored in application_settings',
      case when to_regclass('public.application_settings') is null then 'FAIL'
        when coalesce((
          xpath(
            '/row/cnt/text()',
            query_to_xml(
              $q$select count(*)::int as cnt from public.application_settings where lower(setting_key) ~ '(password|secret|token|service_role|api_key|apikey|credential|private_key|twilio|exotel)'$q$,
              false, true, ''
            )
          )
        )[1]::text::int, 0) = 0 then 'PASS' else 'FAIL' end,
      'Zero secret-like keys present in public.application_settings'
  )
  select * from checks order by ord
) as report;

-- Behavioral rollback-safe test: confirm secret-blocking trigger rejects prohibited keys
do $$
begin
  if to_regclass('public.application_settings') is null then
    return;
  end if;

  begin
    insert into public.application_settings (scope_type, category, setting_key, setting_value)
    values ('GLOBAL', 'GENERAL', 'twilio_api_secret', '{"value":"blocked"}'::jsonb);
    raise exception 'VERIFICATION FAILED: secret key was not rejected by guard trigger';
  exception
    when others then
      if sqlerrm not like '%Security policy violation%' then
        raise;
      end if;
  end;
end $$;

rollback;
