import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const [{ count }, userRes] = await Promise.all([
    supabase.from("approvals").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.auth.getUser(),
  ]);
  const user = userRes.data.user;
  let name = "사용자";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();
    if (profile?.name) name = profile.name;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Suspense>
        <Sidebar pendingCount={count ?? 0} />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense>
          <TopBar userName={name} />
        </Suspense>
        <main className="flex-1 overflow-y-auto px-7 pb-10 pt-6">{children}</main>
      </div>
    </div>
  );
}
