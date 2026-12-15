import { create } from "zustand";

/** 정기 · 할부 시트의 위쪽 탭 */
export type RecurringDrawerTab = "recurring" | "installments";

type RecurringView =
  { kind: "list" } | { kind: "create" } | { kind: "edit"; ruleId: string };

interface RecurringDrawerState {
  isOpen: boolean;
  /** 열 때마다 증가. 포커스를 처음부터 다시 잡는다. */
  session: number;
  /** 화면 전환마다 증가. 폼을 새로 마운트해 이전 입력이 남지 않게 한다. */
  viewKey: number;
  view: RecurringView;
  tab: RecurringDrawerTab;
  /** 목록으로 연다. tab을 주면 그 탭으로(기본: 정기). */
  open: (tab?: RecurringDrawerTab) => void;
  setTab: (tab: RecurringDrawerTab) => void;
  /** 규칙 하나의 편집 폼으로 바로 연다(선택일 내역의 '정기 내역 전체 수정'). */
  openRule: (ruleId: string) => void;
  showList: () => void;
  showCreate: () => void;
  showEdit: (ruleId: string) => void;
  close: () => void;
}

export const useRecurringDrawer = create<RecurringDrawerState>((set) => ({
  isOpen: false,
  session: 0,
  viewKey: 0,
  view: { kind: "list" },
  tab: "recurring",
  open: (tab = "recurring") =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      viewKey: state.viewKey + 1,
      view: { kind: "list" },
      tab,
    })),
  setTab: (tab) => set({ tab }),
  openRule: (ruleId) =>
    set((state) => ({
      isOpen: true,
      session: state.session + 1,
      viewKey: state.viewKey + 1,
      view: { kind: "edit", ruleId },
      tab: "recurring",
    })),
  showList: () =>
    set((state) => ({ viewKey: state.viewKey + 1, view: { kind: "list" } })),
  showCreate: () =>
    set((state) => ({ viewKey: state.viewKey + 1, view: { kind: "create" } })),
  showEdit: (ruleId) =>
    set((state) => ({
      viewKey: state.viewKey + 1,
      view: { kind: "edit", ruleId },
    })),
  close: () => set({ isOpen: false }),
}));
