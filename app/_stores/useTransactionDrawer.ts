import { create } from "zustand";
import type { Transaction } from "../_features/transactions/types";

type DrawerTarget =
  { mode: "create"; date: string } | { mode: "edit"; transaction: Transaction };

interface TransactionDrawerState {
  isOpen: boolean;
  /** 열 때마다 증가. 폼을 새로 마운트해 이전 입력이 남지 않게 한다. */
  session: number;
  /** 닫히는 동안에도 내용을 유지해 슬라이드 아웃이 비어 보이지 않게 한다. */
  target: DrawerTarget | null;
  openCreate: (date: string) => void;
  openEdit: (transaction: Transaction) => void;
  close: () => void;
}

export const useTransactionDrawer = create<TransactionDrawerState>((set) => ({
  isOpen: false,
  session: 0,
  target: null,
  openCreate: (date) =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      target: { mode: "create", date },
    })),
  openEdit: (transaction) =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      target: { mode: "edit", transaction },
    })),
  close: () => set({ isOpen: false }),
}));
