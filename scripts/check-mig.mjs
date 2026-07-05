import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
const env = Object.fromEntries(readFileSync(".env.local","utf8").split(/\r?\n/).filter(l=>l.includes("=")).map(l=>[l.slice(0,l.indexOf("=")).trim(), l.slice(l.indexOf("=")+1).trim()]));
const s = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
for (const t of ["projects","work_items","tasks","approvals","risks","kpi_snapshots"]) {
  const { error } = await s.from(t).select("*",{head:true,count:"exact"});
  console.log(t, error ? `ERROR: ${error.message}` : "exists");
}
