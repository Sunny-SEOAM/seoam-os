"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { NAV_GROUPS } from "./nav";

export default function Sidebar({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const corp = searchParams.get("corp") ?? "ALL";

  return (
    <aside className="flex h-screen w-[232px] flex-none flex-col overflow-y-auto border-r border-line bg-panel">
      <div className="border-b border-line px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-md border border-mint/45 bg-panel2 font-mono text-xs font-semibold text-mint">
            S
          </div>
          <div>
            <div className="text-sm font-bold tracking-wide">SEOAM OS</div>
            <div className="text-[10.5px] text-muted">본사 통합 관제탑 · MVP</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 pb-3 pt-1">
        {NAV_GROUPS.map((g) => (
          <div key={g.label}>
            <div className="px-4 pb-1 pt-3 text-[10.5px] font-semibold tracking-widest text-dim">
              {g.label}
            </div>
            {g.items.map((it) => {
              const active = it.implemented && pathname === it.href.split("?")[0];
              const href = it.implemented ? `${it.href}?corp=${corp}` : it.href;
              return (
                <Link
                  key={it.label}
                  href={href}
                  className={`flex items-center justify-between px-4 py-1.5 text-[13px] hover:bg-white/5 ${
                    active ? "text-mint" : it.implemented ? "text-fg" : "text-muted"
                  }`}
                >
                  <span className="truncate">{it.label}</span>
                  {it.label === "결재함" && pendingCount > 0 && (
                    <span className="flex-none rounded-full bg-alert/20 px-1.5 font-mono text-[10.5px] font-semibold text-alert">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="border-t border-line px-4 py-3 text-[11px] text-dim">
        <span
          className="mr-1.5 inline-block h-[7px] w-[7px] rounded-full bg-ok"
          style={{ animation: "pulse-dot 2.4s infinite" }}
        />
        3개 법인 데이터 동기화 정상
      </div>
    </aside>
  );
}
