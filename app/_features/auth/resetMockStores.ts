import { resetMockBudgets } from "../budgets/mockStore";
import { resetMockCategories } from "../categories/mockStore";
import { resetMockPlans } from "../installments/mockStore";
import { resetMockRecurring } from "../recurring/mockStore";
import { resetMockTransactions } from "../transactions/mockStore";

/** 모든 목업 저장소를 초기 샘플로 되돌린다. 목업 저장소를 추가하면 여기에도 넣는다. */
export function resetAllMockStores() {
  resetMockTransactions();
  resetMockRecurring();
  resetMockPlans();
  resetMockCategories();
  resetMockBudgets();
}
