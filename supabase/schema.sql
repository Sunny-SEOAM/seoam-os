-- SEOAM OS MVP 스키마 v1.0
create table corporations (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name_ko text not null,
  name_en text not null,
  sort_order int not null default 0
);

create table business_units (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  corporation_code text references corporations(code)
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'ceo' check (role in ('ceo','admin','staff'))
);

create table approvals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type text not null check (type in ('expense','contract','hr','etc')),
  content text not null,
  business_unit_code text not null,
  amount numeric,
  currency text not null default 'KRW',
  status text not null default 'pending'
    check (status in ('pending','approved','rejected')),
  requester_id uuid not null references profiles(id),
  decided_by uuid references profiles(id),
  decision_comment text,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table kpi_snapshots (
  id uuid primary key default gen_random_uuid(),
  corporation_code text not null references corporations(code),
  metric text not null check (metric in ('revenue','orders','op_profit')),
  period text not null,
  value numeric not null,
  unit text not null default '백만원',
  unique (corporation_code, metric, period)
);

create table risks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  level text not null check (level in ('high','mid','low')),
  business_unit_code text not null,
  status text not null default 'open' check (status in ('open','closed')),
  note text,
  created_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  business_unit_code text not null,
  due_date date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- RLS: 인증된 사용자 전체 허용 (단일 사용자 단계)
alter table corporations enable row level security;
alter table business_units enable row level security;
alter table profiles enable row level security;
alter table approvals enable row level security;
alter table kpi_snapshots enable row level security;
alter table risks enable row level security;
alter table tasks enable row level security;

create policy auth_all_corporations on corporations for all to authenticated using (true) with check (true);
create policy auth_all_business_units on business_units for all to authenticated using (true) with check (true);
create policy auth_all_profiles on profiles for all to authenticated using (true) with check (true);
create policy auth_all_approvals on approvals for all to authenticated using (true) with check (true);
create policy auth_all_kpi on kpi_snapshots for all to authenticated using (true) with check (true);
create policy auth_all_risks on risks for all to authenticated using (true) with check (true);
create policy auth_all_tasks on tasks for all to authenticated using (true) with check (true);
