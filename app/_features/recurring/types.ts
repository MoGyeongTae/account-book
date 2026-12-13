import type {
  ExpenseCategory,
  IncomeCategory,
} from "../../_constants/categories";
import type { TransactionType } from "../transactions/types";

/*
 * 반복 규칙(정기 내역). 서버 GET/POST/PATCH /api/recurring 응답과 같은 모양이다.
 * 매달 dayOfMonth일(그 달에 없으면 말일)에 같은 금액의 수입·지출이 생긴다.
 */
type RecurringRuleBase = {
  id: string;
  /** 원 단위 정수 1 ~ 1,000,000,000 */
  amount: number;
  memo: string;
  /** 1 ~ 31. 그 달에 없는 날이면 말일 */
  dayOfMonth: number;
  /** 첫 달 YYYY-MM (포함) */
  startMonth: string;
  /** 마지막 달 YYYY-MM (포함). null이면 끝없이 반복 */
  endMonth: string | null;
  /** false면 예정 항목을 만들지 않는다(일시 중지) */
  isActive: boolean;
};

export type RecurringRule =
  | (RecurringRuleBase & { type: "income"; category: IncomeCategory })
  | (RecurringRuleBase & { type: "expense"; category: ExpenseCategory });

export type RecurringRuleList = {
  /** 반복일 오름차순, 같은 날은 만든 순서 */
  rules: RecurringRule[];
  /** 활성 규칙의 한 달 합계 */
  monthlyIncomeTotal: number;
  monthlyExpenseTotal: number;
};

export type RecurringRuleInput = {
  type: TransactionType;
  category: string;
  amount: number;
  memo: string;
  dayOfMonth: number;
  startMonth: string;
  endMonth: string | null;
};

/** PATCH 본문. 보낸 필드만 바뀐다. */
export type RecurringRulePatch = Partial<RecurringRuleInput> & {
  isActive?: boolean;
};

/** PUT /recurring/:id/occurrences/:month 본문. 뺀 필드는 저장된 발생분, 그다음 규칙 값을 쓴다. */
export type OccurrenceInput = {
  amount?: number;
  memo?: string;
  /** YYYY-MM-DD, :month 안의 날짜 */
  date?: string;
  category?: string;
};

export const DAY_OF_MONTH_MIN = 1;
export const DAY_OF_MONTH_MAX = 31;
