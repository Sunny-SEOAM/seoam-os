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
-- ⚠️ 일회성 데이터 이관 — 이미 적용됨 (2026-07-05). 재실행 시 전체 행이 중복됨. 재실행 금지.
begin;
insert into work_items (title, detail, tag, business_unit_code, related_units, assigned_to, status, progress_owner, requested_at, due_date, notion_url, created_at) values
${workRows.join(",\n")};

insert into projects (name, status, corporation_code, category, priority, owner, note, plan_value, due_date, notion_url, created_at) values
${projRows.join(",\n")};

insert into risks (title, level, business_unit_code, status, note) values
  ('난사덴소 프로젝트 원가 검증 지연', 'high', 'SSCF', 'open', '200만 위안 규모. 요청 자료(5개 카테고리) 회신 지연 중'),
  ('량한펑 노동계약 분쟁', 'high', 'SSCF', 'open', '협상적 합의해지 방향. 서면 업무지시·증거보전 원칙 유지'),
  ('불산법인 실적 부진 — 경영정상화 필요', 'high', 'SSCF', 'open', '매출·수주·원가절감·손익개선 계획 진행 중');
commit;
`;
writeFileSync("supabase/migration-002-data.sql", sql);
console.log(`OK: work_items ${workRows.length}, projects ${projRows.length}, risks 3`);
