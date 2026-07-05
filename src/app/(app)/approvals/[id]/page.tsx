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
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ corp?: string }>;
}) {
  const { id } = await params;
  const { corp } = await searchParams;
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
        <DecisionForm approvalId={a.id} corp={corp ?? "ALL"} />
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
