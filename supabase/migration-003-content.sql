-- migration-003: 노션 본문(content) 컬럼 추가 (2026-07-05)
-- ⚠️ 적용 후 재실행 시 오류로 안전하게 실패함 (컬럼 중복)
begin;
alter table work_items add column content text;
alter table projects add column content text;
commit;
