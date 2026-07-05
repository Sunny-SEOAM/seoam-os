import { CORPORATIONS } from "@/lib/corp";

export type Kpi = {
  corporation_code: string;
  metric: string;
  period: string;
  value: number;
  unit: string;
};

const METRIC_LABELS: Record<string, string> = {
  revenue: "매출",
  orders: "수주",
  op_profit: "영업이익",
};

const nf = new Intl.NumberFormat("ko-KR");

export default function KpiSection({ kpis, corp }: { kpis: Kpi[]; corp: string }) {
  const latest = [...kpis].map((k) => k.period).sort().at(-1);

  if (kpis.length === 0) {
    return (
      <section>
        <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">핵심 지표</h2>
        <div className="rounded-xl border border-line bg-panel p-6 text-sm text-dim">
          KPI 수치가 아직 없습니다 — 월별 실적 입력 후 표시됩니다.
        </div>
      </section>
    );
  }

  const rows = kpis.filter((k) => k.period === latest);
  const scoped = corp === "ALL" ? rows : rows.filter((k) => k.corporation_code === corp);

  const totals = Object.keys(METRIC_LABELS).map((metric) => ({
    metric,
    value: scoped.filter((k) => k.metric === metric).reduce((s, k) => s + Number(k.value), 0),
  }));

  return (
    <section>
      <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">
        핵심 지표 <span className="font-mono text-xs text-dim">{latest ?? "-"}</span>
      </h2>
      <div className="grid grid-cols-3 gap-4">
        {totals.map((t) => (
          <div key={t.metric} className="rounded-xl border border-line bg-panel p-5">
            <div className="text-xs text-muted">{METRIC_LABELS[t.metric]}</div>
            <div className="mt-1 font-mono text-2xl font-semibold text-fg">
              {nf.format(t.value)}
              <span className="ml-1 text-xs font-normal text-dim">백만원</span>
            </div>
          </div>
        ))}
      </div>

      {corp === "ALL" && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">법인</th>
                {Object.values(METRIC_LABELS).map((l) => (
                  <th key={l} className="px-4 py-2.5 text-right font-medium">
                    {l} (백만원)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CORPORATIONS.filter((c) => c.code !== "ALL").map((c) => (
                <tr key={c.code} className="border-t border-line bg-panel">
                  <td className="px-4 py-2.5">
                    {c.nameKo}{" "}
                    <span className="text-[10.5px] text-dim">{c.nameEn}</span>
                  </td>
                  {Object.keys(METRIC_LABELS).map((m) => {
                    const row = rows.find(
                      (k) => k.corporation_code === c.code && k.metric === m
                    );
                    return (
                      <td key={m} className="px-4 py-2.5 text-right font-mono">
                        {row ? nf.format(Number(row.value)) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
