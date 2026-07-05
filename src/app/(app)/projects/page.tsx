import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CORPORATIONS } from "@/lib/corp";
import {
  PROJECT_STATUS_LABELS,
  PRIORITY_LABELS,
  type ProjectStatus,
} from "@/lib/work";
import ErrorNotice from "@/components/ErrorNotice";

const statusStyles: Record<ProjectStatus, string> = {
  waiting: "bg-white/10 text-muted",
  active: "bg-mint/15 text-mint",
  delayed: "bg-alert/15 text-alert",
  done: "bg-ok/15 text-ok",
  hold: "bg-warn/15 text-warn",
};

const priorityStyles: Record<string, string> = {
  P1: "bg-alert/15 text-alert",
  P2: "bg-warn/15 text-warn",
  P3: "bg-mint/15 text-mint",
  P4: "bg-white/10 text-dim",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ corp?: string }>;
}) {
  const { corp = "ALL" } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("projects")
    .select("*")
    .order("priority", { ascending: true })
    .order("created_at", { ascending: false });
  if (corp !== "ALL") query = query.in("corporation_code", [corp, "ALL"]);

  const { data: projects, error } = await query;
  const corpName = (code: string) =>
    code === "ALL" ? "공통" : CORPORATIONS.find((c) => c.code === code)?.nameKo ?? code;

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-bold">프로젝트</h1>
        <p className="text-xs text-muted">
          법인별 전략 프로젝트 · 목표기한은 노션에 없어 비어 있음 (추후 입력 권장)
        </p>
      </div>

      {error ? (
        <ErrorNotice message="프로젝트 목록을 불러오지 못했습니다 — 연결을 확인해 주세요." />
      ) : !projects || projects.length === 0 ? (
        <p className="py-10 text-center text-sm text-dim">해당하는 프로젝트가 없습니다.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-panel2 text-xs text-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">우선순위</th>
                <th className="px-4 py-2.5 font-medium">프로젝트명</th>
                <th className="px-4 py-2.5 font-medium">법인</th>
                <th className="px-4 py-2.5 font-medium">분류</th>
                <th className="px-4 py-2.5 font-medium">상태</th>
                <th className="px-4 py-2.5 font-medium">담당</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-t border-line bg-panel align-top hover:bg-white/[0.03]">
                  <td className="px-4 py-2.5">
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${priorityStyles[p.priority]}`}
                    >
                      {p.priority} {PRIORITY_LABELS[p.priority]}
                    </span>
                  </td>
                  <td className="max-w-md px-4 py-2.5">
                    <Link href={`/projects/${p.id}?corp=${corp}`} className="font-medium hover:text-mint">
                      {p.name}
                    </Link>
                    {p.note && (
                      <div className="mt-0.5 line-clamp-2 text-xs text-dim">{p.note}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">
                    {corpName(p.corporation_code)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-muted">{p.category}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyles[p.status as ProjectStatus]}`}
                    >
                      {PROJECT_STATUS_LABELS[p.status as ProjectStatus]}
                    </span>
                  </td>
                  <td className="max-w-48 px-4 py-2.5 text-xs text-muted">{p.owner ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
