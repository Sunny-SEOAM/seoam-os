# SEOAM OS MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 3개 법인 통합 관제탑 SEOAM OS의 로컬 MVP — 로그인, 앱 셸(사이드바+법인 스위처), 경영 대시보드, 결재함(상신·승인·반려).

**Architecture:** Next.js App Router 서버 컴포넌트가 Supabase(PostgreSQL)에서 데이터를 읽고, 변경(상신·결재)은 서버 액션으로 처리한다. 인증은 Supabase Auth + `@supabase/ssr` 미들웨어 세션 갱신 패턴. 결재 상태 전이 규칙은 순수 함수(`lib/approvals.ts`)로 분리해 단위 테스트한다.

**Tech Stack:** Next.js (App Router, TypeScript, src dir), Tailwind CSS v4, @supabase/supabase-js + @supabase/ssr, Vitest.

## Global Constraints

- 프로젝트 루트: `C:\Users\SEOAM\Projects\seoam-os` (OneDrive 밖). 모든 경로는 이 루트 기준.
- 스펙: `docs/superpowers/specs/2026-07-05-seoam-os-mvp-design.md` — 충돌 시 스펙이 우선.
- **명칭 규칙 (CLAUDE.md):** 법인 표시는 `전사 통합 · 한국법인 · 일본법인 · 중국법인`, 영어명은 부제 병기(SEOAM KOREA, SUZUKI SEIKI JAPAN, SUZUKI SEIKI CHINA, SUZUTOYO CHINA), 항목 태그는 사업부 약칭 `SEOAM · SSJM · SSCF · SSCM · STCF · 전사`.
- **팔레트:** 배경 `#0b0e14`, 패널 `#0d111a`/`#11151f`, 선 `rgba(255,255,255,0.07)`, 본문 `#e6e9f0`, 보조 `#8b93a7`, 흐림 `#5c6478`, 민트 `#3fd8c2`, 적색 `#e5606b`, 녹색 `#55c07f`. 폰트 IBM Plex Sans KR / IBM Plex Mono.
- UI 문구는 모두 한국어. 오류 시 무한 로딩 금지 — 인라인 경고 + 재시도.
- 커밋 메시지 끝에 `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
- 셸은 PowerShell 기준 (`&&` 대신 `;` 사용).

---

### Task 1: Next.js 스캐폴드 + 다크 테마 기반

**Files:**
- Create: 프로젝트 스캐폴드 전체 (create-next-app)
- Modify: `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
- Delete: `public/*.svg` 기본 로고 사용 안 함 (남겨둬도 무방, 참조만 제거)

**Interfaces:**
- Produces: Tailwind 색 토큰 `bg-ink, bg-panel, bg-panel2, border-line, text-fg, text-muted, text-dim, text-mint, text-alert, text-ok`, 폰트 클래스 `font-sans`(Plex Sans KR)·`font-mono`(Plex Mono). 이후 모든 태스크가 이 토큰을 사용.

- [ ] **Step 1: 스캐폴드 생성** (`docs/`가 있으면 create-next-app이 거부하므로 임시 이동)

```powershell
Set-Location C:\Users\SEOAM\Projects\seoam-os
Move-Item docs ..\seoam-docs-tmp
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm --yes
Move-Item ..\seoam-docs-tmp docs
```

Expected: `package.json`, `src/app/` 생성. 실패 시 폴더에 남은 파일 확인.

- [ ] **Step 2: 의존성 설치**

```powershell
npm install @supabase/supabase-js @supabase/ssr
npm install -D vitest
```

- [ ] **Step 3: `package.json`의 scripts에 test 추가**

```json
"test": "vitest run"
```

- [ ] **Step 4: `src/app/globals.css` 전체 교체**

```css
@import "tailwindcss";

@theme {
  --color-ink: #0b0e14;
  --color-panel: #0d111a;
  --color-panel2: #11151f;
  --color-line: rgb(255 255 255 / 0.07);
  --color-fg: #e6e9f0;
  --color-muted: #8b93a7;
  --color-dim: #5c6478;
  --color-mint: #3fd8c2;
  --color-alert: #e5606b;
  --color-ok: #55c07f;
  --font-sans: var(--font-plex-sans), sans-serif;
  --font-mono: var(--font-plex-mono), monospace;
}

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-thumb { background: #252c3b; border-radius: 6px; border: 2px solid #0b0e14; }
::-webkit-scrollbar-track { background: transparent; }

@keyframes pulse-dot { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
```

- [ ] **Step 5: `src/app/layout.tsx` 전체 교체**

```tsx
import type { Metadata } from "next";
import { IBM_Plex_Sans_KR, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-plex-sans",
});
const plexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "SEOAM OS",
  description: "본사 통합 관제탑",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body
        className={`${plexSans.variable} ${plexMono.variable} bg-ink font-sans text-sm text-fg antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 6: `src/app/page.tsx` 전체 교체 (임시 스텁 — Task 5에서 이동)**

```tsx
export default function Home() {
  return <main className="p-8 text-fg">SEOAM OS 준비 중</main>;
}
```

- [ ] **Step 7: 실행 확인**

