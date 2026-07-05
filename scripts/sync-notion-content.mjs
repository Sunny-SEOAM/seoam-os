// 노션 페이지 본문(work_items·projects) → markdown 변환 → content 컬럼 UPDATE SQL 생성
// 실행: node scripts/sync-notion-content.mjs
// 산출물: supabase/migration-003-content-data.sql
import { readFileSync, writeFileSync } from "node:fs";
import { Client } from "@notionhq/client";
import { NotionToMarkdown } from "notion-to-md";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);

if (!env.NOTION_TOKEN) {
  console.error("NOTION_TOKEN이 .env.local에 없습니다");
  process.exit(1);
}

const WORK_ITEM_FILES = [
  "supabase/migration-data/work_items_batch1.json",
  "supabase/migration-data/work_items_batch2.json",
  "supabase/migration-data/work_items_batch3.json",
];
const PROJECT_FILE = "supabase/migration-data/projects.json";
const OUT_FILE = "supabase/migration-003-content-data.sql";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// URL 마지막 경로 세그먼트(32자 hex)를 페이지 ID로 추출
function extractPageId(url) {
  const clean = String(url).split(/[?#]/)[0];
  const seg = clean.split("/").pop() ?? "";
  const match = seg.match(/[0-9a-f]{32}$/i);
  return match ? match[0] : null;
}

const workItems = WORK_ITEM_FILES.flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
const projects = JSON.parse(readFileSync(PROJECT_FILE, "utf8"));

// 페이지 구분: work_items JSON들의 url 집합 vs projects JSON의 url 집합
const workUrlSet = new Set(workItems.map((it) => it.url));
const projectUrlSet = new Set(projects.map((p) => p.url));

function tableForUrl(url) {
  if (workUrlSet.has(url)) return "work_items";
  if (projectUrlSet.has(url)) return "projects";
  return null;
}

const items = [
  ...workItems.map((it) => ({ url: it.url, title: it.title, table: "work_items" })),
  ...projects.map((p) => ({ url: p.url, title: p.name, table: "projects" })),
].map((it) => ({ ...it, table: tableForUrl(it.url) ?? it.table }));

const notion = new Client({ auth: env.NOTION_TOKEN });
const n2m = new NotionToMarkdown({ notionClient: notion });

n2m.setCustomTransformer("toggle", async (block) => {
  const title = (block.toggle?.rich_text ?? []).map((t) => t.plain_text).join("");
  const mdBlocks = await n2m.pageToMarkdown(block.id);
  const children = n2m.toMarkdownString(mdBlocks)?.parent ?? "";
  return `#### ${title}\n\n${children}`;
});

const mediaTransformer = async () => "*[이미지·첨부 — 노션 원본에서 확인]*";
n2m.setCustomTransformer("image", mediaTransformer);
n2m.setCustomTransformer("file", mediaTransformer);
n2m.setCustomTransformer("pdf", mediaTransformer);
n2m.setCustomTransformer("video", mediaTransformer);

const childTransformer = async () => "*[하위 페이지/DB — 노션 원본에서 확인]*";
n2m.setCustomTransformer("child_database", childTransformer);
n2m.setCustomTransformer("child_page", childTransformer);

// 페이지 하나를 최대 3회 재시도하며 markdown으로 변환
async function fetchPageMarkdown(pageId) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const mdBlocks = await n2m.pageToMarkdown(pageId);
      const mdString = n2m.toMarkdownString(mdBlocks);
      return mdString?.parent ?? "";
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(300 * attempt);
    }
  }
  throw lastErr;
}

const esc = (s) => s.replace(/'/g, "''");

const updateLines = [];
let workCount = 0;
let projectCount = 0;
let emptyCount = 0;
let failCount = 0;

for (let i = 0; i < items.length; i++) {
  const item = items[i];
  console.log(`[${i + 1}/${items.length}] ${item.title}...`);

  const pageId = extractPageId(item.url);
  if (!pageId) {
    console.warn(`  경고: URL에서 페이지 ID를 추출할 수 없어 건너뜀 (${item.url})`);
    failCount++;
    continue;
  }
  if (!item.table) {
    console.warn(`  경고: work_items/projects URL 집합에 없어 건너뜀 (${item.url})`);
    failCount++;
    continue;
  }

  try {
    const content = await fetchPageMarkdown(pageId);
    await sleep(150);

    const trimmed = (content ?? "").trim();
    if (!trimmed) {
      emptyCount++;
      continue;
    }

    updateLines.push(
      `update ${item.table} set content = '${esc(content)}' where notion_url = '${esc(item.url)}';`
    );
    if (item.table === "work_items") workCount++;
    else projectCount++;
  } catch (err) {
    console.warn(`  경고: 변환 실패로 건너뜀 (${item.title}): ${err?.message ?? err}`);
    failCount++;
    await sleep(150);
  }
}

const sql = `-- 자동 생성: node scripts/sync-notion-content.mjs — 노션 본문 이관 (재실행 시 안전: 단순 UPDATE)
begin;
${updateLines.join("\n")}
commit;
`;
writeFileSync(OUT_FILE, sql);

console.log(
  `OK: work_items ${workCount}건 / projects ${projectCount}건 / 본문 없음 ${emptyCount}건 / 실패 ${failCount}건`
);
