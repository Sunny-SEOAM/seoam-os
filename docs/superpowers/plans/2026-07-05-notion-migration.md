# 노션 데이터 이관 + 업무·프로젝트 모듈 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 더미 데이터 전부 삭제, 노션 실데이터(업무 132·프로젝트 13·리스크 3) 이관, 업무관리·프로젝트 모듈 신설, 대시보드 개편.

**Architecture:** 노션 추출본(JSON, `supabase/migration-data/`)을 Node 스크립트로 SQL로 변환. 스키마는 migration-002로 추가(projects, work_items 신설 / tasks 폐기 / 더미 삭제). 화면은 기존 결재함 페이지 패턴(서버 컴포넌트 + 탭 + corp 필터)을 그대로 따른다. DB 적용은 컨트롤러가 Supabase SQL Editor로 수행.

**Tech Stack:** 기존과 동일 (Next.js 16, Tailwind v4 토큰, Supabase, Vitest).

## Global Constraints

- 스펙: `docs/superpowers/specs/2026-07-05-notion-migration-design.md` — 매핑 규칙·상태 라벨·화면 구성의 정본. 충돌 시 스펙 우선.
- 명칭 규칙 유지: 사업부 태그 SEOAM·SSJM·SSCF·SSCM·STCF·'전사'(DB 리터럴), corp 코드 KR/JP/CN/ALL.
- 법인 필터 관례: work_items·risks는 `.in("business_unit_code", [...unitCodesForCorp(corp), "전사"])`, projects는 `.in("corporation_code", [corp, "ALL"])` (corp !== "ALL"일 때만).
- 테마 토큰 사용, UI 한국어. 신규 경고색 토큰 `--color-warn: #e8b04b` 추가 후 `text-warn`/`bg-warn` 사용.
- 커밋 메시지 끝: `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`. PowerShell 환경.
- dev 서버는 컨트롤러 관리 — 시작/중지 금지.

---

### Task 1: 변환 스크립트 + 마이그레이션 SQL

**Files:**
- Create: `scripts/generate-migration-data.mjs`, `supabase/migration-002-schema.sql`
- Generate(스크립트 실행 산출물): `supabase/migration-002-data.sql`

**Interfaces:**
- Produces: 테이블 `projects`, `work_items`(스키마는 아래 SQL이 정본 — 이후 태스크의 컬럼명 근거), 실데이터 SQL. `tasks` 테이블은 폐기됨 — 이후 태스크는 참조 금지.

- [ ] **Step 1: `supabase/migration-002-schema.sql` 작성**

```sql
-- migration-002: 업무관리·프로젝트 모듈 + 더미 데이터 정리 (2026-07-05)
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
```

- [ ] **Step 2: `scripts/generate-migration-data.mjs` 작성**

