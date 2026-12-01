-- ============================================================
-- KisanSethu — Supabase Database Schema
-- Project: https://hnqbofbvehrtiqjjhkvj.supabase.co
-- Run this in: Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─────────────────────────────────
-- PROFILES  (farmers & admins)
-- ─────────────────────────────────
create table if not exists public.profiles (
  id            text primary key,
  name          text not null,
  name_te       text,
  role          text not null default 'farmer'  check (role in ('farmer','admin')),
  mobile        text not null unique,
  email         text,
  state         text not null default 'Andhra Pradesh',
  district      text,
  village       text,
  language      text not null default 'te'  check (language in ('te','en')),
  preferred_mode text not null default 'simple' check (preferred_mode in ('simple','standard','voice')),
  avatar_url    text,
  pin           text,
  created_at    timestamptz default now()
);

-- ─────────────────────────────────
-- FARMS
-- ─────────────────────────────────
create table if not exists public.farms (
  id                   text primary key,
  user_id              text not null references public.profiles(id) on delete cascade,
  name                 text not null,
  name_te              text,
  village              text,
  district             text,
  total_area           numeric(8,2) default 0,
  soil_type            text,
  soil_type_te         text,
  irrigation_source    text,
  irrigation_source_te text,
  image_url            text,
  created_at           timestamptz default now()
);

create index if not exists farms_user_id_idx on public.farms(user_id);

-- ─────────────────────────────────
-- CROPS
-- ─────────────────────────────────
create table if not exists public.crops (
  id                       text primary key,
  farm_id                  text not null references public.farms(id) on delete cascade,
  crop_type                text not null,
  name                     text not null,
  name_te                  text,
  variety                  text,
  cultivation_area         numeric(8,2) default 0,
  sowing_date              date,
  expected_harvest_date    date,
  stage                    text not null default 'sowing'
                             check (stage in ('land_prep','sowing','growing','flowering','harvesting','sold')),
  stage_progress           integer default 25,
  image_url                text,
  expected_yield_quintals  numeric(10,2) default 0,
  actual_harvest_quintals  numeric(10,2),
  status                   text not null default 'active'
                             check (status in ('active','harvested','completed')),
  created_at               timestamptz default now()
);

create index if not exists crops_farm_id_idx on public.crops(farm_id);

-- ─────────────────────────────────
-- EXPENSES
-- ─────────────────────────────────
create table if not exists public.expenses (
  id        text primary key,
  farm_id   text not null references public.farms(id) on delete cascade,
  crop_id   text references public.crops(id) on delete set null,
  category  text not null default 'other'
              check (category in ('seeds','fertilizer','pesticides','labour','irrigation','machinery','storage','transport','other')),
  title     text not null,
  title_te  text,
  amount    numeric(12,2) not null default 0,
  date      date not null,
  notes     text,
  created_at timestamptz default now()
);

create index if not exists expenses_farm_id_idx on public.expenses(farm_id);

-- ─────────────────────────────────
-- SALES
-- ─────────────────────────────────
create table if not exists public.sales (
  id                 text primary key,
  crop_id            text not null references public.crops(id) on delete cascade,
  crop_name          text,
  crop_name_te       text,
  quantity_quintals  numeric(10,2) default 0,
  price_per_quintal  numeric(10,2) default 0,
  total_amount       numeric(14,2) default 0,
  buyer              text,
  market             text,
  sale_date          date not null,
  notes              text,
  created_at         timestamptz default now()
);

create index if not exists sales_crop_id_idx on public.sales(crop_id);

-- ─────────────────────────────────
-- ANNOUNCEMENTS
-- ─────────────────────────────────
create table if not exists public.announcements (
  id         text primary key,
  title      text not null,
  title_te   text,
  content    text not null,
  content_te text,
  date       date not null,
  author     text,
  severity   text not null default 'normal' check (severity in ('normal','urgent')),
  active     boolean not null default true,
  created_at timestamptz default now()
);

-- ─────────────────────────────────
-- AUDIT LOGS
-- ─────────────────────────────────
create table if not exists public.audit_logs (
  id         text primary key,
  timestamp  text not null,
  "user"     text not null,
  action     text not null,
  status     text not null default 'SUCCESS' check (status in ('SUCCESS','WARNING','ERROR')),
  details    text,
  created_at timestamptz default now()
);

-- ─────────────────────────────────
-- MANDI PRICE HISTORY (For real seasonal trend ranges)
-- ─────────────────────────────────
create table if not exists public.mandi_price_history (
  id            text primary key,
  commodity     text not null,
  crop_type     text not null,
  district      text not null,
  market        text not null,
  arrival_date  date not null,
  min_price     numeric(10,2),
  max_price     numeric(10,2),
  modal_price   numeric(10,2) not null,
  source        text not null default 'AGMARKNET',
  created_at    timestamptz default now()
);

create index if not exists mandi_history_crop_date_idx on public.mandi_price_history(crop_type, arrival_date);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) — STRICT PER-USER & ROLE ISOLATION
-- No visitor holding the public anon key can read or mutate
-- another farmer's private profile, farm, expense, or sale data.
-- ============================================================

