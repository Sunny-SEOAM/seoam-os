export type NavItem = { label: string; href: string; implemented: boolean };
export type NavGroup = { label: string; items: NavItem[] };

const soon = (label: string): NavItem => ({
  label,
  href: `/coming-soon?m=${encodeURIComponent(label)}`,
  implemented: false,
});

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "홈",
    items: [
      { label: "경영 대시보드", href: "/", implemented: true },
      { label: "결재함", href: "/approvals", implemented: true },
      { label: "업무관리", href: "/work", implemented: true },
    ],
  },
  {
    label: "경영",
    items: [{ label: "프로젝트", href: "/projects", implemented: true }, soon("거버넌스·법무"), soon("보고·리포팅")],
  },
  {
    label: "사업운영",
    items: [
      soon("영업·수주"),
      soon("구매·조달"),
      soon("생산·품질"),
      soon("설비·자산"),
      soon("물류·재고"),
    ],
  },
  { label: "지원", items: [soon("재무·회계"), soon("인사·노무")] },
  { label: "공통", items: [soon("회의·문서")] },
  { label: "시스템", items: [soon("시스템 관리")] },
];
