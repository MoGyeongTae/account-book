import type { QueryClient } from "@tanstack/react-query";
import { startNewSessionEpoch } from "../../_lib/sessionEpoch";
import { useAppStore } from "../../_stores/useAppStore";
import { useCategoryManager } from "../../_stores/useCategoryManager";
import { useHistoryFilters } from "../../_stores/useHistoryFilters";
import { useRecurringDrawer } from "../../_stores/useRecurringDrawer";
import { useStatsStore } from "../../_stores/useStatsView";
import { useToast } from "../../_stores/useToast";
import { useTransactionDrawer } from "../../_stores/useTransactionDrawer";
import { resetDemoRecurringFilters } from "../recurring/useRecurringFilters";
import { enterDemoMode, exitDemoMode } from "./demoMode";
import { resetAllMockStores } from "./resetMockStores";
import { setAccessToken } from "./session";

/*
 * 체험 ↔ 실제 계정 전환. 데이터의 주인이 바뀌는 길은 모두 switchSession 하나를 거친다.
 * 모두 동기로 끝나므로, 화면이 다시 그려질 때는 이미 새 상태·빈 캐시·초기 목업이다.
 */

/** 샘플 내역이 담긴 수정 드로어나 검색 조건이 다음 세션의 화면에 남지 않게 한다. */
function resetViewState() {
  useTransactionDrawer.setState({ isOpen: false, target: null });
  useRecurringDrawer.setState({ isOpen: false, view: { kind: "list" } });
  useCategoryManager.setState({ isOpen: false });
  useHistoryFilters.getState().reset();
  useAppStore.getState().goToday();
  useStatsStore.setState(useStatsStore.getInitialState(), true);
  useToast.getState().dismiss();
  resetDemoRecurringFilters();
}

function switchSession(queryClient: QueryClient, change: () => void) {
  // 진행 중이던 요청은 여기서부터 이전 세션의 것이 되어, 늦게 끝나도 버려진다.
  startNewSessionEpoch();
  void queryClient.cancelQueries();
  change();
  resetAllMockStores();
  queryClient.clear();
  resetViewState();
}

/** 체험을 시작하고 알린다. 화면 이동은 부르는 쪽이 한다. */
export function startDemo(queryClient: QueryClient) {
  switchSession(queryClient, enterDemoMode);
  useToast.getState().showToast("샘플 데이터로 체험 중입니다.", "info");
}

/** 체험을 끝내고 알린다. */
export function endDemo(queryClient: QueryClient) {
  switchSession(queryClient, exitDemoMode);
  useToast.getState().showToast("체험을 종료했습니다.", "info");
}

/** 실제 로그인·회원가입 성공. 체험은 반드시 꺼진다. */
export function startRealSession(
  queryClient: QueryClient,
  accessToken: string,
) {
  switchSession(queryClient, () => {
    exitDemoMode();
    setAccessToken(accessToken);
  });
}
