import { describe, it, expect } from "vitest";
import { validateDecision } from "./approvals";

describe("validateDecision", () => {
  it("대기 → 승인은 의견 없이 허용", () => {
    expect(validateDecision("pending", "approved", "")).toEqual({ ok: true });
  });
  it("대기 → 반려는 의견 필수", () => {
    const r = validateDecision("pending", "rejected", "  ");
    expect(r).toEqual({ ok: false, error: "반려 시 의견을 입력해 주세요." });
  });
  it("대기 → 반려 + 의견은 허용", () => {
    expect(validateDecision("pending", "rejected", "예산 부족")).toEqual({ ok: true });
  });
  it("이미 처리된 건은 재처리 불가", () => {
    expect(validateDecision("approved", "rejected", "x")).toEqual({
      ok: false,
      error: "이미 처리된 결재입니다.",
    });
    expect(validateDecision("rejected", "approved", "")).toEqual({
      ok: false,
      error: "이미 처리된 결재입니다.",
    });
  });
});