alter table public.profiles            enable row level security;
alter table public.farms               enable row level security;
alter table public.crops               enable row level security;
alter table public.expenses            enable row level security;
alter table public.sales               enable row level security;
alter table public.announcements       enable row level security;
alter table public.audit_logs          enable row level security;
alter table public.mandi_price_history enable row level security;

-- Helper check for Admin role from JWT or profile
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()::text and role = 'admin'
  );
$$ language sql security definer;

-- 1. PROFILES: Farmers see/edit ONLY their own profile; Admins can view all
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid()::text = id or public.is_admin());

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid()::text = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid()::text = id)
  with check (auth.uid()::text = id);

-- 2. FARMS: Owned by farmer (user_id = auth.uid())
create policy "farms_owner_all"
  on public.farms for all
  using (user_id = auth.uid()::text or public.is_admin())
  with check (user_id = auth.uid()::text);

-- 3. CROPS: Linked to farms owned by the farmer
create policy "crops_owner_all"
  on public.crops for all
  using (
    exists (
      select 1 from public.farms f
      where f.id = crops.farm_id and (f.user_id = auth.uid()::text or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.farms f
      where f.id = crops.farm_id and f.user_id = auth.uid()::text
    )
  );

-- 4. EXPENSES: Linked to farms owned by the farmer
create policy "expenses_owner_all"
  on public.expenses for all
  using (
    exists (
      select 1 from public.farms f
      where f.id = expenses.farm_id and (f.user_id = auth.uid()::text or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.farms f
      where f.id = expenses.farm_id and f.user_id = auth.uid()::text
    )
  );

-- 5. SALES: Linked to crops on farms owned by the farmer
create policy "sales_owner_all"
  on public.sales for all
  using (
    exists (
      select 1 from public.crops c
      join public.farms f on f.id = c.farm_id
      where c.id = sales.crop_id and (f.user_id = auth.uid()::text or public.is_admin())
    )
  )
  with check (
    exists (
      select 1 from public.crops c
      join public.farms f on f.id = c.farm_id
      where c.id = sales.crop_id and f.user_id = auth.uid()::text
    )
  );

-- 6. ANNOUNCEMENTS & MANDI HISTORY: Public read, Admin write only
create policy "announcements_public_read"
  on public.announcements for select
  using (active = true or public.is_admin());

create policy "announcements_admin_write"
  on public.announcements for insert
  with check (public.is_admin());

create policy "mandi_history_public_read"
  on public.mandi_price_history for select
  using (true);

create policy "mandi_history_service_write"
  on public.mandi_price_history for insert
  with check (public.is_admin());

-- 7. AUDIT LOGS: Admin read only
create policy "audit_logs_admin_only"
  on public.audit_logs for select
  using (public.is_admin());

-- ============================================================
-- SEED DATA  (Demo profiles, same as mockData.ts)
-- ============================================================

insert into public.profiles (id, name, name_te, role, mobile, email, state, district, village, language, preferred_mode, avatar_url, pin)
values
  ('farmer-1', 'Ramayya Naidu',        'రామయ్య నాయుడు',           'farmer', '9848022334', 'ramayya.farmer@kisansethu.in', 'Andhra Pradesh', 'Guntur',  'Tenali Rural', 'te', 'simple',   '', '1234'),
  ('farmer-2', 'Lakshmi Devi',         'లక్ష్మీ దేవి',              'farmer', '9440155667', null,                            'Andhra Pradesh', 'Kurnool', 'Adoni Road',   'te', 'standard', '', '1234'),
  ('admin-1',  'Dr. K. Venkata Ramana','డా. కె. వెంకటరమణ (వ్యవసాయ శాఖ)', 'admin', '9999900000', 'commissioner@agri.ap.gov.in', 'Andhra Pradesh', 'Guntur',  'Guntur HQ',    'en', 'standard', '', '1234')
on conflict (id) do nothing;

insert into public.farms (id, user_id, name, name_te, village, district, total_area, soil_type, soil_type_te, irrigation_source, irrigation_source_te, image_url)
values
  ('farm-1', 'farmer-1', 'North Canal Farm', 'ఉత్తర కాలువ పొలం', 'Tenali Rural', 'Guntur', 5.5, 'Black Cotton Soil', 'నల్లరేగడి నేల', 'Krishna Canal & Borewell', 'కృష్ణా కాలువ & బోరు బావి', 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'),
  ('farm-2', 'farmer-1', 'East Borewell Plot', 'తూర్పు బోరు చేను', 'Nandivelugu', 'Guntur', 2.5, 'Red Sandy Loam', 'ఎర్ర నేల', 'Borewell', 'బోరు బావి', 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=800&q=80'),
  ('farm-3', 'farmer-2', 'Kurnool Rain-fed Field', 'కర్నూలు వర్షాధారం పొలం', 'Adoni Road', 'Kurnool', 7.0, 'Red Laterite', 'ఎర్ర నేల', 'Rain-fed', 'వర్షాధారం', 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80')
on conflict (id) do nothing;

