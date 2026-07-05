# SEOAM OS — MVP 설계 문서

> 버전 v1.0 · 작성 2026-07-05
> 상위 IA 기준 문서: `ERP System Design/base.md` (OneDrive) · 명칭 규칙: `ERP System Design/CLAUDE.md`

## 1. 목적

SEOAM 3개 법인(한국 본사 · 일본 스즈키세이키 · 중국 불산)을 아우르는 본사(대표이사) 관점의
통합 관제탑 시스템. 관제탑의 역할은 **읽기 · 감독 · 승인**이다. 이번 MVP는 로컬에서 실행하며,
이후 GitHub 버전 관리와 Vercel 배포를 전제로 구조를 잡는다.

## 2. MVP 범위

**포함:**
- 앱 뼈대: 사이드바(전체 메뉴) + 상단 법인 스위처 + 상단바(날짜·사용자)
- 로그인 (Supabase Auth, 이메일+비밀번호, 대표이사 계정 1개)
- 경영 대시보드: 전사 종합 현황, 법인별 비교, KPI 카드, 리스크 모니터, 오늘 할 일·알림
- 결재함: 대기/상신/완료 탭, 결재 상신 등록, 승인·반려 처리, 사이드바 대기 건수 배지
- 미구현 메뉴는 사이드바에 표시하되 "준비 중" 페이지로 연결

**제외 (이후 트랙):**
- 거버넌스·법무, 보고·리포팅, 사업운영, 재무·인사 등 나머지 모듈의 실제 기능
- 실무자 입력 페이지, 역할별 권한 세분화
- KPI·리스크·할 일의 관리 화면 (MVP에서는 시드 데이터)
- GitHub 원격 저장소 연결, Vercel 배포

## 3. 기술 구성

| 항목 | 선택 | 비고 |
|---|---|---|
| 프레임워크 | Next.js (App Router) + TypeScript | Vercel 배포에 최적 |
| 스타일 | Tailwind CSS | 다크 테마 고정 |
| DB / 인증 | Supabase (PostgreSQL + Auth) | 무료 플랜, 처음부터 클라우드 연동 |
| 프로젝트 위치 | `C:\Users\SEOAM\Projects\seoam-os` | OneDrive 밖 (동기화 충돌 방지) |
| 실행 | `npm run dev` → `localhost:3000` | |

**디자인 기준** — 기존 프로토타입(`SEOAM OS.dc.html`) 이식:
- 배경 `#0b0e14`, 패널 `#0d111a`/`#11151f`, 텍스트 `#e6e9f0`, 보조 `#8b93a7`
- 포인트 민트 `#3fd8c2`, 경고 적색 `#e5606b`, 정상 녹색 `#55c07f`
- 폰트: IBM Plex Sans KR (본문), IBM Plex Mono (숫자·코드)
- 사이드바 232px 고정, 상단바 56px

## 4. 명칭 규칙 (CLAUDE.md 준수)

- 법인 단위 표시(스위처·타이틀): 전사 통합 · 한국법인 · 일본법인 · 중국법인
- 영어 명칭은 부제·법인 개요에 병기: SEOAM KOREA, SUZUKI SEIKI JAPAN, SUZUKI SEIKI CHINA, SUZUTOYO CHINA
- 항목 단위 태그(결재·리스크·할 일): 사업부 약칭 SEOAM · SSJM · SSCF · SSCM · STCF, 전사 항목은 "전사"

## 5. 화면 설계

### 5.1 공통 레이아웃
- 좌측 사이드바: base.md의 전체 메뉴 구조(홈/경영/사업운영/지원/공통/시스템 그룹) 표시.
  결재함 항목에 대기 건수 배지. 미구현 메뉴는 클릭 시 "준비 중" 페이지.
- 상단바: 법인 스위처(전사 통합/한국법인/일본법인/중국법인) + 날짜·시각 + 사용자 표시.
- 법인 스위처 선택은 URL 쿼리(`?corp=`)로 유지되어 대시보드·결재함 데이터가 필터링된다.

### 5.2 로그인 (`/login`)
- 이메일 + 비밀번호. 실패 시 한국어 오류 메시지.
- 미로그인 상태로 다른 화면 접근 시 `/login`으로 리다이렉트 (미들웨어).
- 회원가입 화면은 없음 — 계정은 Supabase 콘솔에서 생성.

