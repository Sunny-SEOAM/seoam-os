import { STATUS_LABELS, type ApprovalStatus } from "@/lib/approvals";

const styles: Record<ApprovalStatus, string> = {
  pending: "bg-mint/15 text-mint",
  approved: "bg-ok/15 text-ok",
  rejected: "bg-alert/15 text-alert",
};

export default function StatusBadge({ status }: { status: ApprovalStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
