import { createClient } from "@/lib/supabase/server";
import { unitCodesForCorp, CORPORATIONS } from "@/lib/corp";
import ErrorNotice from "@/components/ErrorNotice";
import KpiSection, { type Kpi } from "@/components/dashboard/KpiSection";
import RiskList, { type Risk } from "@/components/dashboard/RiskList";
import SideWidgets, {
  type PendingApproval,
  type TaskItem,
} from "@/components/dashboard/SideWidgets";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ corp?: string }>;
}) {
  const { corp = "ALL" } = await searchParams;
  const units = [...unitCodesForCorp(corp), "전사"];
  const supabase = await createClient();

  let riskQ = supabase.from("risks").select("*").eq("status", "open");
  let taskQ = supabase.from("tasks").select("*").eq("done", false).order("due_date");
  let pendQ = supabase
    .from("approvals")
    .select("id,title,business_unit_code", { count: "exact" })
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(5);
  if (corp !== "ALL") {
    riskQ = riskQ.in("business_unit_code", units);
    taskQ = taskQ.in("business_unit_code", units);
    pendQ = pendQ.in("business_unit_code", units);
  }

  const [kpiRes, riskRes, taskRes, pendRes] = await Promise.all([
    supabase.from("kpi_snapshots").select("*"),
    riskQ,
    taskQ,
    pendQ,
  ]);

  if (kpiRes.error || riskRes.error || taskRes.error || pendRes.error) {
    return (
      <ErrorNotice message="대시보드 데이터를 불러오지 못했습니다 — 연결을 확인해 주세요." />
    );
  }

  const corpName = CORPORATIONS.find((c) => c.code === corp);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold">경영 대시보드</h1>
        <p className="text-xs text-muted">
          {corpName?.nameKo}
          {corpName && corpName.code !== "ALL" && (
            <span className="ml-2 text-dim">{corpName.nameEn}</span>
          )}
        </p>
      </div>
      <div className="grid grid-cols-[1fr_320px] items-start gap-5">
        <div className="space-y-5">
          <KpiSection kpis={(kpiRes.data ?? []) as Kpi[]} corp={corp} />
          <RiskList risks={(riskRes.data ?? []) as Risk[]} />
        </div>
        <SideWidgets
          pending={(pendRes.data ?? []) as PendingApproval[]}
          pendingCount={pendRes.count ?? 0}
          tasks={(taskRes.data ?? []) as TaskItem[]}
          corp={corp}
        />
      </div>
    </div>
  );
}
