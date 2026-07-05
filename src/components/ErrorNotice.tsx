export default function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-alert/40 bg-alert/10 px-4 py-3 text-sm text-alert">
      {message}{" "}
      <a href="" className="underline">
        다시 시도
      </a>
    </div>
  );
}
