-- ============================================================================
-- Manifest TMS — schema
-- Run this once in the Supabase SQL editor (or `supabase db push`).
--
-- ⚠️  SECURITY NOTE
-- This prototype ships with permissive demo policies so the app works without
-- auth. Before using it with real customer data:
--   1. add Supabase Auth,
--   2. add a `company_id` column to every table,
--   3. replace each policy below with one scoped to the signed-in user's
--      company, e.g. `using (company_id = auth.uid()::uuid)`.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------

create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  contact     text default '',
  email       text default '',
  phone       text default '',
  city        text default '',
  created_at  timestamptz not null default now()
);

create table if not exists public.drivers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text default '',
  license     text default '',
  status      text not null default 'available'
              check (status in ('available', 'on_trip', 'off_duty')),
  created_at  timestamptz not null default now()
);

create table if not exists public.vehicles (
  id           uuid primary key default gen_random_uuid(),
  plate        text not null,
  kind         text default '',
  capacity_kg  integer not null default 0 check (capacity_kg >= 0),
  status       text not null default 'available'
               check (status in ('available', 'in_use', 'service')),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Shipments
-- ---------------------------------------------------------------------------

create table if not exists public.shipments (
  id            uuid primary key default gen_random_uuid(),
  ref           text not null unique,
  customer_id   uuid not null references public.customers(id) on delete restrict,
  driver_id     uuid references public.drivers(id) on delete set null,
  vehicle_id    uuid references public.vehicles(id) on delete set null,
  origin        text not null,
  destination   text not null,
  pickup_date   date not null,
  delivery_due  date not null,
  delivered_at  timestamptz,
  status        text not null default 'booked'
                check (status in ('booked', 'picked_up', 'in_transit', 'customs', 'delivered', 'cancelled')),
  cargo         text not null default '',
  weight_kg     numeric(10, 0) not null default 0 check (weight_kg >= 0),
  price         numeric(12, 2) not null default 0 check (price >= 0),
  notes         text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint delivery_after_pickup check (delivery_due >= pickup_date)
);

create index if not exists shipments_status_idx    on public.shipments (status);
create index if not exists shipments_customer_idx  on public.shipments (customer_id);
create index if not exists shipments_due_idx       on public.shipments (delivery_due);
create index if not exists shipments_driver_idx    on public.shipments (driver_id);

-- ---------------------------------------------------------------------------
-- Event log (append-only history per shipment)
-- ---------------------------------------------------------------------------

create table if not exists public.shipment_events (
  id           uuid primary key default gen_random_uuid(),
  shipment_id  uuid not null references public.shipments(id) on delete cascade,
  at           timestamptz not null default now(),
  status       text check (status in ('booked', 'picked_up', 'in_transit', 'customs', 'delivered', 'cancelled')),
  title        text not null,
  note         text not null default ''
);

create index if not exists shipment_events_shipment_idx on public.shipment_events (shipment_id, at desc);

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shipments_touch_updated_at on public.shipments;
create trigger shipments_touch_updated_at
  before update on public.shipments
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security (demo policies — see the warning at the top)
-- ---------------------------------------------------------------------------

alter table public.customers       enable row level security;
alter table public.drivers         enable row level security;
alter table public.vehicles        enable row level security;
alter table public.shipments       enable row level security;
alter table public.shipment_events enable row level security;

drop policy if exists "demo access" on public.customers;
create policy "demo access" on public.customers
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo access" on public.drivers;
create policy "demo access" on public.drivers
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo access" on public.vehicles;
create policy "demo access" on public.vehicles
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo access" on public.shipments;
create policy "demo access" on public.shipments
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "demo access" on public.shipment_events;
create policy "demo access" on public.shipment_events
  for all to anon, authenticated using (true) with check (true);