Run: `npm run dev` 후 브라우저에서 `http://localhost:3000`
Expected: 어두운 배경(#0b0e14)에 "SEOAM OS 준비 중" 표시. 확인 후 서버 중지(Ctrl+C).

- [ ] **Step 8: Commit**

```powershell
git add -A
git commit -m "feat: Next.js 스캐폴드 + SEOAM 다크 테마 기반"
```

---

### Task 2: Supabase 프로젝트 · 스키마 · 시드 ⚠️ 사용자 작업 포함

**Files:**
- Create: `supabase/schema.sql`, `supabase/seed.sql`, `scripts/check-db.mjs`, `.env.local`

**Interfaces:**
- Produces: 테이블 `corporations, business_units, profiles, approvals, kpi_snapshots, risks, tasks` (스키마는 아래 SQL이 정본). 환경 변수 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

- [ ] **Step 1: ⚠️ 사용자에게 요청** — supabase.com에서 New Project 생성(리전 Seoul 권장) 후 ① Project URL ② anon public key ③ Authentication → Users → "Add user"로 본인 이메일+비밀번호 계정 생성(Auto Confirm 체크). 세 가지를 받을 때까지 이 태스크는 진행 불가.

- [ ] **Step 2: `.env.local` 생성** (사용자에게 받은 값 사용; 이 파일은 .gitignore에 이미 포함됨)

```
NEXT_PUBLIC_SUPABASE_URL=https://<프로젝트ID>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

- [ ] **Step 3: `supabase/schema.sql` 작성**

```sql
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
```

- [ ] **Step 4: `supabase/seed.sql` 작성** (★ 표시 이메일은 Step 1에서 만든 계정 이메일로 교체)

```sql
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

-- 대표이사 프로필 (★ 이메일 교체)
insert into profiles (id, name, role)
select id, '대표이사', 'ceo' from auth.users where email = 'ceo@seoam.com'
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
```

- [ ] **Step 5: ⚠️ 사용자와 함께 실행** — Supabase 대시보드 → SQL Editor에 `schema.sql` 내용 붙여넣고 Run, 이어서 `seed.sql`(이메일 교체 후) Run.
Expected: 오류 없이 "Success". 오류 시 메시지를 확인해 해결 후 재실행.

- [ ] **Step 6: `scripts/check-db.mjs` 작성 (연결 확인 스크립트)**

```js
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const { data, error } = await supabase.from("corporations").select("code");
if (error) {
  console.error("연결 실패:", error.message);
  process.exit(1);
}
console.log(`연결 성공 (조회 ${data.length}건 — 로그인 전이라 0건이 정상, RLS 동작 중)`);
```

- [ ] **Step 7: 연결 확인**

Run: `node scripts/check-db.mjs`
Expected: `연결 성공 (조회 0건 — ...)`. "연결 실패"면 URL/키 재확인.

- [ ] **Step 8: Commit** (`.env.local`은 커밋되지 않는지 `git status`로 확인)

```powershell
git add supabase scripts
git commit -m "feat: Supabase 스키마·시드·연결 확인 스크립트"
```

---

### Task 3: Supabase 클라이언트 + 인증 (로그인/로그아웃/보호)

**Files:**
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/middleware.ts`, `src/app/login/page.tsx`, `src/app/logout-action.ts`

**Interfaces:**
- Consumes: Task 2의 환경 변수.
- Produces: `createClient(): Promise<SupabaseClient>` (server, `@/lib/supabase/server`), `createClient(): SupabaseClient` (browser, `@/lib/supabase/client`), `signOut(): Promise<void>` 서버 액션 (`@/app/logout-action`). 미로그인 시 모든 경로 → `/login` 리다이렉트.

- [ ] **Step 1: `src/lib/supabase/client.ts`**

```ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: `src/lib/supabase/server.ts`**

```ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // 서버 컴포넌트에서 호출된 경우 무시 (미들웨어가 세션 갱신)
          }
        },
      },
    }
  );
}
```

- [ ] **Step 3: `src/middleware.ts`**

```ts
import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isLoginPage = request.nextUrl.pathname.startsWith("/login");
  if (!user && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  if (user && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
```

- [ ] **Step 4: `src/app/login/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("이메일 또는 비밀번호가 올바르지 않습니다.");
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-xl border border-line bg-panel p-8"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-mint/45 bg-panel2 font-mono text-sm font-semibold text-mint">
            S
          </div>
          <div>
            <div className="text-base font-bold tracking-wide">SEOAM OS</div>
            <div className="text-xs text-muted">본사 통합 관제탑</div>
          </div>
        </div>
        <label className="mb-1 block text-xs text-muted">이메일</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mb-4 w-full rounded-md border border-line bg-panel2 px-3 py-2 outline-none focus:border-mint/50"
        />
        <label className="mb-1 block text-xs text-muted">비밀번호</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mb-5 w-full rounded-md border border-line bg-panel2 px-3 py-2 outline-none focus:border-mint/50"
        />
        {error && <p className="mb-4 text-xs text-alert">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-mint/90 py-2 font-semibold text-ink hover:bg-mint disabled:opacity-50"
        >
          {loading ? "로그인 중…" : "로그인"}
        </button>
      </form>
    </main>
  );
}
```

- [ ] **Step 5: `src/app/logout-action.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
```

- [ ] **Step 6: 수동 검증**

Run: `npm run dev`
Expected: ① `localhost:3000` 접속 시 `/login`으로 리다이렉트 ② 틀린 비밀번호 → 한국어 오류 메시지 ③ 올바른 계정 → `/` 이동, "SEOAM OS 준비 중" 표시. 확인 후 서버 중지.

- [ ] **Step 7: Commit**

```powershell
git add -A
git commit -m "feat: Supabase 인증 - 로그인/로그아웃/경로 보호"
```

---

### Task 4: 도메인 상수 + 결재 규칙 (TDD)

**Files:**
- Create: `src/lib/corp.ts`, `src/lib/approvals.ts`
- Test: `src/lib/corp.test.ts`, `src/lib/approvals.test.ts`

**Interfaces:**
- Produces:
  - `CORPORATIONS: { code: string; nameKo: string; nameEn: string }[]` (ALL/KR/JP/CN 순)
  - `BUSINESS_UNITS: { code: string; name: string; corp: string }[]` (SEOAM/SSJM/SSCF/SSCM/STCF + 전사='ALL')
  - `unitCodesForCorp(corp: string): string[]` — 법인 스위처 필터용 사업부 코드 목록 ('전사' 태그 포함)
  - `unitLabel(code: string): string` — 태그 표시용 ('ALL' → '전사')
  - `type ApprovalStatus = "pending" | "approved" | "rejected"`, `type Decision = "approved" | "rejected"`
  - `APPROVAL_TYPES: Record<string,string>` (expense 지출, contract 계약, hr 인사, etc 기타)
  - `STATUS_LABELS: Record<ApprovalStatus,string>` (대기/승인/반려)
  - `validateDecision(current: ApprovalStatus, decision: Decision, comment: string): { ok: true } | { ok: false; error: string }`

- [ ] **Step 1: 실패하는 테스트 작성 — `src/lib/approvals.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { validateDecision } from "./approvals";

describe("validateDecision", () => {
  it("대기 → 승인은 의견 없이 허용", () => {
    expect(validateDecision("pending", "approved", "")).toEqual({ ok: true });
  });
  it("대기 → 반려는 의견 필수", () => {
    const r = validateDecision("pending", "rejected", "  ");
    expect(r).toEqual({ ok: false, error: "반려 시 의견을 입력해 주세요." });
  });
  it("대기 → 반려 + 의견은 허용", () => {
    expect(validateDecision("pending", "rejected", "예산 부족")).toEqual({ ok: true });
  });
  it("이미 처리된 건은 재처리 불가", () => {
    expect(validateDecision("approved", "rejected", "x")).toEqual({
      ok: false,
      error: "이미 처리된 결재입니다.",
    });
    expect(validateDecision("rejected", "approved", "")).toEqual({
      ok: false,
      error: "이미 처리된 결재입니다.",
    });
  });
});
```

- [ ] **Step 2: 실패하는 테스트 작성 — `src/lib/corp.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { unitCodesForCorp, unitLabel } from "./corp";

describe("unitCodesForCorp", () => {
  it("한국법인은 SEOAM + 전사(ALL)", () => {
    expect(unitCodesForCorp("KR").sort()).toEqual(["ALL", "SEOAM"]);
  });
  it("중국법인은 SSCF/SSCM/STCF + 전사", () => {
    expect(unitCodesForCorp("CN").sort()).toEqual(["ALL", "SSCF", "SSCM", "STCF"]);
  });
  it("전사 통합은 모든 사업부", () => {
    expect(unitCodesForCorp("ALL")).toHaveLength(6);
  });
});

describe("unitLabel", () => {
  it("ALL은 '전사'로 표시", () => {
    expect(unitLabel("ALL")).toBe("전사");
    expect(unitLabel("SSJM")).toBe("SSJM");
  });
});
```

- [ ] **Step 3: 테스트 실패 확인**

Run: `npm test`
Expected: FAIL — "Cannot find module './approvals'" 등.

- [ ] **Step 4: `src/lib/approvals.ts` 구현**

```ts
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type Decision = "approved" | "rejected";

export const APPROVAL_TYPES: Record<string, string> = {
  expense: "지출",
  contract: "계약",
  hr: "인사",
  etc: "기타",
};

export const STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: "대기",
  approved: "승인",
  rejected: "반려",
};

