import { describe, it, expect } from "vitest";
import { unitCodesForCorp, unitLabel } from "./corp";

describe("unitCodesForCorp", () => {
  it("한국법인은 SEOAM + 전사(ALL)", () => {
    expect(unitCodesForCorp("KR").sort()).toEqual(["ALL", "SEOAM"]);
  });
  it("중국법인은 SSCF/SSCM/STCF + 전사", () => {
    expect(unitCodesForCorp("CN").sort()).toEqual(["ALL", "SSCF", "SSCM", "STCF"]);
  });
  it("전사 통합은 모든 사업부", () => {
    expect(unitCodesForCorp("ALL")).toHaveLength(6);
  });
});

describe("unitLabel", () => {
  it("ALL은 '전사'로 표시", () => {
    expect(unitLabel("ALL")).toBe("전사");
    expect(unitLabel("SSJM")).toBe("SSJM");
  });
});
