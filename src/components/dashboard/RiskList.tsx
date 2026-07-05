import UnitTag from "@/components/UnitTag";

export type Risk = {
  id: string;
  title: string;
  level: "high" | "mid" | "low";
  business_unit_code: string;
  note: string | null;
};

const LEVEL_ORDER = { high: 0, mid: 1, low: 2 } as const;
const LEVEL_STYLE = {
  high: "bg-alert/15 text-alert",
  mid: "bg-[#e8b04b]/15 text-[#e8b04b]",
  low: "bg-ok/15 text-ok",
} as const;
const LEVEL_LABEL = { high: "높음", mid: "중간", low: "낮음" } as const;

export default function RiskList({ risks }: { risks: Risk[] }) {
  const sorted = [...risks].sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  return (
    <section className="rounded-xl border border-line bg-panel p-5">
      <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted">리스크 모니터</h2>
      {sorted.length === 0 ? (
        <p className="text-sm text-dim">진행 중인 리스크가 없습니다.</p>
      ) : (
        <ul className="space-y-2.5">
          {sorted.map((r) => (
            <li key={r.id} className="flex items-center gap-2.5 text-[13px]">
              <span
                className={`flex-none rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${LEVEL_STYLE[r.level]}`}
              >
                {LEVEL_LABEL[r.level]}
              </span>
              <span className="truncate">{r.title}</span>
              <span className="ml-auto flex-none">
                <UnitTag code={r.business_unit_code} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
