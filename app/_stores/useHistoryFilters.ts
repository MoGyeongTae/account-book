import { create } from "zustand";
import type {
  PeriodPreset,
  SearchKind,
  SearchSort,
} from "../_features/transactions/search";
import type { TransactionType } from "../_features/transactions/types";

/** 내역 화면의 검색·필터·정렬. 다른 탭에 다녀와도 남고, 새로고침하면 기본값이다. */
type HistoryFilters = {
  /** 입력 중인 메모 검색어(디바운스 전) */
  q: string;
  preset: PeriodPreset;
  /** 직접 선택한 기간. preset이 custom일 때만 쓴다. */
  customFrom: string;
  customTo: string;
  sort: SearchSort;
  type: TransactionType | "all";
  kind: SearchKind | "all";
  categoryIds: string[];
};

type HistoryFiltersState = HistoryFilters & {
  update: (patch: Partial<HistoryFilters>) => void;
  reset: () => void;
};

export const DEFAULT_HISTORY_FILTERS: HistoryFilters = {
  q: "",
  preset: "month",
  customFrom: "",
  customTo: "",
  sort: "date_desc",
  type: "all",
  kind: "all",
  categoryIds: [],
};

export const useHistoryFilters = create<HistoryFiltersState>((set) => ({
  ...DEFAULT_HISTORY_FILTERS,
  update: (patch) => set(patch),
  reset: () => set(DEFAULT_HISTORY_FILTERS),
}));
