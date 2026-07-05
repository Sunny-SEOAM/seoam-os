# SEOAM OS

SEOAM 3개 법인(한국·일본·중국) 통합 관제탑 — 경영 대시보드 · 결재함 MVP.

## 실행 방법

1. `npm install`
2. `.env.local`에 Supabase URL·anon key 설정 (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
3. `npm run dev` → http://localhost:3000

## DB 초기화

Supabase SQL Editor에서 `supabase/schema.sql` → `supabase/seed.sql` 순서로 실행.
(seed의 이메일을 본인 계정으로 교체)

## 명령어

- `npm run dev` — 개발 서버
- `npm test` — 단위 테스트 (결재 규칙·법인 필터)
- `npm run build` — 프로덕션 빌드
- `node scripts/check-db.mjs` — DB 연결 확인

## 문서

- 설계: `docs/superpowers/specs/2026-07-05-seoam-os-mvp-design.md`
- 구현 계획: `docs/superpowers/plans/2026-07-05-seoam-os-mvp.md`

## 배포 전 체크리스트 (Vercel)

- [ ] ① Supabase Authentication 설정에서 신규 가입(Sign-ups) 비활성화 — 현재 RLS가 "인증된 사용자 전체 허용"이라 외부 가입자가 생기면 전체 데이터 접근 가능
- [ ] ② `npm run build; npm start`로 프로덕션 빌드에서 로그인→상신→승인 흐름 1회 점검
- [ ] ③ Vercel 환경 변수 2개 등록 (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
- [ ] ④ GitHub 저장소는 Private 권장 (시드에 사내 데이터·이력 포함)
- [ ] ⑤ 실무자 계정 도입 시 RLS 정책을 역할 기반으로 교체
