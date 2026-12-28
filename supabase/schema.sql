-- Totalizer initial PostgreSQL schema for Supabase
-- Apply in Supabase SQL Editor. Review RLS policies before production use.

create extension if not exists pgcrypto;

create type public.app_role as enum ('super_admin', 'industry_admin', 'operator');
create type public.plant_type as enum ('ETP', 'WTP', 'STP');
create type public.reading_status as enum ('submitted', 'verified', 'needs_review', 'corrected');

create table public.industries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_mobile text not null,
  company_email text not null,
  client_code text unique not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  industry_id uuid references public.industries(id) on delete cascade,
  full_name text not null,
  role public.app_role not null default 'operator',
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.plants (
  id uuid primary key default gen_random_uuid(),
  industry_id uuid not null references public.industries(id) on delete cascade,
  plant_type public.plant_type not null,
  display_name text not null,
  is_enabled boolean not null default true,
  unique(industry_id, plant_type, display_name)
);

create table public.meters (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  meter_key text not null,
  display_name text not null,
  unit text not null default 'KL',
  sort_order int not null default 0,
  is_enabled boolean not null default true,
  unique(plant_id, meter_key)
);

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  industry_id uuid not null references public.industries(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  meter_id uuid not null references public.meters(id),
  operator_id uuid not null references public.profiles(id),
  captured_at timestamptz not null,
  initial_value numeric(18,3) not null,
  final_value numeric(18,3) not null,
  consumption numeric(18,3) generated always as (final_value - initial_value) stored,
  average_value numeric(18,3),
  latitude double precision not null,
  longitude double precision not null,
  photo_path text,
  ocr_raw_text text,
  status public.reading_status not null default 'submitted',
  is_offline_sync boolean not null default false,
  created_at timestamptz not null default now(),
  constraint valid_reading_values check (final_value >= initial_value),
  constraint valid_latitude check (latitude between -90 and 90),
  constraint valid_longitude check (longitude between -180 and 180)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  industry_id uuid not null references public.industries(id) on delete cascade,
  reading_id uuid not null references public.readings(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null,
  field_name text not null,
  old_value text,
  new_value text,
  reason text,
  created_at timestamptz not null default now()
);

create table public.download_permissions (
  id uuid primary key default gen_random_uuid(),
  industry_id uuid not null references public.industries(id) on delete cascade,
  granted_by uuid not null references public.profiles(id),
  starts_on date not null,
  ends_on date not null,
  allowed_format text[] not null default array['pdf'],
  created_at timestamptz not null default now(),
  constraint valid_permission_dates check (ends_on >= starts_on)
);

create table public.alert_rules (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants(id) on delete cascade,
  meter_id uuid not null references public.meters(id) on delete cascade,
  due_time time not null,
  timezone text not null default 'Asia/Kolkata',
  enabled boolean not null default true,
  unique(plant_id, meter_id)
);

create table public.alert_events (
  id uuid primary key default gen_random_uuid(),
  industry_id uuid not null references public.industries(id) on delete cascade,
  plant_id uuid not null references public.plants(id) on delete cascade,
  meter_id uuid not null references public.meters(id) on delete cascade,
  due_for date not null,
  sent_at timestamptz,
  status text not null default 'pending',
  unique(meter_id, due_for)
);

create index readings_industry_captured_idx on public.readings(industry_id, captured_at desc);
create index readings_plant_meter_captured_idx on public.readings(plant_id, meter_id, captured_at desc);
create index plants_industry_idx on public.plants(industry_id);
create index profiles_industry_idx on public.profiles(industry_id);
create index audit_logs_reading_created_idx on public.audit_logs(reading_id, created_at desc);

-- Enable row-level security on tenant data.
alter table public.industries enable row level security;
alter table public.profiles enable row level security;
alter table public.plants enable row level security;
alter table public.meters enable row level security;
alter table public.readings enable row level security;
alter table public.audit_logs enable row level security;
alter table public.download_permissions enable row level security;
alter table public.alert_rules enable row level security;
alter table public.alert_events enable row level security;

-- Helper functions use the authenticated user's profile.
create or replace function public.current_industry_id()
returns uuid language sql stable security definer set search_path = public
as $$ select industry_id from public.profiles where id = auth.uid() $$;

create or replace function public.current_app_role()
returns public.app_role language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

-- Profiles: users can read their own profile; super admins can read all.
create policy "profile self or super admin read" on public.profiles for select
using (id = auth.uid() or public.current_app_role() = 'super_admin');

-- Industry tenant isolation.
create policy "industry own or super admin" on public.industries for select
using (id = public.current_industry_id() or public.current_app_role() = 'super_admin');

create policy "plants tenant read" on public.plants for select
using (industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin');
create policy "meters tenant read" on public.meters for select
using (exists (select 1 from public.plants p where p.id = plant_id and
  (p.industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin')));

create policy "readings tenant read" on public.readings for select
using (industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin');
create policy "operators insert own tenant readings" on public.readings for insert
with check (industry_id = public.current_industry_id() and operator_id = auth.uid());

create policy "audit tenant read" on public.audit_logs for select
using (industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin');

create policy "download permission tenant read" on public.download_permissions for select
using (industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin');

create policy "alert rules tenant read" on public.alert_rules for select
using (exists (select 1 from public.plants p where p.id = plant_id and
  (p.industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin')));
create policy "alert events tenant read" on public.alert_events for select
using (industry_id = public.current_industry_id() or public.current_app_role() = 'super_admin');

-- Important:
-- 1) Do not expose the Supabase service_role key in browser code.
-- 2) Provision users and assign roles only through a trusted server-side admin workflow.
-- 3) Add narrowly scoped UPDATE/INSERT policies for admin corrections and audit logging
--    after implementing server-side authorization. Never allow clients to edit audit_logs.
-- 4) Create a private Storage bucket named "reading-evidence" and restrict paths by industry.
