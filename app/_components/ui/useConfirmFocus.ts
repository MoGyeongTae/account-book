import { useEffect, useRef } from "react";

/**
 * 하단 버튼 줄이 삭제 확인 영역으로 바뀔 때의 포커스 이동.
 * 열리면 취소 버튼으로(위험한 버튼이 기본 포커스를 받지 않게), 취소하면 연 버튼으로 돌려보낸다.
 * 삭제가 끝나 시트가 닫히거나 화면이 바뀔 때는 확인 상태 그대로 사라지므로 관여하지 않는다.
 */
export function useConfirmFocus(confirming: boolean) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  useEffect(() => {
    if (confirming) cancelRef.current?.focus();
    else if (wasConfirming.current) triggerRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  return { triggerRef, cancelRef };
}
