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
  if (tab === "mine")
    query = query.eq("requester_id", user?.id ?? "00000000-0000-0000-0000-000000000000");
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