```js
import { readFileSync, writeFileSync } from "node:fs";

const BU_MAP = {
  SEOAM: "SEOAM",
  "SUZUKI SEIKI JP": "SSJM",
  "SUZUKI SEIKI CN FA": "SSCF",
  "SUZUKI SEIKI CN MD": "SSCM",
  SUZUTOYO: "STCF",
};
const STATUS_MAP = {
  "대기(홀딩)": ["hold", null],
  "대기(시작전)": ["waiting", null],
  "진행중(본사)": ["in_progress", "본사"],
  "진행중(해외법인-일본)": ["in_progress", "일본"],
  "진행중(해외법인-불산)": ["in_progress", "불산"],
  "진행중(해외법인-상해)": ["in_progress", "상해"],
  "진행중(실장검토대기)": ["review_pending", null],
  "진행중(보고대기)": ["report_pending", null],
  "종결(보고완료)": ["closed", null],
};
const CORP_MAP = { "한국 본사": "KR", "일본 스즈키세이키": "JP", "중국 불산": "CN", 공통: "ALL" };
const PSTATUS_MAP = { 대기: "waiting", 진행중: "active", 지연: "delayed", 완료: "done", 보류: "hold" };
const VALUE_MAP = { 높음: "high", 중간: "mid", 낮음: "low" };

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);

const items = [1, 2, 3].flatMap((n) =>
  JSON.parse(readFileSync(`supabase/migration-data/work_items_batch${n}.json`, "utf8"))
);
if (items.length !== 132) throw new Error(`work items expected 132, got ${items.length}`);

const workRows = items.map((it) => {
  const bus = it.bus ?? [];
  const bu = bus.length === 1 ? BU_MAP[bus[0]] : "전사";
  if (bus.length === 1 && !bu) throw new Error(`unknown BU: ${bus[0]}`);
  const related = bus.length > 1 ? JSON.stringify(bus) : null;
  const st = STATUS_MAP[it.status];
  if (!st) throw new Error(`unknown status: ${it.status}`);
  const assigned = (it.owners ?? []).join(", ") || null;
  return `(${q(it.title)}, ${q(it.detail)}, ${q(it.tag)}, ${q(bu)}, ${q(related)}, ${q(assigned)}, ${q(st[0])}, ${q(st[1])}, ${q(it.requested)}, ${q(it.due)}, ${q(it.url)}, ${q(it.createdTime.replace(" ", "T"))})`;
});

const projects = JSON.parse(readFileSync("supabase/migration-data/projects.json", "utf8"));
if (projects.length !== 13) throw new Error(`projects expected 13, got ${projects.length}`);
const projRows = projects.map((p) => {
  const corp = CORP_MAP[p.corp];
  const st = PSTATUS_MAP[p.status];
  const pr = p.priority.split("-")[0];
  const val = VALUE_MAP[p.value] ?? null;
  if (!corp || !st || !/^P[1-4]$/.test(pr)) throw new Error(`bad project row: ${p.name}`);
  return `(${q(p.name)}, ${q(st)}, ${q(corp)}, ${q(p.category)}, ${q(pr)}, ${q(p.owner)}, ${q(p.note)}, ${q(val)}, ${q(p.due)}, ${q(p.url)}, ${q(p.createdTime.replace(" ", "T"))})`;
});

const sql = `-- 자동 생성: node scripts/generate-migration-data.mjs (노션 이관 데이터, 재실행 시 덮어씀)
insert into work_items (title, detail, tag, business_unit_code, related_units, assigned_to, status, progress_owner, requested_at, due_date, notion_url, created_at) values
${workRows.join(",\n")};

insert into projects (name, status, corporation_code, category, priority, owner, note, plan_value, due_date, notion_url, created_at) values
${projRows.join(",\n")};

insert into risks (title, level, business_unit_code, status, note) values
  ('난사덴소 프로젝트 원가 검증 지연', 'high', 'SSCF', 'open', '200만 위안 규모. 요청 자료(5개 카테고리) 회신 지연 중'),
  ('량한펑 노동계약 분쟁', 'high', 'SSCF', 'open', '협상적 합의해지 방향. 서면 업무지시·증거보전 원칙 유지'),
  ('불산법인 실적 부진 — 경영정상화 필요', 'high', 'SSCF', 'open', '매출·수주·원가절감·손익개선 계획 진행 중');
`;
writeFileSync("supabase/migration-002-data.sql", sql);
console.log(`OK: work_items ${workRows.length}, projects ${projRows.length}, risks 3`);
```

- [ ] **Step 3: 실행 및 검증**

Run: `node scripts/generate-migration-data.mjs`
Expected: `OK: work_items 132, projects 13, risks 3`, `supabase/migration-002-data.sql` 생성.
추가 확인: 생성된 SQL에서 `grep -c "^("` 이 아닌, 상태 분포 눈검사 — `review_pending` 18회, `closed` 61회 나타나는지 (`Select-String -Pattern "'review_pending'" | Measure-Object` 등).

- [ ] **Step 4: Commit**

```powershell
git add scripts/generate-migration-data.mjs supabase/migration-002-schema.sql supabase/migration-002-data.sql supabase/migration-data
git commit -m "feat: 노션 이관 스크립트 + migration-002 스키마·데이터 SQL"
```

---

### Task 2: (컨트롤러 수행) DB 적용

