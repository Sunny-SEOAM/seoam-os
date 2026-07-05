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
                    <Link href={`/work/${w.id}?corp=${corp}`} className="hover:text-mint">
                      {w.title}
                    </Link>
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
