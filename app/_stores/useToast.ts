import { create } from "zustand";

export type ToastTone = "success" | "error" | "warning" | "info";

interface ToastState {
  /** 마지막으로 띄운 토스트. 닫힌 뒤에도 사라지는 전환 동안 그리도록 남겨 둔다. */
  toast: {
    /** 띄울 때마다 증가. 같은 문구가 이어져도 새 토스트로 보고 타이머를 다시 잡는다. */
    id: number;
    message: string;
    tone: ToastTone;
  } | null;
  isOpen: boolean;
  /** 쌓지 않고 항상 최신 1개로 교체한다. */
  showToast: (message: string, tone?: ToastTone) => void;
  dismiss: () => void;
}

/** 저장·수정·삭제 완료 알림. 화면은 layout의 ToastViewport가 그린다. */
export const useToast = create<ToastState>((set) => ({
  toast: null,
  isOpen: false,
  showToast: (message, tone = "success") =>
    set((state) => ({
      toast: { id: (state.toast?.id ?? 0) + 1, message, tone },
      isOpen: true,
    })),
  dismiss: () => set({ isOpen: false }),
}));
