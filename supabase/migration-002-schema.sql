-- migration-002: 업무관리·프로젝트 모듈 + 더미 데이터 정리 (2026-07-05)
-- ⚠️ 일회성 마이그레이션 — 이미 라이브 DB에 적용됨 (2026-07-05). 재실행 금지.
-- (재실행 시 create table에서 실패하며, 트랜잭션으로 전체 롤백됨)
begin;
create table projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null check (status in ('waiting','active','delayed','done','hold')),
  corporation_code text not null check (corporation_code in ('KR','JP','CN','ALL')),
  category text not null,
  priority text not null check (priority in ('P1','P2','P3','P4')),
  owner text,
  note text,
  plan_value text check (plan_value in ('high','mid','low')),
  due_date date,
  notion_url text,
  created_at timestamptz not null default now()
);

create table work_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  detail text,
  tag text,
  business_unit_code text not null,
  related_units text,
  assigned_to text,
  status text not null check (status in ('hold','waiting','in_progress','review_pending','report_pending','closed')),
  progress_owner text,
  requested_at date,
  due_date date,
  notion_url text,
  created_at timestamptz not null default now()
);

alter table projects enable row level security;
alter table work_items enable row level security;
create policy auth_all_projects on projects for all to authenticated using (true) with check (true);
create policy auth_all_work_items on work_items for all to authenticated using (true) with check (true);

-- 더미 데이터 정리 (사용자 승인: 2026-07-05)
delete from approvals;
delete from risks;
delete from kpi_snapshots;
drop table tasks;
commit;
