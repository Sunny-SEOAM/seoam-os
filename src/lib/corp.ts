export const CORPORATIONS = [
  { code: "ALL", nameKo: "전사 통합", nameEn: "ALL" },
  { code: "KR", nameKo: "한국법인", nameEn: "SEOAM KOREA" },
  { code: "JP", nameKo: "일본법인", nameEn: "SUZUKI SEIKI JAPAN" },
  { code: "CN", nameKo: "중국법인", nameEn: "SUZUKI SEIKI CHINA · SUZUTOYO CHINA" },
];

export const BUSINESS_UNITS = [
  { code: "SEOAM", name: "SEOAM 한국본사", corp: "KR" },
  { code: "SSJM", name: "SUZUKI SEIKI 일본MD", corp: "JP" },
  { code: "SSCF", name: "SUZUKI SEIKI 중국FA", corp: "CN" },
  { code: "SSCM", name: "SUZUKI SEIKI 중국MD", corp: "CN" },
  { code: "STCF", name: "SUZUTOYO 중국FA", corp: "CN" },
  { code: "ALL", name: "전사", corp: "ALL" },
];

export function unitCodesForCorp(corp: string): string[] {
  if (corp === "ALL") return BUSINESS_UNITS.map((u) => u.code);
  return BUSINESS_UNITS.filter((u) => u.corp === corp || u.code === "ALL").map(
    (u) => u.code
  );
}

export function unitLabel(code: string): string {
  return code === "ALL" ? "전사" : code;
}