export function validateDecision(
  current: ApprovalStatus,
  decision: Decision,
  comment: string
): { ok: true } | { ok: false; error: string } {
  if (current !== "pending") {
    return { ok: false, error: "이미 처리된 결재입니다." };
  }
  if (decision === "rejected" && comment.trim() === "") {
    return { ok: false, error: "반려 시 의견을 입력해 주세요." };
  }
  return { ok: true };
}
```

- [ ] **Step 5: `src/lib/corp.ts` 구현**

```ts
export const CORPORATIONS = [
  { code: "ALL", nameKo: "전사 통합", nameEn: "ALL" },
  { code: "KR", nameKo: "한국법인", nameEn: "SEOAM KOREA" },
  { code: "JP", nameKo: "일본법인", nameEn: "SUZUKI SEIKI JAPAN" },
  { code: "CN", nameKo: "중국법인", nameEn: "SUZUKI SEIKI CHINA · SUZUTOYO CHINA" },
];

export const BUSINESS_UNITS = [
  { code: "SEOAM", name: "SEOAM 한국본사", corp: "KR" },
  { code: "SSJM", name: "SUZUKI SEIKI 일본MD", corp: "JP" },
  { code: "SSCF", name: "SUZUKI SEIKI 중국FA", corp: "CN" },
  { code: "SSCM", name: "SUZUKI SEIKI 중국MD", corp: "CN" },
  { code: "STCF", name: "SUZUTOYO 중국FA", corp: "CN" },
  { code: "ALL", name: "전사", corp: "ALL" },
];

export function unitCodesForCorp(corp: string): string[] {
  if (corp === "ALL") return BUSINESS_UNITS.map((u) => u.code);
  return BUSINESS_UNITS.filter((u) => u.corp === corp || u.code === "ALL").map(
    (u) => u.code
  );
}

export function unitLabel(code: string): string {
  return code === "ALL" ? "전사" : code;
}
```

- [ ] **Step 6: 테스트 통과 확인**

Run: `npm test`
Expected: 7 tests PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/lib
git commit -m "feat: 법인/사업부 상수 및 결재 상태 전이 규칙 (테스트 포함)"
```

주의: 시드의 `business_unit_code`는 `'전사'`가 아니라 표시용 한글이 섞이지 않도록 — 시드 SQL은 `'전사'` 문자열을 사용했다. **`unitCodesForCorp` 결과로 DB를 필터링할 때는 `'ALL'`을 `'전사'`로 치환하지 않는다** — 대신 Task 6/9에서 `.in()` 필터에 `[...codes, "전사"]`처럼 두 표기를 모두 포함한다. (시드가 한글 태그를 쓰는 이유: 화면 표시 일관성. 상신 폼은 `'전사'`를 저장한다.)

---

### Task 5: 앱 셸 — 사이드바 · 상단바 · 준비 중 페이지

**Files:**
- Create: `src/components/nav.ts`, `src/components/Sidebar.tsx`, `src/components/TopBar.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/page.tsx`, `src/app/(app)/coming-soon/page.tsx`
- Delete: `src/app/page.tsx` (route group으로 이동)

**Interfaces:**
- Consumes: `signOut` (Task 3), `CORPORATIONS` (Task 4), server `createClient` (Task 3).
- Produces: `(app)` 레이아웃 — 이후 모든 화면이 이 안에 들어감. `Sidebar({ pendingCount: number })`, `TopBar({ userName: string })`. 법인 스위처는 URL 쿼리 `?corp=ALL|KR|JP|CN`을 설정하며 기본값 `ALL`.

- [ ] **Step 1: `src/components/nav.ts` — base.md 메뉴 구조**

```ts
export type NavItem = { label: string; href: string; implemented: boolean };
export type NavGroup = { label: string; items: NavItem[] };

const soon = (label: string): NavItem => ({
  label,
  href: `/coming-soon?m=${encodeURIComponent(label)}`,
  implemented: false,
});

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "홈",
    items: [
      { label: "경영 대시보드", href: "/", implemented: true },
      { label: "결재함", href: "/approvals", implemented: true },
    ],
  },
  {
    label: "경영",
    items: [soon("경영관리·전략"), soon("거버넌스·법무"), soon("보고·리포팅")],
  },
  {
    label: "사업운영",
    items: [
      soon("영업·수주"),
      soon("구매·조달"),
      soon("생산·품질"),
      soon("설비·자산"),
      soon("물류·재고"),
    ],
  },
  { label: "지원", items: [soon("재무·회계"), soon("인사·노무")] },
  { label: "공통", items: [soon("회의·문서")] },
  { label: "시스템", items: [soon("시스템 관리")] },
];
```

