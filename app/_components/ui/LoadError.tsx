/** 불러오기 실패 줄. 화면 맨 위에 1px 구분선과 함께 붙는다. */
export default function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-danger/8 px-4 py-2.5 text-[13px] leading-5 text-danger md:px-6"
    >
      <p className="min-w-0 whitespace-pre-line">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
      >
        다시 시도
      </button>
    </div>
  );
}