컨트롤러가 Supabase SQL Editor에서 `migration-002-schema.sql` → `migration-002-data.sql` 순서로 실행하고 카운트를 검증한다. 서브에이전트 태스크 아님.

Expected 카운트: work_items 132 (closed 61 / review_pending 18 / report_pending 13 / in_progress 34 / waiting 4 / hold 2), projects 13, risks 3, approvals 0, kpi_snapshots 0, tasks 테이블 없음.

---

### Task 3: 도메인 상수 + 내비 + 테마 토큰 (TDD)

**Files:**
- Create: `src/lib/work.ts`
- Test: `src/lib/work.test.ts`
- Modify: `src/components/nav.ts`, `src/app/globals.css`

**Interfaces:**
- Produces: `WorkStatus`, `WORK_STATUS_LABELS`, `WORK_TABS` (key/label/statuses), `ProjectStatus`, `PROJECT_STATUS_LABELS`, `PRIORITY_LABELS` — Task 4·5·6이 임포트. `--color-warn`(#e8b04b) 토큰. 사이드바에 업무관리(/work)·프로젝트(/projects) 활성 메뉴.

- [ ] **Step 1: 실패하는 테스트 — `src/lib/work.test.ts`**

```ts
import { describe, it, expect } from "vitest";
import { WORK_TABS, WORK_STATUS_LABELS, PROJECT_STATUS_LABELS, PRIORITY_LABELS } from "./work";

describe("WORK_TABS", () => {
  it("6개 상태를 정확히 한 번씩 커버한다", () => {
    const all = WORK_TABS.flatMap((t) => [...t.statuses]).sort();
    expect(all).toEqual(
      ["closed", "hold", "in_progress", "report_pending", "review_pending", "waiting"]
    );
  });
});

describe("labels", () => {
  it("모든 업무 상태에 한국어 라벨이 있다", () => {
    for (const s of ["hold", "waiting", "in_progress", "review_pending", "report_pending", "closed"] as const) {
      expect(WORK_STATUS_LABELS[s]).toBeTruthy();
    }
    expect(WORK_STATUS_LABELS.review_pending).toBe("실장 검토 대기");
  });
  it("프로젝트 상태·우선순위 라벨", () => {
    expect(PROJECT_STATUS_LABELS.delayed).toBe("지연");
    expect(PRIORITY_LABELS.P1).toBe("긴급");
  });
});
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` → FAIL (Cannot find module './work')

- [ ] **Step 3: `src/lib/work.ts` 구현**

```ts
export type WorkStatus =
  | "hold" | "waiting" | "in_progress" | "review_pending" | "report_pending" | "closed";

export const WORK_STATUS_LABELS: Record<WorkStatus, string> = {
  hold: "대기(홀딩)",
  waiting: "대기",
  in_progress: "진행중",
  review_pending: "실장 검토 대기",
  report_pending: "보고 대기",
  closed: "종결",
};

export const WORK_TABS = [
  { key: "active", label: "진행 중", statuses: ["in_progress"] },
  { key: "review", label: "검토·보고 대기", statuses: ["review_pending", "report_pending"] },
  { key: "waiting", label: "대기", statuses: ["hold", "waiting"] },
  { key: "closed", label: "종결", statuses: ["closed"] },
] as const;

export type ProjectStatus = "waiting" | "active" | "delayed" | "done" | "hold";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  waiting: "대기",
  active: "진행중",
  delayed: "지연",
  done: "완료",
  hold: "보류",
};

export const PRIORITY_LABELS: Record<string, string> = {
  P1: "긴급",
  P2: "높음",
  P3: "보통",
  P4: "낮음",
};
```

- [ ] **Step 4: 통과 확인** — Run: `npm test` → 기존 8 + 신규 3 = 11 tests PASS

- [ ] **Step 5: `src/app/globals.css`의 `@theme`에 한 줄 추가** (`--color-ok` 아래)

```css
  --color-warn: #e8b04b;
```

- [ ] **Step 6: `src/components/nav.ts` 수정** — 홈 그룹의 결재함 아래에 `{ label: "업무관리", href: "/work", implemented: true }` 추가, 경영 그룹을 `[{ label: "프로젝트", href: "/projects", implemented: true }, soon("거버넌스·법무"), soon("보고·리포팅")]` 로 교체 (기존 soon("경영관리·전략") 제거).

- [ ] **Step 7: `npx tsc --noEmit` → 0 errors, Commit**

```powershell
git add -A
git commit -m "feat: 업무·프로젝트 도메인 상수, warn 토큰, 내비 항목"
```

---

### Task 4: 업무관리 페이지 (/work)

**Files:**
- Create: `src/app/(app)/work/page.tsx`, `src/components/WorkStatusBadge.tsx`

**Interfaces:**
- Consumes: `WORK_TABS`/`WORK_STATUS_LABELS`/`WorkStatus`(Task 3), `unitCodesForCorp`, `UnitTag`, `ErrorNotice`, server `createClient`.
- Produces: `WorkStatusBadge({ status })` — Task 5 대시보드에서 재사용.

- [ ] **Step 1: `src/components/WorkStatusBadge.tsx`**

```tsx
import { WORK_STATUS_LABELS, type WorkStatus } from "@/lib/work";

const styles: Record<WorkStatus, string> = {
  hold: "bg-white/10 text-dim",
  waiting: "bg-white/10 text-muted",
  in_progress: "bg-mint/15 text-mint",
  review_pending: "bg-warn/15 text-warn",
  report_pending: "bg-warn/15 text-warn",
  closed: "bg-ok/15 text-ok",
};

export default function WorkStatusBadge({ status }: { status: WorkStatus }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {WORK_STATUS_LABELS[status]}
    </span>
  );
}
```

- [ ] **Step 2: `src/app/(app)/work/page.tsx`**

```tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { unitCodesForCorp } from "@/lib/corp";
import { WORK_TABS, type WorkStatus } from "@/lib/work";
import ErrorNotice from "@/components/ErrorNotice";
import UnitTag from "@/components/UnitTag";
import WorkStatusBadge from "@/components/WorkStatusBadge";

export default async function WorkPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; corp?: string }>;
}) {
  const { tab = "active", corp = "ALL" } = await searchParams;
  const activeTab = WORK_TABS.find((t) => t.key === tab) ?? WORK_TABS[0];
  const supabase = await createClient();

  let query = supabase
    .from("work_items")
    .select("*")
    .in("status", [...activeTab.statuses])
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (corp !== "ALL")
    query = query.in("business_unit_code", [...unitCodesForCorp(corp), "전사"]);

  const { data: items, error } = await query;

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold">업무관리</h1>
        <p className="text-xs text-muted">노션 Daily Work Report 이관 데이터 · 읽기 전용</p>
      </div>

      <div className="mb-4 flex gap-1 border-b border-line">
        {WORK_TABS.map((t) => (
          <Link
            key={t.key}
            href={`/work?tab=${t.key}&corp=${corp}`}
            className={`px-4 py-2 text-sm ${
              activeTab.key === t.key
                ? "border-b-2 border-mint font-semibold text-mint"
                : "text-muted hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {error ? (
        <ErrorNotice message="업무 목록을 불러오지 못했습니다 — 연결을 확인해 주세요." />
      ) : !items || items.length === 0 ? (
        <p className="py-10 text-center text-sm text-dim">해당하는 업무가 없습니다.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">상태</th>
                <th className="px-4 py-2.5 font-medium">제목</th>
                <th className="px-4 py-2.5 font-medium">태그</th>
                <th className="px-4 py-2.5 font-medium">사업부</th>
                <th className="px-4 py-2.5 font-medium">진행 주체</th>
                <th className="px-4 py-2.5 font-medium">담당</th>
                <th className="px-4 py-2.5 font-medium">기한</th>
              </tr>
            </thead>
            <tbody>
              {items.map((w) => (
                <tr key={w.id} className="border-t border-line bg-panel align-top hover:bg-white/[0.03]">
                  <td className="px-4 py-2.5">
                    <WorkStatusBadge status={w.status as WorkStatus} />
                  </td>
                  <td className="max-w-md px-4 py-2.5">
                    <div>{w.title}</div>
                    {w.detail && (
                      <div className="mt-0.5 line-clamp-2 text-xs text-dim">{w.detail}</div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted">{w.tag ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    <UnitTag code={w.business_unit_code} />
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted">{w.progress_owner ?? "—"}</td>
                  <td className="max-w-40 truncate px-4 py-2.5 text-xs text-muted">
                    {w.assigned_to ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-muted">
                    {w.due_date ?? "—"}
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

- [ ] **Step 3: `npx tsc --noEmit` → 0 / `npm test` → 11 PASS, Commit**

```powershell
git add -A
git commit -m "feat: 업무관리 페이지 - 탭/법인 필터/상태 배지"
```

주의: `UnitTag`는 code가 '전사'일 때 `unitLabel`이 그대로 '전사'를 반환하므로 추가 처리 불필요.

---

### Task 5: 프로젝트 페이지 (/projects)

**Files:**
- Create: `src/app/(app)/projects/page.tsx`

**Interfaces:**
- Consumes: `PROJECT_STATUS_LABELS`/`PRIORITY_LABELS`/`ProjectStatus`(Task 3), `CORPORATIONS`, `ErrorNotice`, server `createClient`.

- [ ] **Step 1: `src/app/(app)/projects/page.tsx`**

```tsx
import { createClient } from "@/lib/supabase/server";
import { CORPORATIONS } from "@/lib/corp";
import {
  PROJECT_STATUS_LABELS,
  PRIORITY_LABELS,
  type ProjectStatus,
} from "@/lib/work";
import ErrorNotice from "@/components/ErrorNotice";

const statusStyles: Record<ProjectStatus, string> = {
  waiting: "bg-white/10 text-muted",
  active: "bg-mint/15 text-mint",
  delayed: "bg-alert/15 text-alert",
  done: "bg-ok/15 text-ok",
  hold: "bg-warn/15 text-warn",
};

const priorityStyles: Record<string, string> = {
  P1: "bg-alert/15 text-alert",
  P2: "bg-warn/15 text-warn",
  P3: "bg-mint/15 text-mint",
  P4: "bg-white/10 text-dim",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ corp?: string }>;
}) {
  const { corp = "ALL" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select("*")
    .order("priority", { ascending: true })
    .order("created_at", { ascending: false });
  if (corp !== "ALL") query = query.in("corporation_code", [corp, "ALL"]);

  const { data: projects, error } = await query;
  const corpName = (code: string) =>
    code === "ALL" ? "공통" : CORPORATIONS.find((c) => c.code === code)?.nameKo ?? code;

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold">프로젝트</h1>
        <p className="text-xs text-muted">
          법인별 전략 프로젝트 · 목표기한은 노션에 없어 비어 있음 (추후 입력 권장)
        </p>
      </div>

      {error ? (
        <ErrorNotice message="프로젝트 목록을 불러오지 못했습니다 — 연결을 확인해 주세요." />
      ) : !projects || projects.length === 0 ? (
        <p className="py-10 text-center text-sm text-dim">해당하는 프로젝트가 없습니다.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">우선순위</th>
                <th className="px-4 py-2.5 font-medium">프로젝트명</th>
                <th className="px-4 py-2.5 font-medium">법인</th>
                <th className="px-4 py-2.5 font-medium">분류</th>
                <th className="px-4 py-2.5 font-medium">상태</th>
                <th className="px-4 py-2.5 font-medium">담당</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-t border-line bg-panel align-top hover:bg-white/[0.03]">
                  <td className="px-4 py-2.5">
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityStyles[p.priority]}`}
                    >
                      {p.priority} {PRIORITY_LABELS[p.priority]}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-2.5">
                    <div className="font-medium">{p.name}</div>
                    {p.note && (
                      <div className="mt-0.5 line-clamp-2 text-xs text-dim">{p.note}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">
                    {corpName(p.corporation_code)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{p.category}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyles[p.status as ProjectStatus]}`}
                    >
                      {PROJECT_STATUS_LABELS[p.status as ProjectStatus]}
                    </span>
                  </td>
                  <td className="max-w-48 px-4 py-2.5 text-xs text-muted">{p.owner ?? "—"}</td>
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

- [ ] **Step 2: `npx tsc --noEmit` → 0 / `npm test` → 11 PASS, Commit**

```powershell
git add -A
git commit -m "feat: 프로젝트 페이지 - 우선순위/상태/법인 필터"
```

---

### Task 6: 대시보드 개편

**Files:**
- Modify: `src/app/(app)/page.tsx`, `src/components/dashboard/KpiSection.tsx`, `src/components/dashboard/SideWidgets.tsx`

**Interfaces:**
- Consumes: `WorkStatusBadge`(Task 4), `WORK_STATUS_LABELS`. `SideWidgets` props가 변경됨(아래 정본): tasks 제거, reviewItems/reviewCount/dueSoon 추가.

- [ ] **Step 1: `KpiSection.tsx` — 빈 상태 추가.** `export default function KpiSection` 본문 최상단, `const latest = ...` 계산 직후에 삽입:

```tsx
  if (kpis.length === 0) {
    return (
      <section>
        <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">핵심 지표</h2>
        <div className="rounded-xl border border-line bg-panel p-6 text-sm text-dim">
          KPI 수치가 아직 없습니다 — 월별 실적 입력 후 표시됩니다.
        </div>
      </section>
    );
  }
```

- [ ] **Step 2: `SideWidgets.tsx` 전체 교체**

```tsx
import Link from "next/link";
import UnitTag from "@/components/UnitTag";
import WorkStatusBadge from "@/components/WorkStatusBadge";
import type { WorkStatus } from "@/lib/work";

export type PendingApproval = { id: string; title: string; business_unit_code: string };
export type WorkItemLite = {
  id: string;
  title: string;
  business_unit_code: string;
  status: string;
  due_date: string | null;
};

export default function SideWidgets({
  pending,
  pendingCount,
  reviewItems,
  reviewCount,
  dueSoon,
  corp,
}: {
  pending: PendingApproval[];
  pendingCount: number;
  reviewItems: WorkItemLite[];
  reviewCount: number;
  dueSoon: WorkItemLite[];
  corp: string;
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-line bg-panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-wide text-muted">실장 검토·보고 대기</h2>
          <span className="font-mono text-xl font-semibold text-warn">{reviewCount}</span>
        </div>
        {reviewItems.length === 0 ? (
          <p className="text-sm text-dim">검토 대기 건이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {reviewItems.map((w) => (
              <li key={w.id} className="flex items-center gap-2 text-[13px]">
                <span className="truncate">{w.title}</span>
                <span className="ml-auto flex-none">
                  <WorkStatusBadge status={w.status as WorkStatus} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/work?tab=review&corp=${corp}`} className="mt-3 block text-xs text-mint hover:underline">
          업무관리 열기 →
        </Link>
      </section>

      <section className="rounded-xl border border-line bg-panel p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold tracking-wide text-muted">결재 대기</h2>
          <span className="font-mono text-xl font-semibold text-mint">{pendingCount}</span>
        </div>
        {pending.length === 0 ? (
          <p className="text-sm text-dim">대기 중인 결재가 없습니다.</p>
        ) : (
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
        )}
        <Link href={`/approvals?tab=pending&corp=${corp}`} className="mt-3 block text-xs text-mint hover:underline">
          결재함 열기 →
        </Link>
      </section>

      <section className="rounded-xl border border-line bg-panel p-5">
        <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">기한 임박 업무</h2>
        {dueSoon.length === 0 ? (
          <p className="text-sm text-dim">기한이 임박한 업무가 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {dueSoon.map((w) => (
              <li key={w.id} className="flex items-center gap-2 text-[13px]">
                <span className="truncate">{w.title}</span>
                <span className="ml-auto flex flex-none items-center gap-2">
                  {w.due_date && (
                    <span className="font-mono text-[10.5px] text-dim">{w.due_date.slice(5)}</span>
                  )}
                  <UnitTag code={w.business_unit_code} />
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href={`/work?tab=active&corp=${corp}`} className="mt-3 block text-xs text-mint hover:underline">
          전체 업무 보기 →
        </Link>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: `src/app/(app)/page.tsx` — tasks 쿼리 제거, work 쿼리 2개 추가.** 쿼리 블록을 아래로 교체:

```tsx
  const units = [...unitCodesForCorp(corp), "전사"];
  const supabase = await createClient();

  let riskQ = supabase.from("risks").select("*").eq("status", "open");
  let pendQ = supabase
    .from("approvals")
    .select("id,title,business_unit_code", { count: "exact" })
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(5);
  let reviewQ = supabase
    .from("work_items")
    .select("id,title,business_unit_code,status,due_date", { count: "exact" })
    .in("status", ["review_pending", "report_pending"])
    .order("created_at", { ascending: false })
    .limit(5);
  let dueQ = supabase
    .from("work_items")
    .select("id,title,business_unit_code,status,due_date")
    .not("status", "eq", "closed")
    .not("due_date", "is", null)
    .order("due_date", { ascending: true })
    .limit(5);
  if (corp !== "ALL") {
    riskQ = riskQ.in("business_unit_code", units);
    pendQ = pendQ.in("business_unit_code", units);
    reviewQ = reviewQ.in("business_unit_code", units);
    dueQ = dueQ.in("business_unit_code", units);
  }

  const [kpiRes, riskRes, pendRes, reviewRes, dueRes] = await Promise.all([
    supabase.from("kpi_snapshots").select("*"),
    riskQ,
    pendQ,
    reviewQ,
    dueQ,
  ]);

  if (kpiRes.error || riskRes.error || pendRes.error || reviewRes.error || dueRes.error) {
    return (
      <ErrorNotice message="대시보드 데이터를 불러오지 못했습니다 — 연결을 확인해 주세요." />
    );
  }
```

`SideWidgets` 호출을 아래로 교체 (TaskItem import 제거, WorkItemLite import 추가):

```tsx
        <SideWidgets
          pending={(pendRes.data ?? []) as PendingApproval[]}
          pendingCount={pendRes.count ?? 0}
          reviewItems={(reviewRes.data ?? []) as WorkItemLite[]}
          reviewCount={reviewRes.count ?? 0}
          dueSoon={(dueRes.data ?? []) as WorkItemLite[]}
          corp={corp}
        />
```

- [ ] **Step 4: `npx tsc --noEmit` → 0 / `npm test` → 11 PASS / `npm run build` → 성공, Commit**

```powershell
git add -A
git commit -m "feat: 대시보드 개편 - 검토 대기/기한 임박 위젯, KPI 빈 상태"
```

---

### Task 7: (컨트롤러 수행) 최종 검증

브라우저(로그인 세션)로: /work 4개 탭 건수(34/31/6/61), 법인 필터, /projects 13건·법인 필터, 대시보드(검토 대기 31, 결재 대기 0 문구, 기한 임박, 리스크 3건, KPI 빈 상태), 사이드바 결재함 배지 사라짐(0) 확인.

## Self-Review 기록

- 스펙 커버리지: 매핑 규칙→T1 스크립트, 삭제→T1 스키마 SQL 하단, 화면 3종→T4·5·6, 상태 라벨→T3, 검증→T2·T7. 누락 없음.
- 타입 일관성: `WorkStatus`/`WORK_TABS`(T3) ↔ T4 `WorkStatusBadge`·page, T6 `WorkItemLite.status as WorkStatus` 일치. `SideWidgets` 신규 시그니처는 T6 Step 2가 정본이고 page.tsx 교체(T6 Step 3)와 동일 키.
- 주의: T6에서 기존 `TaskItem`/`tasks` 참조가 남으면 tsc가 잡는다(테이블 drop보다 먼저 코드 제거 필요 없음 — 코드가 tasks를 더 이상 조회하지 않으므로 안전).
