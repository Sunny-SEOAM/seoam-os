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