### 5.3 경영 대시보드 (`/`)
- **KPI 카드 행**: 매출·수주·영업이익 등 핵심 지표 (선택 법인 기준, `kpi_snapshots` 집계)
- **법인별 비교**: 3개 법인 핵심 지표 비교 표/바 (전사 통합 관점에서 표시)
- **리스크 모니터**: `risks` 중 진행 중 항목, 등급(높음/중간/낮음) 색상 + 사업부 태그
- **결재 대기 위젯**: 대기 결재 건수 + 최근 대기 건 목록 → 결재함 링크
- **오늘 할 일·알림**: `tasks` 목록, 사업부 태그 표시

### 5.4 결재함 (`/approvals`)
- 탭: **대기 결재** / **내가 상신한 건** / **완료·이력**
- 목록: 유형, 제목, 사업부 태그, 금액, 상신자, 상신일, 상태
- **상신 등록**: 제목(필수), 유형(지출/계약/인사/기타), 사업부 태그(필수), 금액(선택), 내용(필수)
  → "대기" 상태로 생성
- **상세/처리**: 건 클릭 → 상세 표시 → [승인] 또는 [반려]. 반려 시 의견 필수, 승인 시 의견 선택.
  처리 시각·처리자·의견 기록 후 완료·이력으로 이동.
- 상태 규칙: `대기 → 승인` 또는 `대기 → 반려`만 허용. 처리된 건은 변경 불가.

## 6. 데이터 설계 (Supabase)

```
corporations      법인 마스터
  id, code(KR/JP/CN), name_ko(한국법인…), name_en(SEOAM KOREA…), sort_order

business_units    사업부 마스터
  id, code(SEOAM/SSJM/SSCF/SSCM/STCF), name(SEOAM 한국본사…),
  corporation_id → corporations

profiles          사용자 (auth.users 1:1)
  id → auth.users, name, role('ceo'|'admin'|'staff')

approvals         결재
  id, title, type('expense'|'contract'|'hr'|'etc'), content,
  business_unit_code(SEOAM…|'ALL'), amount(nullable), currency('KRW' 기본),
  status('pending'|'approved'|'rejected'),
  requester_id → profiles, decided_by → profiles(nullable),
  decision_comment(nullable, 반려 시 필수 — 앱에서 검증),
  created_at, decided_at(nullable)

kpi_snapshots     KPI 수치 (시드)
  id, corporation_code, metric('revenue'|'orders'|'op_profit'), period(YYYY-MM),
  value, unit

risks             리스크 (시드)
  id, title, level('high'|'mid'|'low'), business_unit_code,
  status('open'|'closed'), note, created_at

tasks             오늘 할 일·알림 (시드)
  id, title, business_unit_code, due_date, done(boolean), created_at
```

- **RLS**: 모든 테이블에 활성화. 정책은 "인증된 사용자 전체 읽기/쓰기" (단일 사용자 단계).
  역할별 세분화는 실무자 페이지 트랙에서 정책만 교체.
- **시드 데이터**: 법인 3건, 사업부 5건, KPI 3법인×3지표×3개월, 리스크 6건 내외,
  할 일 5건 내외, 결재 샘플(대기 3·승인 2·반려 1) — SQL 시드 스크립트로 제공.
- 스키마·시드는 `supabase/` 폴더에 SQL 파일로 저장해 버전 관리.

## 7. 오류 처리

- Supabase 요청 실패 시: 화면 상단 인라인 경고("데이터를 불러오지 못했습니다 — 연결을 확인해 주세요")
  + 재시도 버튼. 무한 로딩 스피너 금지.
- 로그인 실패: "이메일 또는 비밀번호가 올바르지 않습니다."
- 결재 처리 충돌(이미 처리된 건을 다시 처리): 서버에서 상태 확인 후 거부, 안내 메시지 표시.
- 폼 검증: 필수 필드 누락·반려 의견 누락 시 제출 차단 + 필드별 메시지.

## 8. 테스트 / 검증

- 결재 상태 전이 로직(대기→승인/반려, 재처리 금지, 반려 의견 필수)은 단위 테스트 작성 (Vitest).
- 완성 후 실제 흐름 검증: 로그인 → 대시보드 확인 → 법인 스위처 필터 → 상신 → 승인/반려 →
  이력·배지·위젯 갱신 확인.

## 9. 이후 로드맵 (이번 범위 아님)

1. 거버넌스·법무 모듈 (인감관리·계약서고·법인 감독)
2. 보고·리포팅 자동화
3. KPI·리스크 관리 화면 (시드 → 실데이터 입력)
4. 실무자 입력 페이지 + 역할별 권한(RLS 정책 교체)
5. GitHub 원격 저장소 → Vercel 배포
