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
