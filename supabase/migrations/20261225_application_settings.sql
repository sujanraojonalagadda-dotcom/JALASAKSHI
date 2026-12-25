-- =============================================================================
-- JALASAKHI — STEP 6.18: Application Settings & System Configuration Migration
--
-- Non-destructive, additive-only migration.
-- Reuses existing public.profiles, public.states, public.districts,
-- public.mandals, public.gram_panchayats, public.villages, public.wards,
-- public.complaints, public.notifications, and public.audit_logs.
-- Inserts ONLY structural baseline complaint categories (zero fake contacts,
-- zero fake working hours, zero fake schedules, zero Praturu GP assumptions).
-- Safe to run more than once in Supabase Dashboard -> SQL Editor.
-- =============================================================================

-- 1. Application Settings Table (supports GLOBAL, GRAM_PANCHAYAT, and VILLAGE scopes)
create table if not exists public.application_settings (
  id uuid primary key default gen_random_uuid(),
  scope_type text not null default 'GLOBAL'
    check (scope_type in ('GLOBAL', 'GRAM_PANCHAYAT', 'VILLAGE')),
  gram_panchayat_id uuid references public.gram_panchayats(id) on delete cascade,
  village_id uuid references public.villages(id) on delete cascade,
  category text not null
    check (category in ('GENERAL', 'PANCHAYAT', 'COMPLAINTS', 'NOTIFICATIONS', 'LANGUAGE', 'MAP', 'OPERATIONAL')),
  setting_key text not null
    check (char_length(trim(setting_key)) between 2 and 120),
  setting_value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_application_settings_scope check (
    (scope_type = 'GLOBAL' and gram_panchayat_id is null and village_id is null)
    or (scope_type = 'GRAM_PANCHAYAT' and gram_panchayat_id is not null and village_id is null)
    or (scope_type = 'VILLAGE' and village_id is not null and gram_panchayat_id is null)
  )
);

