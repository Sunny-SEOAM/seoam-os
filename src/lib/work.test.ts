import { describe, it, expect } from "vitest";
import { WORK_TABS, WORK_STATUS_LABELS, PROJECT_STATUS_LABELS, PRIORITY_LABELS } from "./work";

describe("WORK_TABS", () => {
  it("6개 상태를 정확히 한 번씩 커버한다", () => {
    const all = WORK_TABS.flatMap((t) => [...t.statuses]).sort();
    expect(all).toEqual(
      ["closed", "hold", "in_progress", "report_pending", "review_pending", "waiting"]
    );
  });
});

describe("labels", () => {
  it("모든 업무 상태에 한국어 라벨이 있다", () => {
    for (const s of ["hold", "waiting", "in_progress", "review_pending", "report_pending", "closed"] as const) {
      expect(WORK_STATUS_LABELS[s]).toBeTruthy();
    }
    expect(WORK_STATUS_LABELS.review_pending).toBe("실장 검토 대기");
  });
  it("프로젝트 상태·우선순위 라벨", () => {
    expect(PROJECT_STATUS_LABELS.delayed).toBe("지연");
    expect(PRIORITY_LABELS.P1).toBe("긴급");
  });
});