- [ ] **Step 2: `src/components/Sidebar.tsx`**

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_GROUPS } from "./nav";

export default function Sidebar({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-[232px] flex-none flex-col overflow-y-auto border-r border-line bg-panel">
      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-md border border-mint/45 bg-panel2 font-mono text-xs font-semibold text-mint">
            S
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">SEOAM OS</div>
            <div className="text-[10.5px] text-muted">본사 통합 관제탑 · MVP</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 pb-3 pt-1">
        {NAV_GROUPS.map((g) => (
          <div key={g.label}>
            <div className="px-4 pb-1 pt-3 text-[10.5px] font-semibold tracking-widest text-dim">
              {g.label}
            </div>
            {g.items.map((it) => {
              const active = it.implemented && pathname === it.href.split("?")[0];
              return (
                <Link
                  key={it.label}
                  href={it.href}
                  className={`flex items-center justify-between px-4 py-1.5 text-[13px] hover:bg-white/5 ${
                    active ? "text-mint" : it.implemented ? "text-fg" : "text-muted"
                  }`}
                >
                  <span className="truncate">{it.label}</span>
                  {it.label === "결재함" && pendingCount > 0 && (
                    <span className="flex-none rounded-full bg-alert/20 px-1.5 font-mono text-[10.5px] font-semibold text-alert">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-4 py-3 text-[11px] text-dim">
        <span
          className="mr-1.5 inline-block h-[7px] w-[7px] rounded-full bg-ok"
          style={{ animation: "pulse-dot 2.4s infinite" }}
        />
        3개 법인 데이터 동기화 정상
      </div>
    </aside>
  );
}
```

- [ ] **Step 3: `src/components/TopBar.tsx` (법인 스위처 + 날짜 + 사용자 + 로그아웃)**

```tsx
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CORPORATIONS } from "@/lib/corp";
import { signOut } from "@/app/logout-action";

export default function TopBar({ userName }: { userName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const corp = searchParams.get("corp") ?? "ALL";
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("ko-KR", { dateStyle: "full" }).format(new Date())
    );
  }, []);

  function switchCorp(code: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("corp", code);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <header className="flex h-14 flex-none items-center gap-4 border-b border-line bg-panel px-6">
      <div className="flex items-center gap-1 rounded-lg border border-line bg-panel2 p-[3px]">
        {CORPORATIONS.map((c) => (
          <button
            key={c.code}
            onClick={() => switchCorp(c.code)}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              corp === c.code ? "bg-mint/15 text-mint" : "text-muted hover:text-fg"
            }`}
          >
            {c.nameKo}
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <div className="font-mono text-xs text-muted">{today}</div>
      <div className="flex items-center gap-2 rounded-full border border-line bg-panel2 py-1 pl-1.5 pr-3">
        <div className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1f2a3d] text-[11px] font-semibold text-mint">
          {userName.slice(0, 1)}
        </div>
        <span className="text-xs font-medium">{userName}</span>
        <button
          onClick={() => signOut()}
          className="ml-1 text-[11px] text-dim hover:text-alert"
        >
          로그아웃
        </button>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: `src/app/(app)/layout.tsx`**

```tsx
import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const [{ count }, userRes] = await Promise.all([
    supabase.from("approvals").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.auth.getUser(),
  ]);
  const user = userRes.data.user;
  let name = "사용자";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();
    if (profile?.name) name = profile.name;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar pendingCount={count ?? 0} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense>
          <TopBar userName={name} />
        </Suspense>
        <main className="flex-1 overflow-y-auto px-7 pb-10 pt-6">{children}</main>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: `src/app/page.tsx` 삭제 후 `src/app/(app)/page.tsx` 생성 (대시보드 스텁 — Task 9에서 구현)**

```tsx
export default function DashboardPage() {
  return <h1 className="text-lg font-bold">경영 대시보드</h1>;
}
```

- [ ] **Step 6: `src/app/(app)/coming-soon/page.tsx`**

```tsx
export default async function ComingSoonPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m } = await searchParams;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
      <div className="text-3xl">🚧</div>
      <h1 className="text-lg font-bold">{m ?? "이 메뉴"}</h1>
      <p className="text-sm text-muted">
        준비 중입니다. 다음 개발 단계에서 열립니다.
      </p>
    </div>
  );
}
```

- [ ] **Step 7: 수동 검증**

Run: `npm run dev`
Expected: 로그인 후 ① 사이드바에 전체 메뉴 그룹 표시, 결재함에 대기 3건 배지 ② 상단 법인 스위처 클릭 시 URL에 `?corp=` 반영 ③ 미구현 메뉴 클릭 → 준비 중 페이지 ④ 로그아웃 → `/login`. 확인 후 서버 중지.

- [ ] **Step 8: Commit**

```powershell
git add -A
git commit -m "feat: 앱 셸 - 사이드바/법인 스위처/준비 중 페이지"
```

---

### Task 6: 결재함 목록 (탭 + 법인 필터)

**Files:**
- Create: `src/app/(app)/approvals/page.tsx`, `src/components/ErrorNotice.tsx`, `src/components/UnitTag.tsx`, `src/components/StatusBadge.tsx`

**Interfaces:**
- Consumes: server `createClient`, `unitCodesForCorp`, `APPROVAL_TYPES`, `STATUS_LABELS`, `ApprovalStatus`.
- Produces: `ErrorNotice({ message })`, `UnitTag({ code })`, `StatusBadge({ status })` — Task 8·9에서 재사용. 결재 행 클릭 → `/approvals/[id]` (Task 8에서 생성; 그 전까지 404 정상).

- [ ] **Step 1: `src/components/ErrorNotice.tsx`**

```tsx
export default function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 text-sm text-alert">
      {message}{" "}
      <a href="" className="underline">
        다시 시도
      </a>
    </div>
  );
}
```

- [ ] **Step 2: `src/components/UnitTag.tsx`**

```tsx
import { unitLabel } from "@/lib/corp";

export default function UnitTag({ code }: { code: string }) {
  return (
    <span className="rounded border border-line bg-panel2 px-1.5 py-0.5 font-mono text-[10.5px] text-muted">
      {unitLabel(code)}
    </span>
  );
}
```

- [ ] **Step 3: `src/components/StatusBadge.tsx`**

```tsx
import { STATUS_LABELS, type ApprovalStatus } from "@/lib/approvals";

const styles: Record<ApprovalStatus, string> = {
  pending: "bg-mint/15 text-mint",
  approved: "bg-ok/15 text-ok",
  rejected: "bg-alert/15 text-alert",
};

export default function StatusBadge({ status }: { status: ApprovalStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
```

- [ ] **Step 4: `src/app/(app)/approvals/page.tsx`**

```tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { unitCodesForCorp } from "@/lib/corp";
import { APPROVAL_TYPES, type ApprovalStatus } from "@/lib/approvals";
import ErrorNotice from "@/components/ErrorNotice";
import UnitTag from "@/components/UnitTag";
import StatusBadge from "@/components/StatusBadge";

const TABS = [
  { key: "pending", label: "대기 결재" },
  { key: "mine", label: "내가 상신한 건" },
  { key: "done", label: "완료 · 이력" },
];

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; corp?: string }>;
}) {
  const { tab = "pending", corp = "ALL" } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("approvals")
    .select("*, requester:requester_id(name)")
    .order("created_at", { ascending: false });

  if (tab === "pending") query = query.eq("status", "pending");
  if (tab === "mine" && user) query = query.eq("requester_id", user.id);
  if (tab === "done") query = query.in("status", ["approved", "rejected"]);
  if (corp !== "ALL")
    query = query.in("business_unit_code", [...unitCodesForCorp(corp), "전사"]);

  const { data: approvals, error } = await query;

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-lg font-bold">결재함</h1>
        <Link
          href={`/approvals/new?corp=${corp}`}
          className="rounded-md bg-mint/90 px-4 py-1.5 text-sm font-semibold text-ink hover:bg-mint"
        >
          + 결재 상신
        </Link>
      </div>

      <div className="mb-4 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/approvals?tab=${t.key}&corp=${corp}`}
            className={`px-4 py-2 text-sm ${
              tab === t.key
                ? "border-b-2 border-mint font-semibold text-mint"
                : "text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {error ? (
        <ErrorNotice message="결재 목록을 불러오지 못했습니다 — 연결을 확인해 주세요." />
      ) : !approvals || approvals.length === 0 ? (
        <p className="py-10 text-center text-sm text-dim">해당하는 결재 건이 없습니다.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">유형</th>
                <th className="px-4 py-2.5 font-medium">제목</th>
                <th className="px-4 py-2.5 font-medium">사업부</th>
                <th className="px-4 py-2.5 text-right font-medium">금액</th>
                <th className="px-4 py-2.5 font-medium">상신자</th>
                <th className="px-4 py-2.5 font-medium">상신일</th>
                <th className="px-4 py-2.5 font-medium">상태</th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((a) => (
                <tr key={a.id} className="border-t border-line bg-panel hover:bg-white/[0.03]">
                  <td className="px-4 py-2.5 text-muted">{APPROVAL_TYPES[a.type]}</td>
                  <td className="px-4 py-2.5">
                    <Link href={`/approvals/${a.id}?corp=${corp}`} className="hover:text-mint">
                      {a.title}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <UnitTag code={a.business_unit_code} />
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono">
                    {a.amount != null
                      ? `${new Intl.NumberFormat("ko-KR").format(a.amount)} ${a.currency}`
                      : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-muted">{a.requester?.name ?? "-"}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted">
                    {new Date(a.created_at).toLocaleDateString("ko-KR")}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={a.status as ApprovalStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: 수동 검증**

Run: `npm run dev`
Expected: 결재함에서 ① 대기 탭 3건 ② 완료·이력 탭 3건(승인 2·반려 1) ③ 법인 스위처를 일본법인으로 → SSJM + 전사 건만 표시. 확인 후 서버 중지.

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "feat: 결재함 목록 - 탭/법인 필터/공용 배지 컴포넌트"
```

---

### Task 7: 결재 상신 폼

**Files:**
- Create: `src/app/(app)/approvals/actions.ts` (createApproval만; decideApproval은 Task 8에서 같은 파일에 추가), `src/app/(app)/approvals/new/page.tsx`

**Interfaces:**
- Consumes: server `createClient`, `BUSINESS_UNITS`, `APPROVAL_TYPES`.
- Produces: `createApproval(prevState: { error: string } | null, formData: FormData): Promise<{ error: string } | never>` — 성공 시 `/approvals?tab=mine`으로 redirect.

- [ ] **Step 1: `src/app/(app)/approvals/actions.ts`**

```ts
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createApproval(
  _prev: { error: string } | null,
  formData: FormData
): Promise<{ error: string }> {
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const businessUnit = String(formData.get("business_unit") ?? "");
  const amountRaw = String(formData.get("amount") ?? "").replace(/,/g, "").trim();

  if (!title || !content || !businessUnit) {
    return { error: "제목, 내용, 사업부는 필수입니다." };
  }
  const amount = amountRaw === "" ? null : Number(amountRaw);
  if (amount !== null && (Number.isNaN(amount) || amount < 0)) {
    return { error: "금액은 0 이상의 숫자로 입력해 주세요." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { error } = await supabase.from("approvals").insert({
    title,
    type,
    content,
    business_unit_code: businessUnit,
    amount,
    requester_id: user.id,
  });
  if (error) return { error: "저장에 실패했습니다 — 연결을 확인해 주세요." };

  revalidatePath("/", "layout");
  redirect("/approvals?tab=mine");
}
```

- [ ] **Step 2: `src/app/(app)/approvals/new/page.tsx`**

```tsx
"use client";

import { useActionState } from "react";
import Link from "next/link";
import { BUSINESS_UNITS } from "@/lib/corp";
import { APPROVAL_TYPES } from "@/lib/approvals";
import { createApproval } from "../actions";

const inputCls =
  "w-full rounded-md border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-mint/50";

export default function NewApprovalPage() {
  const [state, formAction, pending] = useActionState(createApproval, null);

  return (
    <div className="max-w-xl">
      <h1 className="mb-5 text-lg font-bold">결재 상신</h1>
      <form action={formAction} className="space-y-4 rounded-xl border border-line bg-panel p-6">
        <div>
          <label className="mb-1 block text-xs text-muted">제목 *</label>
          <input name="title" required className={inputCls} />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="mb-1 block text-xs text-muted">유형 *</label>
            <select name="type" required className={inputCls} defaultValue="expense">
              {Object.entries(APPROVAL_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs text-muted">사업부 *</label>
            <select name="business_unit" required className={inputCls} defaultValue="SEOAM">
              {BUSINESS_UNITS.map((u) => (
                <option key={u.code} value={u.code === "ALL" ? "전사" : u.code}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">금액 (선택, KRW)</label>
          <input name="amount" inputMode="numeric" placeholder="예: 5000000" className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">내용 *</label>
          <textarea name="content" required rows={5} className={inputCls} />
        </div>
        {state?.error && <p className="text-xs text-alert">{state.error}</p>}
        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-mint/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-mint disabled:opacity-50"
          >
            {pending ? "상신 중…" : "상신"}
          </button>
          <Link
            href="/approvals"
            className="rounded-md border border-line px-5 py-2 text-sm text-muted hover:text-fg"
          >
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: 수동 검증**

Run: `npm run dev`
Expected: ① 상신 등록 → "내가 상신한 건" 탭으로 이동, 새 건 표시 ② 사이드바 배지 +1 ③ 금액에 "abc" 입력 시 오류 메시지. 확인 후 서버 중지.

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "feat: 결재 상신 폼 + 서버 액션"
```

---

### Task 8: 결재 상세 + 승인/반려

**Files:**
- Modify: `src/app/(app)/approvals/actions.ts` (decideApproval 추가)
- Create: `src/app/(app)/approvals/[id]/page.tsx`, `src/app/(app)/approvals/[id]/DecisionForm.tsx`

**Interfaces:**
- Consumes: `validateDecision`, `Decision`, server `createClient`, `UnitTag`, `StatusBadge`, `APPROVAL_TYPES`.
- Produces: `decideApproval(id: string, decision: Decision, comment: string): Promise<{ error: string } | undefined>` — 성공 시 `/approvals?tab=done`으로 redirect.

- [ ] **Step 1: `actions.ts`에 decideApproval 추가** (기존 import에 `validateDecision`, `type Decision`, `type ApprovalStatus` 추가)

```ts
import {
  validateDecision,
  type Decision,
  type ApprovalStatus,
} from "@/lib/approvals";

export async function decideApproval(
  id: string,
  decision: Decision,
  comment: string
): Promise<{ error: string } | undefined> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { data: current } = await supabase
    .from("approvals")
    .select("status")
    .eq("id", id)
    .single();
  if (!current) return { error: "결재 건을 찾을 수 없습니다." };

  const check = validateDecision(current.status as ApprovalStatus, decision, comment);
  if (!check.ok) return { error: check.error };

  const { data: updated, error } = await supabase
    .from("approvals")
    .update({
      status: decision,
      decided_by: user.id,
      decision_comment: comment.trim() === "" ? null : comment.trim(),
      decided_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")
    .select();

  if (error) return { error: "처리에 실패했습니다 — 연결을 확인해 주세요." };
  if (!updated || updated.length === 0) return { error: "이미 처리된 결재입니다." };

  revalidatePath("/", "layout");
  redirect("/approvals?tab=done");
}
```

- [ ] **Step 2: `src/app/(app)/approvals/[id]/DecisionForm.tsx`**

```tsx
"use client";

import { useState, useTransition } from "react";
import { decideApproval } from "../actions";
import type { Decision } from "@/lib/approvals";

export default function DecisionForm({ approvalId }: { approvalId: string }) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(decision: Decision) {
    if (decision === "rejected" && comment.trim() === "") {
      setError("반려 시 의견을 입력해 주세요.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await decideApproval(approvalId, decision, comment);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="rounded-xl border border-line bg-panel p-5">
      <label className="mb-1 block text-xs text-muted">결재 의견 (반려 시 필수)</label>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        className="mb-3 w-full rounded-md border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-mint/50"
      />
      {error && <p className="mb-3 text-xs text-alert">{error}</p>}
      <div className="flex gap-3">
        <button
          onClick={() => submit("approved")}
          disabled={pending}
          className="rounded-md bg-ok/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-ok disabled:opacity-50"
        >
          승인
        </button>
        <button
          onClick={() => submit("rejected")}
          disabled={pending}
          className="rounded-md bg-alert/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-alert disabled:opacity-50"
        >
          반려
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: `src/app/(app)/approvals/[id]/page.tsx`**

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { APPROVAL_TYPES, type ApprovalStatus } from "@/lib/approvals";
import UnitTag from "@/components/UnitTag";
import StatusBadge from "@/components/StatusBadge";
import ErrorNotice from "@/components/ErrorNotice";
import DecisionForm from "./DecisionForm";

export default async function ApprovalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: a, error } = await supabase
    .from("approvals")
    .select("*, requester:requester_id(name), decider:decided_by(name)")
    .eq("id", id)
    .single();

  if (error && error.code !== "PGRST116") {
    return <ErrorNotice message="결재 건을 불러오지 못했습니다 — 연결을 확인해 주세요." />;
  }
  if (!a) notFound();

  const fmt = (d: string | null) =>
    d ? new Date(d).toLocaleString("ko-KR") : "—";

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/approvals" className="text-sm text-muted hover:text-fg">
          ← 결재함
        </Link>
      </div>

      <div className="rounded-xl border border-line bg-panel p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold">{a.title}</h1>
          <StatusBadge status={a.status as ApprovalStatus} />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-dim">유형</dt>
            <dd>{APPROVAL_TYPES[a.type]}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">사업부</dt>
            <dd className="mt-0.5"><UnitTag code={a.business_unit_code} /></dd>
          </div>
          <div>
            <dt className="text-xs text-dim">금액</dt>
            <dd className="font-mono">
              {a.amount != null
                ? `${new Intl.NumberFormat("ko-KR").format(a.amount)} ${a.currency}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-dim">상신자 · 상신일</dt>
            <dd>
              {a.requester?.name ?? "-"} · <span className="font-mono text-xs">{fmt(a.created_at)}</span>
            </dd>
          </div>
        </dl>
        <div className="mt-5 border-t border-line pt-4 text-sm leading-relaxed whitespace-pre-wrap">
          {a.content}
        </div>
      </div>

      {a.status === "pending" ? (
        <DecisionForm approvalId={a.id} />
      ) : (
        <div className="rounded-xl border border-line bg-panel p-5 text-sm">
          <div className="mb-1 text-xs text-dim">처리 결과</div>
          <p>
            {a.decider?.name ?? "-"} · <span className="font-mono text-xs">{fmt(a.decided_at)}</span>
          </p>
          {a.decision_comment && <p className="mt-2 text-muted">의견: {a.decision_comment}</p>}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: 단위 테스트 재실행 (회귀 확인)**

Run: `npm test`
Expected: 7 tests PASS.

- [ ] **Step 5: 수동 검증**

Run: `npm run dev`
Expected: ① 대기 건 상세 → 반려 클릭(의견 없이) → "반려 시 의견을 입력해 주세요." ② 의견 입력 후 반려 → 완료·이력 이동, 배지 -1 ③ 다른 대기 건 승인(의견 없이) → 성공 ④ 처리된 건 상세는 처리 결과만 표시(버튼 없음). 확인 후 서버 중지.

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "feat: 결재 상세 및 승인/반려 처리"
```

---

### Task 9: 경영 대시보드

**Files:**
- Modify: `src/app/(app)/page.tsx` (스텁 → 실제 구현)
- Create: `src/components/dashboard/KpiSection.tsx`, `src/components/dashboard/RiskList.tsx`, `src/components/dashboard/SideWidgets.tsx`

**Interfaces:**
- Consumes: server `createClient`, `unitCodesForCorp`, `CORPORATIONS`, `UnitTag`, `ErrorNotice`.
- Produces: 최종 대시보드 화면. `KpiSection({ kpis, corp })`, `RiskList({ risks })`, `SideWidgets({ pending, pendingCount, tasks, corp })` — 모두 서버 컴포넌트(프레젠테이션 전용).

- [ ] **Step 1: `src/components/dashboard/KpiSection.tsx`**

```tsx
import { CORPORATIONS } from "@/lib/corp";

export type Kpi = {
  corporation_code: string;
  metric: string;
  period: string;
  value: number;
  unit: string;
};

const METRIC_LABELS: Record<string, string> = {
  revenue: "매출",
  orders: "수주",
  op_profit: "영업이익",
};

const nf = new Intl.NumberFormat("ko-KR");

export default function KpiSection({ kpis, corp }: { kpis: Kpi[]; corp: string }) {
  const latest = [...kpis].map((k) => k.period).sort().at(-1);
  const rows = kpis.filter((k) => k.period === latest);
  const scoped = corp === "ALL" ? rows : rows.filter((k) => k.corporation_code === corp);

  const totals = Object.keys(METRIC_LABELS).map((metric) => ({
    metric,
    value: scoped.filter((k) => k.metric === metric).reduce((s, k) => s + Number(k.value), 0),
  }));

  return (
    <section>
      <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">
        핵심 지표 <span className="font-mono text-xs text-dim">{latest ?? "-"}</span>
      </h2>
      <div className="grid grid-cols-3 gap-4">
        {totals.map((t) => (
          <div key={t.metric} className="rounded-xl border border-line bg-panel p-5">
            <div className="text-xs text-muted">{METRIC_LABELS[t.metric]}</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-fg">
              {nf.format(t.value)}
              <span className="ml-1 text-xs font-normal text-dim">백만원</span>
            </div>
          </div>
        ))}
      </div>

      {corp === "ALL" && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">법인</th>
                {Object.values(METRIC_LABELS).map((l) => (
                  <th key={l} className="px-4 py-2.5 text-right font-medium">
                    {l} (백만원)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CORPORATIONS.filter((c) => c.code !== "ALL").map((c) => (
                <tr key={c.code} className="border-t border-line bg-panel">
                  <td className="px-4 py-2.5">
                    {c.nameKo}{" "}
                    <span className="text-[10.5px] text-dim">{c.nameEn}</span>
                  </td>
                  {Object.keys(METRIC_LABELS).map((m) => {
                    const row = rows.find(
                      (k) => k.corporation_code === c.code && k.metric === m
                    );
                    return (
                      <td key={m} className="px-4 py-2.5 text-right font-mono">
                        {row ? nf.format(Number(row.value)) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
```

- [ ] **Step 2: `src/components/dashboard/RiskList.tsx`**

```tsx
import UnitTag from "@/components/UnitTag";

export type Risk = {
  id: string;
  title: string;
  level: "high" | "mid" | "low";
  business_unit_code: string;
  note: string | null;
};

const LEVEL_ORDER = { high: 0, mid: 1, low: 2 } as const;
const LEVEL_STYLE = {
  high: "bg-alert/15 text-alert",
  mid: "bg-[#e8b04b]/15 text-[#e8b04b]",
  low: "bg-ok/15 text-ok",
} as const;
const LEVEL_LABEL = { high: "높음", mid: "중간", low: "낮음" } as const;

export default function RiskList({ risks }: { risks: Risk[] }) {
  const sorted = [...risks].sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  return (
    <section className="rounded-xl border border-line bg-panel p-5">
      <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">리스크 모니터</h2>
      {sorted.length === 0 ? (
        <p className="text-sm text-dim">진행 중인 리스크가 없습니다.</p>
      ) : (
        <ul className="space-y-2.5">
          {sorted.map((r) => (
            <li key={r.id} className="flex items-center gap-2.5 text-[13px]">
              <span
                className={`flex-none rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${LEVEL_STYLE[r.level]}`}
              >
                {LEVEL_LABEL[r.level]}
              </span>
              <span className="truncate">{r.title}</span>
              <span className="ml-auto flex-none">
                <UnitTag code={r.business_unit_code} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
```

- [ ] **Step 3: `src/components/dashboard/SideWidgets.tsx`**

```tsx
import Link from "next/link";
import UnitTag from "@/components/UnitTag";

export type PendingApproval = { id: string; title: string; business_unit_code: string };
export type TaskItem = {
  id: string;
  title: string;
  business_unit_code: string;
  due_date: string | null;
};

export default function SideWidgets({
  pending,
  pendingCount,
  tasks,
  corp,
}: {
  pending: PendingApproval[];
  pendingCount: number;
  tasks: TaskItem[];
  corp: string;
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-wide text-muted">결재 대기</h2>
          <span className="font-mono text-xl font-semibold text-mint">{pendingCount}</span>
        </div>
        <ul className="space-y-2">
          {pending.map((a) => (
            <li key={a.id} className="flex items-center gap-2 text-[13px]">
              <Link href={`/approvals/${a.id}?corp=${corp}`} className="truncate hover:text-mint">
                {a.title}
              </Link>
              <span className="ml-auto flex-none">
                <UnitTag code={a.business_unit_code} />
              </span>
            </li>
          ))}
        </ul>
        <Link
          href={`/approvals?tab=pending&corp=${corp}`}
          className="mt-3 block text-xs text-mint hover:underline"
        >
          결재함 열기 →
        </Link>
      </section>

      <section className="rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">
          오늘 할 일 · 알림
        </h2>
        {tasks.length === 0 ? (
          <p className="text-sm text-dim">등록된 할 일이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-2 text-[13px]">
                <span className="truncate">{t.title}</span>
                <span className="ml-auto flex flex-none items-center gap-2">
                  {t.due_date && (
                    <span className="font-mono text-[10.5px] text-dim">
                      {t.due_date.slice(5)}
                    </span>
                  )}
                  <UnitTag code={t.business_unit_code} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 4: `src/app/(app)/page.tsx` 전체 교체**

```tsx
import { createClient } from "@/lib/supabase/server";
import { unitCodesForCorp, CORPORATIONS } from "@/lib/corp";
import ErrorNotice from "@/components/ErrorNotice";
import KpiSection, { type Kpi } from "@/components/dashboard/KpiSection";
import RiskList, { type Risk } from "@/components/dashboard/RiskList";
import SideWidgets, {
  type PendingApproval,
  type TaskItem,
} from "@/components/dashboard/SideWidgets";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ corp?: string }>;
}) {
  const { corp = "ALL" } = await searchParams;
  const units = [...unitCodesForCorp(corp), "전사"];
  const supabase = await createClient();

  let riskQ = supabase.from("risks").select("*").eq("status", "open");
  let taskQ = supabase.from("tasks").select("*").eq("done", false).order("due_date");
  let pendQ = supabase
    .from("approvals")
    .select("id,title,business_unit_code", { count: "exact" })
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(5);
  if (corp !== "ALL") {
    riskQ = riskQ.in("business_unit_code", units);
    taskQ = taskQ.in("business_unit_code", units);
    pendQ = pendQ.in("business_unit_code", units);
  }

  const [kpiRes, riskRes, taskRes, pendRes] = await Promise.all([
    supabase.from("kpi_snapshots").select("*"),
    riskQ,
    taskQ,
    pendQ,
  ]);

  if (kpiRes.error || riskRes.error || taskRes.error || pendRes.error) {
    return (
      <ErrorNotice message="대시보드 데이터를 불러오지 못했습니다 — 연결을 확인해 주세요." />
    );
  }

  const corpName = CORPORATIONS.find((c) => c.code === corp);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold">경영 대시보드</h1>
        <p className="text-xs text-muted">
          {corpName?.nameKo}
          {corpName && corpName.code !== "ALL" && (
            <span className="ml-2 text-dim">{corpName.nameEn}</span>
          )}
        </p>
      </div>
      <div className="grid grid-cols-[1fr_320px] items-start gap-5">
        <div className="space-y-5">
          <KpiSection kpis={(kpiRes.data ?? []) as Kpi[]} corp={corp} />
          <RiskList risks={(riskRes.data ?? []) as Risk[]} />
        </div>
        <SideWidgets
          pending={(pendRes.data ?? []) as PendingApproval[]}
          pendingCount={pendRes.count ?? 0}
          tasks={(taskRes.data ?? []) as TaskItem[]}
          corp={corp}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 5: 수동 검증**

Run: `npm run dev`
Expected: ① 전사 통합 — KPI 3장(3법인 합산) + 법인별 비교 표 + 리스크 5건 + 결재 대기 위젯 + 할 일 ② 한국법인 전환 — KPI가 KR 값, 리스크·할 일이 SEOAM+전사만 ③ 결재 대기 위젯 제목 클릭 → 상세 이동. 확인 후 서버 중지.

- [ ] **Step 6: Commit**

```powershell
git add -A
git commit -m "feat: 경영 대시보드 - KPI/법인 비교/리스크/결재 대기/할 일"
```

---

### Task 10: 최종 검증 + README

**Files:**
- Create: `README.md`

**Interfaces:**
- Consumes: 전체 앱.
- Produces: 실행 문서. MVP 완료.

- [ ] **Step 1: 테스트·빌드 확인**

Run: `npm test` → 7 tests PASS. `npm run build` → 오류 없이 빌드 성공.

- [ ] **Step 2: 전체 흐름 수동 검증 (스펙 §8)**

Run: `npm run dev` 후 순서대로:
1. 로그아웃 상태에서 `/approvals` 접근 → `/login` 리다이렉트
2. 로그인 → 대시보드 표시
3. 법인 스위처 4개 값 전환 → 대시보드·결재함 필터 확인
4. 결재 상신 → 배지 증가 → 승인 → 이력 이동·배지 감소·대시보드 위젯 갱신
5. 반려(의견 없이) 차단 확인

Expected: 전 단계 통과. 실패 항목은 수정 후 재검증.

- [ ] **Step 3: `README.md` 작성**

```markdown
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
```

- [ ] **Step 4: Commit**

```powershell
git add -A
git commit -m "docs: README 및 MVP 최종 검증 완료"
```

---

## Self-Review 기록

- **스펙 커버리지:** 로그인(§5.2→T3), 셸·스위처(§5.1→T5), 대시보드(§5.3→T9), 결재함(§5.4→T6·7·8), DB·RLS·시드(§6→T2), 오류 처리(§7→T6·T9 ErrorNotice, T7·T8 액션 오류 반환), 테스트(§8→T4·T10). 누락 없음.
- **타입 일관성:** `validateDecision`·`Decision`·`ApprovalStatus`·`unitCodesForCorp`·`unitLabel` 시그니처가 T4 정의와 T6~T9 사용처 일치 확인.
- **주의점:** 시드의 전사 태그는 문자열 `'전사'`, 코드 상수는 `'ALL'` — DB 필터 시 `[...unitCodesForCorp(corp), "전사"]`로 둘 다 포함 (T6 Step 4, T9 Step 4에 반영됨).
