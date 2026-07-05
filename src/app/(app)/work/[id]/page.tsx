import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import UnitTag from "@/components/UnitTag";
import ErrorNotice from "@/components/ErrorNotice";
import WorkStatusBadge from "@/components/WorkStatusBadge";
import NotionContent from "@/components/NotionContent";
import type { WorkStatus } from "@/lib/work";

export default async function WorkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ corp?: string }>;
}) {
  const { id } = await params;
  const { corp = "ALL" } = await searchParams;
  const supabase = await createClient();
  const { data: w, error } = await supabase
    .from("work_items")
    .select("*")
    .eq("id", id)
    .single();

  if (error && error.code !== "PGRST116") {
    return <ErrorNotice message="업무 정보를 불러오지 못했습니다 — 연결을 확인해 주세요." />;
  }
  if (!w) notFound();

  let relatedUnits: string[] = [];
  try {
    if (w.related_units) relatedUnits = JSON.parse(w.related_units);
  } catch {}

  return (
    <div className="max-w-2xl space-y-5">
      <Link href={`/work?corp=${corp}`} className="text-sm text-muted hover:text-fg">
        ← 업무관리
      </Link>

      <div className="rounded-xl border border-line bg-panel p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h1 className="text-lg font-bold">{w.title}</h1>
          <WorkStatusBadge status={w.status as WorkStatus} />
        </div>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-xs text-dim">태그</dt>
            <dd>{w.tag ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">사업부</dt>
            <dd className="mt-0.5 flex flex-wrap items-center gap-1.5">
              <UnitTag code={w.business_unit_code} />
              {relatedUnits.map((u) => (
                <span key={u} className="rounded border border-line px-1.5 py-0.5 text-[10.5px] text-dim">
                  {u}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-dim">진행 주체</dt>
            <dd>{w.progress_owner ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">담당</dt>
            <dd>{w.assigned_to ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">요청일</dt>
            <dd className="font-mono text-xs">{w.requested_at ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-dim">완료 예정일</dt>
            <dd className="font-mono text-xs">{w.due_date ?? "—"}</dd>
          </div>
        </dl>
        {w.detail && (
          <div className="mt-5 whitespace-pre-wrap border-t border-line pt-4 text-sm leading-relaxed">
            {w.detail}
          </div>
        )}
      </div>

      {w.content && (
        <div className="rounded-xl border border-line bg-panel p-6">
          <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">노션 본문</h2>
          <NotionContent markdown={w.content} />
        </div>
      )}

      {w.notion_url && (
        <a
          href={w.notion_url}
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
