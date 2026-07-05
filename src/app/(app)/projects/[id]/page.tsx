import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ErrorNotice from "@/components/ErrorNotice";
import NotionContent from "@/components/NotionContent";
import { CORPORATIONS } from "@/lib/corp";
import {
  PROJECT_STATUS_LABELS,
  PRIORITY_LABELS,
  PLAN_VALUE_LABELS,
  type ProjectStatus,
} from "@/lib/work";

const statusStyles: Record<ProjectStatus, string> = {
  waiting: "bg-white/10 text-muted",
  active: "bg-mint/15 text-mint",
  delayed: "bg-alert/15 text-alert",
  done: "bg-ok/15 text-ok",
  hold: "bg-warn/15 text-warn",
};

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ corp?: string }>;
}) {
  const { id } = await params;
  const { corp = "ALL" } = await searchParams;
  const supabase = await createClient();
  const { data: p, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  if (error && error.code !== "PGRST116") {
    return <ErrorNotice message="프로젝트 정보를 불러오지 못했습니다 — 연결을 확인해 주세요." />;
  }
  if (!p) notFound();

  const corpName =
    p.corporation_code === "ALL"
      ? "공통"
      : CORPORATIONS.find((c) => c.code === p.corporation_code)?.nameKo ?? p.corporation_code;

  return (
    <div className="max-w-2xl space-y-5">
      <Link href={`/projects?corp=${corp}`} className="text-sm text-muted hover:text-fg">
        ← 프로젝트
      </Link>

      <div className="rounded-xl border border-line bg-panel p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold">{p.name}</h1>
          <span
            className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyles[p.status as ProjectStatus]}`}
          >
            {PROJECT_STATUS_LABELS[p.status as ProjectStatus]}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-dim">우선순위</dt>
            <dd>
              {p.priority} {PRIORITY_LABELS[p.priority]}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-dim">법인</dt>
            <dd>{corpName}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">분류</dt>
            <dd>{p.category}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">PRD/PLAN 발전가치</dt>
            <dd>{p.plan_value ? PLAN_VALUE_LABELS[p.plan_value] : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">담당</dt>
            <dd>{p.owner ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">목표기한</dt>
            <dd className="font-mono text-xs">{p.due_date ?? "미입력"}</dd>
          </div>
        </dl>
        {p.note && (
          <div className="mt-5 whitespace-pre-wrap border-t border-line pt-4 text-sm leading-relaxed">
            {p.note}
          </div>
        )}
      </div>

      {p.content && (
        <div className="rounded-xl border border-line bg-panel p-6">
          <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">노션 본문</h2>
          <NotionContent markdown={p.content} />
        </div>
      )}

      {p.notion_url && (
        <a
          href={p.notion_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-md border border-line bg-panel2 px-4 py-2 text-sm text-muted hover:border-mint/40 hover:text-mint"
        >
          노션 원본 열기 ↗
        </a>
      )}
    </div>
  );
}
