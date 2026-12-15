import { create } from "zustand";
import type { TransactionType } from "../_features/transactions/types";

interface CategoryManagerState {
  isOpen: boolean;
  /** 열 때마다 증가. 인라인 폼·확인 상태를 새로 시작한다. */
  session: number;
  /** 처음 보여 줄 탭(지출 · 수입) */
  type: TransactionType;
  open: (type?: TransactionType) => void;
  close: () => void;
}

/** 카테고리 관리 드로어. 내역·정기 내역 폼의 '관리'와 카테고리별 지출의 연필 버튼이 연다. */
export const useCategoryManager = create<CategoryManagerState>((set) => ({
  isOpen: false,
  session: 0,
  type: "expense",
  open: (type = "expense") =>
    set((state) => ({ isOpen: true, session: state.session + 1, type })),
  close: () => set({ isOpen: false }),
}));
