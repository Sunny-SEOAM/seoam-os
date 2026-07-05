"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CORPORATIONS } from "@/lib/corp";
import { signOut } from "@/app/logout-action";

export default function TopBar({ userName }: { userName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const corp = searchParams.get("corp") ?? "ALL";
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(
      new Intl.DateTimeFormat("ko-KR", { dateStyle: "full" }).format(new Date())
    );
  }, []);

  function switchCorp(code: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("corp", code);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <header className="flex h-14 flex-none items-center gap-4 border-b border-line bg-panel px-6">
      <div className="flex items-center gap-1 rounded-lg border border-line bg-panel2 p-[3px]">
        {CORPORATIONS.map((c) => (
          <button
            key={c.code}
            onClick={() => switchCorp(c.code)}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              corp === c.code ? "bg-mint/15 text-mint" : "text-muted hover:text-fg"
            }`}
          >
            {c.nameKo}
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <div className="font-mono text-xs text-muted">{today}</div>
      <div className="flex items-center gap-2 rounded-full border border-line bg-panel2 py-1 pl-1.5 pr-3">
        <div className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[#1f2a3d] text-[11px] font-semibold text-mint">
          {userName.slice(0, 1)}
        </div>
        <span className="text-xs font-medium">{userName}</span>
        <button
          onClick={() => signOut()}
          className="ml-1 text-[11px] text-dim hover:text-alert"
        >
          로그아웃
        </button>
      </div>
    </header>
  );
}
