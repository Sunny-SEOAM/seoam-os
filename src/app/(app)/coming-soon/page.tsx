export default async function ComingSoonPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string }>;
}) {
  const { m } = await searchParams;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
      <div className="text-3xl">🚧</div>
      <h1 className="text-lg font-bold">{m ?? "이 메뉴"}</h1>
      <p className="text-sm text-muted">
        준비 중입니다. 다음 개발 단계에서 열립니다.
      </p>
    </div>
  );
}
