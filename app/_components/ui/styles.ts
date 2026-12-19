/** 폼 공통 스타일. 1단계 토큰(canvas/surface/line/fg/cta)만 쓴다. */

export const fieldLabelClassName = "text-[13px] font-medium text-fg-secondary";

export const inputClassName =
  "h-10 w-full rounded-lg border border-line bg-canvas px-3 text-[16px] text-fg lg:text-[14px] outline-none transition-[border-color,box-shadow] duration-[180ms] placeholder:text-fg-muted hover:border-fg-muted/60 focus:border-fg focus:ring-1 focus:ring-fg aria-invalid:border-danger aria-invalid:focus:ring-danger motion-reduce:transition-none disabled:opacity-60";

export const fieldErrorClassName = "text-[12px] text-danger";

export const primaryButtonClassName =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cta px-4 text-[14px] font-semibold text-cta-fg transition-opacity duration-[180ms] hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

export const secondaryButtonClassName =
  "inline-flex h-10 items-center justify-center rounded-lg border border-line px-4 text-[14px] font-medium text-fg-secondary transition-colors duration-[180ms] hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

/** 되돌릴 수 없는 동작을 확정하는 버튼 */
export const dangerButtonClassName =
  "inline-flex h-10 items-center justify-center rounded-lg bg-danger px-4 text-[14px] font-semibold text-canvas transition-opacity duration-[180ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none";

/** 폼 하단 왼쪽에서 삭제 확인을 여는 빨간 텍스트 버튼 */
export const dangerTextButtonClassName =
  "-ml-2 inline-flex h-11 items-center rounded-lg px-2 text-[14px] font-medium whitespace-nowrap text-danger transition-colors duration-[180ms] hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-danger disabled:opacity-50 motion-reduce:transition-none lg:h-10";
