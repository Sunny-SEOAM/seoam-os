"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BUSINESS_UNITS } from "@/lib/corp";
import { APPROVAL_TYPES } from "@/lib/approvals";
import { createApproval } from "../actions";

const inputCls =
  "w-full rounded-md border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-mint/50";

export default function NewApprovalPage() {
  const [state, formAction, pending] = useActionState(createApproval, null);
  const corp = useSearchParams().get("corp") ?? "ALL";

  return (
    <div className="max-w-xl">
      <h1 className="mb-5 text-lg font-bold">결재 상신</h1>
      <form action={formAction} className="space-y-4 rounded-xl border border-line bg-panel p-6">
        <input type="hidden" name="corp" value={corp} />
        <div>
          <label className="mb-1 block text-xs text-muted">제목 *</label>
          <input name="title" required className={inputCls} />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <label className="mb-1 block text-xs text-muted">유형 *</label>
            <select name="type" required className={inputCls} defaultValue="expense">
              {Object.entries(APPROVAL_TYPES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs text-muted">사업부 *</label>
            <select name="business_unit" required className={inputCls} defaultValue="SEOAM">
              {BUSINESS_UNITS.map((u) => (
                <option key={u.code} value={u.code === "ALL" ? "전사" : u.code}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">금액 (선택, KRW)</label>
          <input name="amount" inputMode="numeric" placeholder="예: 5000000" className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted">내용 *</label>
          <textarea name="content" required rows={5} className={inputCls} />
        </div>
        {state?.error && <p className="text-xs text-alert">{state.error}</p>}
        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-mint/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-mint disabled:opacity-50"
          >
            {pending ? "상신 중…" : "상신"}
          </button>
          <Link
            href={`/approvals?corp=${corp}`}
            className="rounded-md border border-line px-5 py-2 text-sm text-muted hover:text-fg"
          >
            취소
          </Link>
        </div>
      </form>
    </div>
  );
}
