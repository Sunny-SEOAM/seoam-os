"use client";

import { useState, useTransition } from "react";
import { decideApproval } from "../actions";
import type { Decision } from "@/lib/approvals";

export default function DecisionForm({
  approvalId,
  corp,
}: {
  approvalId: string;
  corp: string;
}) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(decision: Decision) {
    if (decision === "rejected" && comment.trim() === "") {
      setError("반려 시 의견을 입력해 주세요.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await decideApproval(approvalId, decision, comment, corp);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="rounded-xl border border-line bg-panel p-5">
      <label className="mb-1 block text-xs text-muted">결재 의견 (반려 시 필수)</label>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        className="mb-3 w-full rounded-md border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-mint/50"
      />
      {error && <p className="mb-3 text-xs text-alert">{error}</p>}
      <div className="flex gap-3">
        <button
          onClick={() => submit("approved")}
          disabled={pending}
          className="rounded-md bg-ok/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-ok disabled:opacity-50"
        >
          승인
        </button>
        <button
          onClick={() => submit("rejected")}
          disabled={pending}
          className="rounded-md bg-alert/90 px-5 py-2 text-sm font-semibold text-ink hover:bg-alert disabled:opacity-50"
        >
          반려
        </button>
      </div>
    </div>
  );
}
