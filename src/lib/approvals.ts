export type ApprovalStatus = "pending" | "approved" | "rejected";
export type Decision = "approved" | "rejected";

export const APPROVAL_TYPES: Record<string, string> = {
  expense: "지출",
  contract: "계약",
  hr: "인사",
  etc: "기타",
};

export const STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: "대기",
  approved: "승인",
  rejected: "반려",
};

export function validateDecision(
  current: ApprovalStatus,
  decision: Decision,
  comment: string
): { ok: true } | { ok: false; error: string } {
  if (current !== "pending") {
    return { ok: false, error: "이미 처리된 결재입니다." };
  }
  if (decision === "rejected" && comment.trim() === "") {
    return { ok: false, error: "반려 시 의견을 입력해 주세요." };
  }
  return { ok: true };
}
