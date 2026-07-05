"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 text-sm text-alert">
      화면을 불러오는 중 오류가 발생했습니다 — 연결을 확인해 주세요.{" "}
      <button onClick={reset} className="underline">
        다시 시도
      </button>
    </div>
  );
}
