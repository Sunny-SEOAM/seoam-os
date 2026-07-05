import { unitLabel } from "@/lib/corp";

export default function UnitTag({ code }: { code: string }) {
  return (
    <span className="rounded border border-line bg-panel2 px-1.5 py-0.5 font-mono text-[10.5px] text-muted">
      {unitLabel(code)}
    </span>
  );
}
