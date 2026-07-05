# 노션 데이터 이관 + 업무·프로젝트 모듈 설계

> v1.0 · 2026-07-05 · 사용자 승인된 4개 결정 반영

## 1. 목적

더미 데이터를 전부 삭제하고 노션의 실제 운영 데이터를 이관한다.
노션 구조 진단에 따라 두 모듈(업무관리, 프로젝트)을 신설한다.

## 2. 사용자 승인 결정

1. Daily Work Report 132건 → **업무관리 모듈 신설** (work_items 테이블, tasks 테이블 폐기)
2. 프로젝트 13건 → **프로젝트 모듈 신설** (projects 테이블, 경영관리·전략>프로젝트)
3. 리스크: 더미 삭제 후 **P1·지연 프로젝트에서 3건 생성** (난사덴소 원가검증 지연·량한펑 분쟁·불산 경영정상화)
4. KPI: 더미 삭제, **빈 상태 유지** (대시보드에 "데이터 없음" 표시, 추후 입력)
5. 결재: 더미(테스트 포함) 전부 삭제, 빈 상태로 새 출발

## 3. 원본 데이터

`supabase/migration-data/` 에 노션 추출본 보존:
- `work_items_batch1~3.json` (132건, Daily Work Report DB)
- `projects.json` (13건, 프로젝트 DB)

## 4. 데이터 매핑 규칙

### work_items (신규 테이블)

| 노션 | 시스템 | 규칙 |
|---|---|---|
| 업무타이틀 | title | 그대로 |
| 상세내용 | detail | 그대로 (null 허용) |
| Tag | tag | 그대로 (null 허용, 자유 텍스트) |
| 대상사업부(multi) | business_unit_code + related_units | 1개→매핑(SEOAM→SEOAM, SUZUKI SEIKI JP→SSJM, SUZUKI SEIKI CN FA→SSCF, SUZUKI SEIKI CN MD→SSCM, SUZUTOYO→STCF), 2개 이상 또는 null→'전사' + related_units에 원본 배열 JSON 보존 |
| 업무배분(행동주체) | assigned_to | 배열을 ", "로 join한 텍스트 |
| 진행&보고상태 | status + progress_owner | 대기(홀딩)→hold, 대기(시작전)→waiting, 진행중(본사)→in_progress+'본사', 진행중(해외법인-일본)→in_progress+'일본', 진행중(해외법인-불산)→in_progress+'불산', 진행중(해외법인-상해)→in_progress+'상해', 진행중(실장검토대기)→review_pending, 진행중(보고대기)→report_pending, 종결(보고완료)→closed |
| 요청일/완료예정일 | requested_at / due_date | 그대로 |
| url / createdTime | notion_url / created_at | 그대로 |

### projects (신규 테이블)

| 노션 | 시스템 | 규칙 |
|---|---|---|
| 프로젝트명/담당/비고 | name/owner/note | 그대로 |
| 법인 | corporation_code | 한국 본사→KR, 일본 스즈키세이키→JP, 중국 불산→CN, 공통→ALL |
| 분류 | category | 그대로 (노무·인사 등 6종) |
| 우선순위 | priority | P1-긴급→P1 … P4-낮음→P4 |
| 상태 | status | 대기→waiting, 진행중→active, 지연→delayed, 완료→done, 보류→hold |
| PRD/PLAN 발전가치 | plan_value | 높음→high, 중간→mid, 낮음→low |
| 목표기한 | due_date | 현재 전부 null (이관 후 시스템에서 입력 권장) |

### risks (초기 3건 생성)

1. "난사덴소 프로젝트 원가 검증 지연" — high, SSCF, note: 200만 위안 규모, 요청 자료 회신 지연 중
2. "량한펑 노동계약 분쟁" — high, SSCF, note: 협상적 합의해지 방향, 서면 지시·증거보전 원칙
3. "불산법인 실적 부진 — 경영정상화 필요" — high, SSCF, note: 매출·수주·원가·손익개선 계획 진행 중

### 삭제

`delete from approvals; delete from risks; delete from kpi_snapshots; drop table tasks;`

## 5. 화면 설계

- **업무관리 (/work)** — 사이드바 홈 그룹, 결재함 아래. 탭: 진행 중(in_progress) / 검토·보고 대기(review_pending+report_pending) / 대기(hold+waiting) / 종결(closed). 법인 스위처 필터 적용(사업부+'전사'). 표: 상태, 제목(아래 줄에 상세내용 요약), 태그, 사업부, 진행 주체, 담당, 기한. 입력 기능 없음(읽기 전용, 이번 단계).
- **프로젝트 (/projects)** — 사이드바 경영 그룹 첫 항목(구현), 나머지 경영 항목은 준비 중 유지. 표: 우선순위, 프로젝트명(아래 줄 비고), 법인, 분류, 상태, 담당. corp 필터: corporation_code = corp 또는 'ALL'(공통).
- **대시보드 개편** — ① '오늘 할 일·알림' 위젯 → '기한 임박 업무'(미종결 work_items, due_date 오름차순 5건) ② 신규 '실장 검토·보고 대기' 위젯(review_pending+report_pending 건수 + 최근 5건, /work 링크) ③ KPI 데이터 없을 때 "KPI 수치가 아직 없습니다 — 월별 실적 입력 후 표시됩니다" 빈 상태 ④ 결재 대기 위젯 빈 상태 문구 "대기 중인 결재가 없습니다".

## 6. 상태 라벨 (한국어 표시)

- work: hold 대기(홀딩) / waiting 대기 / in_progress 진행중 / review_pending 실장 검토 대기 / report_pending 보고 대기 / closed 종결
- project: waiting 대기 / active 진행중 / delayed 지연 / done 완료 / hold 보류
- priority: P1 긴급 / P2 높음 / P3 보통 / P4 낮음

## 7. 검증

- 변환 스크립트 산출 SQL의 건수 = 132(work_items), 13(projects), 3(risks)
- 이관 후 화면 검증: /work 탭별 건수(진행 34, 검토·보고 31, 대기 6, 종결 61), /projects 13건, 대시보드 위젯, 법인 필터
- 기존 vitest 8개 회귀 + 신규 상태 상수 테스트
