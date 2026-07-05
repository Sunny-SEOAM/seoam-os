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
