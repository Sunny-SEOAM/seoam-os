"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createApproval(
  _prev: { error: string } | null,
  formData: FormData
): Promise<{ error: string }> {
  const title = String(formData.get("title") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  const businessUnit = String(formData.get("business_unit") ?? "");
  const amountRaw = String(formData.get("amount") ?? "").replace(/,/g, "").trim();

  if (!title || !content || !businessUnit) {
    return { error: "제목, 내용, 사업부는 필수입니다." };
  }
  const amount = amountRaw === "" ? null : Number(amountRaw);
  if (amount !== null && (Number.isNaN(amount) || amount < 0)) {
    return { error: "금액은 0 이상의 숫자로 입력해 주세요." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "로그인이 필요합니다." };

  const { error } = await supabase.from("approvals").insert({
    title,
    type,
    content,
    business_unit_code: businessUnit,
    amount,
    requester_id: user.id,
  });
  if (error) return { error: "저장에 실패했습니다 — 연결을 확인해 주세요." };

  revalidatePath("/", "layout");
  redirect("/approvals?tab=mine");
}
