export type WorkStatus =
  | "hold" | "waiting" | "in_progress" | "review_pending" | "report_pending" | "closed";

export const WORK_STATUS_LABELS: Record<WorkStatus, string> = {
  hold: "대기(홀딩)",
  waiting: "대기",
  in_progress: "진행중",
  review_pending: "실장 검토 대기",
  report_pending: "보고 대기",
  closed: "종결",
};

export const WORK_TABS = [
  { key: "active", label: "진행 중", statuses: ["in_progress"] },
  { key: "review", label: "검토·보고 대기", statuses: ["review_pending", "report_pending"] },
  { key: "waiting", label: "대기", statuses: ["hold", "waiting"] },
  { key: "closed", label: "종결", statuses: ["closed"] },
] as const;

export type ProjectStatus = "waiting" | "active" | "delayed" | "done" | "hold";

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  waiting: "대기",
  active: "진행중",
  delayed: "지연",
  done: "완료",
  hold: "보류",
};

export const PRIORITY_LABELS: Record<string, string> = {
  P1: "긴급",
  P2: "높음",
  P3: "보통",
  P4: "낮음",
};

export const PLAN_VALUE_LABELS: Record<string, string> = {
  high: "높음",
  mid: "중간",
  low: "낮음",
};