create unique index if not exists idx_application_settings_unique
  on public.application_settings (
    scope_type,
    coalesce(gram_panchayat_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(village_id, '00000000-0000-0000-0000-000000000000'::uuid),
    category,
    setting_key
  );

create index if not exists idx_application_settings_category
  on public.application_settings (category);
create index if not exists idx_application_settings_village
  on public.application_settings (village_id)
  where village_id is not null;
create index if not exists idx_application_settings_gp
  on public.application_settings (gram_panchayat_id)
  where gram_panchayat_id is not null;

drop trigger if exists trg_application_settings_updated_at on public.application_settings;
create trigger trg_application_settings_updated_at
  before update on public.application_settings
  for each row execute function public.set_updated_at();

-- Block storing secrets/tokens/passwords inside ordinary settings rows
create or replace function public.guard_application_settings_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lower_key text;
  v_payload_text text;
begin
  v_lower_key := lower(coalesce(new.setting_key, ''));
  if v_lower_key ~ '(password|secret|token|service_role|api_key|apikey|credential|private_key|twilio|exotel)' then
    raise exception 'Security policy violation: secrets, tokens, or credentials cannot be stored in application_settings.';
  end if;

  -- Check top-level JSON keys when setting_value is an object
  if jsonb_typeof(new.setting_value) = 'object' then
    for v_payload_text in select jsonb_object_keys(new.setting_value)
    loop
      if lower(v_payload_text) ~ '(password|secret|token|service_role|api_key|apikey|credential|private_key|twilio|exotel)' then
        raise exception 'Security policy violation: secret-like field "%" is prohibited in application_settings.', v_payload_text;
      end if;
    end loop;
  end if;

  if auth.uid() is not null then
    new.updated_by := auth.uid();
  end if;

  return new;
end;
$$;

drop trigger if exists trg_application_settings_guard on public.application_settings;
create trigger trg_application_settings_guard
  before insert or update on public.application_settings
  for each row execute function public.guard_application_settings_write();

-- Audit trigger reusing Step 6.11 record_audit_event()
create or replace function public.audit_application_settings_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_action text;
  v_village_id uuid;
  v_category text;
  v_key text;
begin
  v_category := case when tg_op = 'DELETE' then old.category else new.category end;
  v_key := case when tg_op = 'DELETE' then old.setting_key else new.setting_key end;
  v_village_id := case when tg_op = 'DELETE' then old.village_id else new.village_id end;

  if tg_op = 'INSERT' then
    v_action := 'APPLICATION_SETTING_CREATED';
  elsif tg_op = 'DELETE' then
    v_action := 'APPLICATION_SETTING_DELETED';
  else
    v_action := case v_category
      when 'COMPLAINTS' then 'COMPLAINT_CONFIG_CHANGED'
      when 'NOTIFICATIONS' then 'NOTIFICATION_PREF_CHANGED'
      when 'LANGUAGE' then 'LANGUAGE_DEFAULT_CHANGED'
      when 'MAP' then 'MAP_CONFIG_CHANGED'
      when 'OPERATIONAL' then 'OPERATIONAL_CONFIG_CHANGED'
      when 'PANCHAYAT' then 'PANCHAYAT_INFO_UPDATED'
      else 'APPLICATION_SETTING_UPDATED'
    end;
  end if;

  perform public.record_audit_event(
    v_action,
    'ADMINISTRATIVE',
    'application_settings',
    case when tg_op = 'DELETE' then old.id else new.id end,
    v_village_id,
    format('Setting %s.%s %s', v_category, v_key, lower(tg_op)),
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end,
    jsonb_build_object(
      'setting_category', v_category,
      'setting_key', v_key,
      'scope_type', case when tg_op = 'DELETE' then old.scope_type else new.scope_type end
    ),
    'SUCCESS'
  );

  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists trg_application_settings_audit on public.application_settings;
create trigger trg_application_settings_audit
  after insert or update or delete on public.application_settings
  for each row execute function public.audit_application_settings_changes();

-- 2. Database-backed Complaint Categories (preserves historical complaints.complaint_category strings)
create table if not exists public.complaint_categories (
  id uuid primary key default gen_random_uuid(),
  category_key text not null unique
    check (category_key ~ '^[A-Z0-9_]{2,64}$'),
  category_name text not null unique
    check (char_length(trim(category_name)) between 2 and 100),
  name_te text,
  description text,
  advisory_target_hours integer
    check (advisory_target_hours is null or (advisory_target_hours >= 1 and advisory_target_hours <= 720)),
  sort_order integer not null default 100,
  is_active boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_complaint_categories_active_sort
  on public.complaint_categories (is_active, sort_order, category_name);

drop trigger if exists trg_complaint_categories_updated_at on public.complaint_categories;
create trigger trg_complaint_categories_updated_at
  before update on public.complaint_categories
  for each row execute function public.set_updated_at();

-- Prevent deleting categories referenced by existing historical complaints
create or replace function public.prevent_referenced_category_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.complaints c
    where lower(c.complaint_category) = lower(old.category_name)
       or lower(c.complaint_category) = lower(old.category_key)
  ) then
    raise exception 'Cannot delete category "%" because historical complaints reference it. Deactivate it instead.', old.category_name;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_complaint_categories_delete_guard on public.complaint_categories;
create trigger trg_complaint_categories_delete_guard
  before delete on public.complaint_categories
  for each row execute function public.prevent_referenced_category_delete();

-- Stamp actor + audit complaint category changes
create or replace function public.audit_complaint_category_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.record_audit_event(
    'COMPLAINT_CONFIG_CHANGED',
    'ADMINISTRATIVE',
    'complaint_categories',
    case when tg_op = 'DELETE' then old.id else new.id end,
    null,
    format('Complaint category %s (%s)', lower(tg_op), case when tg_op = 'DELETE' then old.category_name else new.category_name end),
    case when tg_op = 'INSERT' then null else to_jsonb(old) end,
    case when tg_op = 'DELETE' then null else to_jsonb(new) end,
    jsonb_build_object('setting_category', 'COMPLAINTS', 'operation', tg_op),
    'SUCCESS'
  );
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists trg_complaint_categories_audit on public.complaint_categories;
create trigger trg_complaint_categories_audit
  after insert or update or delete on public.complaint_categories
  for each row execute function public.audit_complaint_category_changes();

-- Idempotent seed of baseline water-service complaint categories (no fake operational records)
insert into public.complaint_categories (category_key, category_name, name_te, sort_order, is_active)
values
  ('DRINKING_WATER_SHORTAGE', 'Drinking Water Shortage', 'తాగునీటి కొరత', 10, true),
  ('PIPELINE_LEAKAGE', 'Pipeline Leakage', 'పైప్‌లైన్ లీకేజీ', 20, true),
  ('WATER_CONTAMINATION_CONCERN', 'Water Contamination Concern', 'నీటి కలుషిత సమస్య', 30, true),
  ('HANDPUMP_FAILURE', 'Handpump Failure', 'హ్యాండ్‌పంప్ పనిచేయడం లేదు', 40, true),
  ('BOREWELL_PROBLEM', 'Borewell Problem', 'బోర్‌వెల్ సమస్య', 50, true),
  ('OVERHEAD_TANK_PROBLEM', 'Overhead Tank Problem', 'ఓవర్‌హెడ్ ట్యాంక్ సమస్య', 60, true),
  ('WATER_SUPPLY_INTERRUPTION', 'Water Supply Interruption', 'నీటి సరఫరా అంతరాయం', 70, true),
  ('DRAINAGE_PROBLEM', 'Drainage Problem', 'డ్రైనేజీ సమస్య', 80, true),
  ('OTHER_WATER_ISSUE', 'Other Water-related Issue', 'ఇతర నీటి సంబంధిత సమస్య', 90, true)
on conflict (category_key) do nothing;

-- 3. Strict Row Level Security (RLS)
alter table public.application_settings enable row level security;
alter table public.complaint_categories enable row level security;

-- Helper: returns current active admin's village's Gram Panchayat ID (nullable)
create or replace function public.admin_gram_panchayat_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select v.gram_panchayat_id
  from public.profiles p
  join public.villages v on v.id = p.village_id
  where p.id = auth.uid()
    and p.role = 'ADMINISTRATOR'
    and p.account_status = 'ACTIVE'
  limit 1;
$$;

grant execute on function public.admin_gram_panchayat_id() to authenticated;

-- application_settings policies (admin-only; non-admins blocked completely)
drop policy if exists "app_settings_select_admin" on public.application_settings;
drop policy if exists "app_settings_insert_admin" on public.application_settings;
drop policy if exists "app_settings_update_admin" on public.application_settings;
drop policy if exists "app_settings_delete_global_admin" on public.application_settings;

create policy "app_settings_select_admin"
  on public.application_settings for select to authenticated
  using (
    public.is_admin()
    and (
      public.is_global_admin()
      or scope_type = 'GLOBAL'
      or (scope_type = 'VILLAGE' and village_id = public.admin_village_id())
      or (scope_type = 'GRAM_PANCHAYAT' and gram_panchayat_id = public.admin_gram_panchayat_id())
    )
  );

create policy "app_settings_insert_admin"
  on public.application_settings for insert to authenticated
  with check (
    public.is_global_admin()
    or (
      public.is_admin()
      and scope_type = 'VILLAGE'
      and village_id = public.admin_village_id()
      and gram_panchayat_id is null
    )
  );

create policy "app_settings_update_admin"
  on public.application_settings for update to authenticated
  using (
    public.is_global_admin()
    or (
      public.is_admin()
      and scope_type = 'VILLAGE'
      and village_id = public.admin_village_id()
      and gram_panchayat_id is null
    )
  )
  with check (
    public.is_global_admin()
    or (
      public.is_admin()
      and scope_type = 'VILLAGE'
      and village_id = public.admin_village_id()
      and gram_panchayat_id is null
    )
  );

create policy "app_settings_delete_global_admin"
  on public.application_settings for delete to authenticated
  using (public.is_global_admin());

-- complaint_categories policies (authenticated read active; global admin manage)
drop policy if exists "complaint_categories_select" on public.complaint_categories;
drop policy if exists "complaint_categories_global_admin_manage" on public.complaint_categories;

create policy "complaint_categories_select"
  on public.complaint_categories for select to authenticated
  using (is_active = true or public.is_admin());

create policy "complaint_categories_global_admin_manage"
  on public.complaint_categories for all to authenticated
  using (public.is_global_admin())
  with check (public.is_global_admin());
