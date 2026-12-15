import { create } from "zustand";
import type { Transaction } from "../_features/transactions/types";

/** 새 내역의 결제 방식: 단건 · 매월 고정 · 할부(지출만) */
export type PaymentMethod = "single" | "recurring" | "installment";

type DrawerTarget =
  | { mode: "create"; date: string; method: PaymentMethod }
  | { mode: "edit"; transaction: Transaction };

interface TransactionDrawerState {
  isOpen: boolean;
  /** 열 때마다 증가. 폼을 새로 마운트해 이전 입력이 남지 않게 한다. */
  session: number;
  /** 닫히는 동안에도 내용을 유지해 슬라이드 아웃이 비어 보이지 않게 한다. */
  target: DrawerTarget | null;
  /** method를 주면 그 결제 방식으로 연다(할부 관리의 '+ 새 할부 등록'은 지출 + 할부). */
  openCreate: (date: string, method?: PaymentMethod) => void;
  openEdit: (transaction: Transaction) => void;
  close: () => void;
}

export const useTransactionDrawer = create<TransactionDrawerState>((set) => ({
  isOpen: false,
  session: 0,
  target: null,
  openCreate: (date, method = "single") =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      target: { mode: "create", date, method },
    })),
  openEdit: (transaction) =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      target: { mode: "edit", transaction },
    })),
  close: () => set({ isOpen: false }),
}));
