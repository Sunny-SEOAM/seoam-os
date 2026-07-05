-- 주의: 초기 시드(이미 적용됨). 새 DB 구축 시 실행 순서: schema.sql → seed.sql → migration-002-schema.sql → migration-002-data.sql
-- 이 파일의 tasks 인서트는 migration-002에서 tasks 테이블이 제거되어 새 DB에서만 유효함.
-- 법인
insert into corporations (code, name_ko, name_en, sort_order) values
  ('KR', '한국법인', 'SEOAM KOREA', 1),
  ('JP', '일본법인', 'SUZUKI SEIKI JAPAN', 2),
  ('CN', '중국법인', 'SUZUKI SEIKI CHINA · SUZUTOYO CHINA', 3);

-- 사업부
insert into business_units (code, name, corporation_code) values
  ('SEOAM', 'SEOAM 한국본사', 'KR'),
  ('SSJM', 'SUZUKI SEIKI 일본MD', 'JP'),
  ('SSCF', 'SUZUKI SEIKI 중국FA', 'CN'),
  ('SSCM', 'SUZUKI SEIKI 중국MD', 'CN'),
  ('STCF', 'SUZUTOYO 중국FA', 'CN');

-- 대표이사 프로필 (이 시드는 실제 운영 DB에 이미 적용됨 — 재실행 시 아래 이메일을 실제 관리자 계정으로 교체할 것)
insert into profiles (id, name, role)
select id, '대표이사', 'ceo' from auth.users where email = 'ceo@example.com'
on conflict (id) do nothing;

-- KPI (백만원, 2026-04 ~ 2026-06)
insert into kpi_snapshots (corporation_code, metric, period, value) values
  ('KR','revenue','2026-04',4120), ('KR','revenue','2026-05',4480), ('KR','revenue','2026-06',4820),
  ('KR','orders','2026-04',4350),  ('KR','orders','2026-05',4600),  ('KR','orders','2026-06',5010),
  ('KR','op_profit','2026-04',310),('KR','op_profit','2026-05',356),('KR','op_profit','2026-06',402),
  ('JP','revenue','2026-04',2210), ('JP','revenue','2026-05',2150), ('JP','revenue','2026-06',2340),
  ('JP','orders','2026-04',2050),  ('JP','orders','2026-05',2380),  ('JP','orders','2026-06',2290),
  ('JP','op_profit','2026-04',148),('JP','op_profit','2026-05',132),('JP','op_profit','2026-06',171),
  ('CN','revenue','2026-04',3050), ('CN','revenue','2026-05',3320), ('CN','revenue','2026-06',3180),
  ('CN','orders','2026-04',3400),  ('CN','orders','2026-05',3150),  ('CN','orders','2026-06',3520),
  ('CN','op_profit','2026-04',204),('CN','op_profit','2026-05',241),('CN','op_profit','2026-06',218);

-- 리스크
insert into risks (title, level, business_unit_code, status, note) values
  ('파피아오 발행 지연 — 세무 리스크', 'high', 'SSCF', 'open', '6월분 증빙 미수취 3건'),
  ('일본 MD 주요 고객 단가 인하 요구', 'high', 'SSJM', 'open', '7월 협상 예정'),
  ('불산 공장 설비 노후 — 정비 지연', 'mid', 'SSCM', 'open', '프레스 2호기'),
  ('환율 변동 노출 (엔저 지속)', 'mid', '전사', 'open', null),
  ('한국 본사 품질 클레임 1건 처리 중', 'low', 'SEOAM', 'open', null),
  ('중국 노무 규정 개정 대응 완료', 'low', 'STCF', 'closed', '6월 완료');

-- 오늘 할 일·알림
insert into tasks (title, business_unit_code, due_date, done) values
  ('일본법인 6월 월차 보고 검토', 'SSJM', '2026-07-06', false),
  ('중국 불산 출장 일정 확정', 'SSCF', '2026-07-08', false),
  ('전사 반기 경영회의 자료 준비', '전사', '2026-07-10', false),
  ('한국 본사 신규 수주 계약서 검토', 'SEOAM', '2026-07-07', false),
  ('SUZUTOYO 지분 관련 법무 검토', 'STCF', '2026-07-15', false);

-- 결재 샘플 (대기 3 · 승인 2 · 반려 1)
with me as (select id from profiles limit 1)
insert into approvals
  (title, type, content, business_unit_code, amount, status, requester_id, decided_by, decision_comment, decided_at)
select * from (values
  ('불산 공장 프레스 2호기 수리 견적', 'expense'::text, '노후 설비 긴급 정비. 견적서 첨부 예정.', 'SSCM', 38000000::numeric, 'pending', (select id from me), null::uuid, null::text, null::timestamptz),
  ('일본 MD 고객사 단가 계약 갱신', 'contract', '주요 고객 단가 인하 요구에 따른 갱신안.', 'SSJM', null, 'pending', (select id from me), null, null, null),
  ('중국FA 현지 채용 2명 승인 요청', 'hr', '생산 증설 대응 현장 인력 채용.', 'SSCF', null, 'pending', (select id from me), null, null, null),
  ('한국 본사 ERP 도입 1차 비용', 'expense', 'MVP 개발 및 인프라 비용.', 'SEOAM', 12000000, 'approved', (select id from me), (select id from me), '승인. 2차 비용은 별도 상신.', now() - interval '2 days'),
  ('전사 보안 규정 개정안', 'etc', '3개 법인 공통 보안 규정 v2.', '전사', null, 'approved', (select id from me), (select id from me), null, now() - interval '5 days'),
  ('일본 사무소 이전 검토 비용', 'expense', '이전 후보지 실사 비용.', 'SSJM', 4500000, 'rejected', (select id from me), (select id from me), '반려. 하반기 재검토.', now() - interval '1 day')
) as v;
