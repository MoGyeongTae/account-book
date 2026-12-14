/** 불러오는 동안 자리를 잡아 두는 회색 블록. 모양(크기·둥글기)은 className으로 준다. */
export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded bg-surface-hover motion-reduce:animate-none ${className}`}
    />
  );
}

/** 스켈레톤과 함께 두는 스크린 리더용 안내 */
export function LoadingLabel({ label = "불러오는 중" }: { label?: string }) {
  return <span className="sr-only">{label}</span>;
}
