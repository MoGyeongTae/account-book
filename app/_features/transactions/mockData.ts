import { ExpenseCategory, IncomeCategory } from "../../_constants/categories";
import type { Transaction } from "./types";

const E = ExpenseCategory;
const I = IncomeCategory;

type Row =
  | [
      date: string,
      type: "income",
      category: IncomeCategory,
      amount: number,
      memo: string,
    ]
  | [
      date: string,
      type: "expense",
      category: ExpenseCategory,
      amount: number,
      memo: string,
    ];

// 2026년 6월 ~ 2027년 1월 초 목업. NestJS API가 붙으면 api.ts에서 교체된다.
// 6 ~ 10월은 통계 화면(최근 6개월 추이)용으로 달마다 굵직한 항목만 둔 표본이다.
// prettier-ignore
const rows: Row[] = [
  // 2026-06
  ["2026-06-02", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-06-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-06-07", "expense", E.FOOD, 268000, "6월 식비"],
  ["2026-06-12", "expense", E.SHOPPING, 154000, "여름 옷"],
  ["2026-06-18", "expense", E.MEDICAL, 22000, "피부과"],
  ["2026-06-25", "income", I.SALARY, 3400000, "6월 급여"],
  ["2026-06-27", "expense", E.FOOD, 186000, "주말 외식·장보기"],

  // 2026-07
  ["2026-07-01", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-07-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-07-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-07-09", "expense", E.FOOD, 312000, "7월 식비"],
  ["2026-07-14", "expense", E.SHOPPING, 98000, "선풍기"],
  ["2026-07-15", "income", I.INTEREST, 16800, "적금 이자"],
  ["2026-07-20", "expense", E.MEDICAL, 35000, "치과 검진"],
  ["2026-07-25", "income", I.SALARY, 3400000, "7월 급여"],
  ["2026-07-28", "expense", E.FOOD, 214000, "장보기·외식"],

  // 2026-08
  ["2026-08-01", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-08-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-08-05", "expense", E.TRANSPORT, 286000, "여름휴가 항공권"],
  ["2026-08-06", "expense", E.SHOPPING, 420000, "휴가 숙소"],
  ["2026-08-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-08-10", "expense", E.FOOD, 465000, "8월 식비(휴가 포함)"],
  ["2026-08-15", "income", I.INTEREST, 17100, "적금 이자"],
  ["2026-08-19", "income", I.SIDE_INCOME, 120000, "프리랜서 번역"],
  ["2026-08-25", "income", I.SALARY, 3400000, "8월 급여"],
  ["2026-08-29", "expense", E.MEDICAL, 18000, "약국"],

  // 2026-09
  ["2026-09-01", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-09-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-09-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-09-11", "expense", E.FOOD, 356000, "9월 식비"],
  ["2026-09-16", "expense", E.SHOPPING, 162000, "추석 선물"],
  ["2026-09-25", "income", I.SALARY, 3450000, "9월 급여"],
  ["2026-09-26", "income", I.ALLOWANCE, 200000, "추석 용돈"],
  ["2026-09-27", "expense", E.TRANSPORT, 78000, "추석 귀성 KTX"],

  // 2026-10
  ["2026-10-01", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-10-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-10-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-10-10", "expense", E.FOOD, 412000, "10월 식비"],
  ["2026-10-15", "income", I.INTEREST, 17500, "적금 이자"],
  ["2026-10-17", "expense", E.SHOPPING, 1050000, "노트북"],
  ["2026-10-22", "expense", E.MEDICAL, 64000, "독감 예방접종·진료"],
  ["2026-10-25", "income", I.SALARY, 3450000, "10월 급여"],
  ["2026-10-30", "expense", E.FOOD, 238000, "가족 모임 외식"],

  // 2026-11
  ["2026-11-02", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-11-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-11-04", "expense", E.FOOD, 9500, "점심 김치찌개"],
  ["2026-11-06", "expense", E.FOOD, 42000, "팀 저녁"],
  ["2026-11-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-11-08", "expense", E.SHOPPING, 112000, "가을 니트 2벌"],
  ["2026-11-11", "expense", E.FOOD, 71800, "이마트 장보기"],
  ["2026-11-13", "expense", E.MEDICAL, 6800, "약국"],
  ["2026-11-14", "expense", E.FOOD, 26500, "배달 족발"],
  ["2026-11-15", "income", I.INTEREST, 17920, "적금 이자"],
  ["2026-11-16", "expense", E.SUBSCRIPTION, 7890, "쿠팡 와우"],
  ["2026-11-18", "expense", E.SHOPPING, 34200, "쿠팡 생필품"],
  ["2026-11-20", "expense", E.TRANSPORT, 16400, "택시 야근 귀가"],
  ["2026-11-21", "expense", E.FOOD, 31000, "주말 브런치"],
  ["2026-11-23", "income", I.SIDE_INCOME, 60000, "당근 중고 판매"],
  ["2026-11-25", "income", I.SALARY, 3450000, "11월 급여"],
  ["2026-11-26", "expense", E.MEDICAL, 45000, "치과 레진 치료"],
  ["2026-11-27", "expense", E.FOOD, 11000, "점심 쌀국수"],
  ["2026-11-29", "expense", E.FOOD, 58300, "홈플러스 장보기"],

  // 2026-12
  ["2026-12-01", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2026-12-01", "expense", E.FOOD, 9500, "점심 김치찌개"],
  ["2026-12-02", "expense", E.SHOPPING, 38700, "쿠팡 생필품"],
  ["2026-12-02", "expense", E.FOOD, 11000, "점심 쌀국수"],
  ["2026-12-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2026-12-03", "expense", E.FOOD, 64200, "이마트 장보기"],
  ["2026-12-04", "expense", E.FOOD, 32000, "회식 2차"],
  ["2026-12-04", "expense", E.TRANSPORT, 14800, "택시"],
  ["2026-12-05", "expense", E.SHOPPING, 189000, "겨울 패딩"],
  ["2026-12-05", "expense", E.FOOD, 6500, "카페"],
  ["2026-12-06", "expense", E.FOOD, 28000, "브런치"],
  ["2026-12-07", "expense", E.MEDICAL, 15000, "치과 스케일링"],
  ["2026-12-07", "expense", E.FOOD, 9000, "점심 백반"],
  ["2026-12-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2026-12-08", "expense", E.FOOD, 10500, "점심 돈가스"],
  ["2026-12-09", "income", I.SIDE_INCOME, 45000, "당근 중고 판매"],
  ["2026-12-09", "expense", E.FOOD, 4300, "편의점"],
  ["2026-12-10", "expense", E.FOOD, 12000, "점심 샐러드"],
  ["2026-12-10", "expense", E.MEDICAL, 8500, "감기약"],
  ["2026-12-10", "expense", E.FOOD, 5800, "카페 라떼"],
  ["2026-12-11", "expense", E.SHOPPING, 59000, "친구 생일 선물"],
  ["2026-12-11", "expense", E.FOOD, 34000, "저녁 약속"],
  ["2026-12-12", "expense", E.FOOD, 87400, "마트 장보기"],
  ["2026-12-13", "expense", E.FOOD, 23000, "배달 치킨"],
  ["2026-12-14", "expense", E.TRANSPORT, 59800, "KTX 왕복 예매"],
  ["2026-12-15", "income", I.INTEREST, 18240, "적금 이자"],
  ["2026-12-15", "expense", E.FOOD, 9000, "점심 국밥"],
  ["2026-12-16", "expense", E.SUBSCRIPTION, 7890, "쿠팡 와우"],
  ["2026-12-16", "expense", E.FOOD, 8500, "점심 김밥"],
  ["2026-12-17", "expense", E.MEDICAL, 23400, "정형외과 물리치료"],
  ["2026-12-18", "expense", E.FOOD, 50000, "송년회 회비"],
  ["2026-12-18", "expense", E.TRANSPORT, 18200, "택시"],
  ["2026-12-19", "income", I.ALLOWANCE, 100000, "부모님 용돈"],
  ["2026-12-20", "expense", E.SHOPPING, 128000, "크리스마스 선물"],
  ["2026-12-21", "expense", E.FOOD, 10000, "점심 제육"],
  ["2026-12-22", "income", I.SIDE_INCOME, 350000, "프리랜서 디자인 정산"],
  ["2026-12-22", "expense", E.FOOD, 11500, "점심 우동"],
  ["2026-12-23", "expense", E.FOOD, 6000, "카페"],
  ["2026-12-24", "expense", E.FOOD, 96000, "이브 저녁"],
  ["2026-12-24", "expense", E.FOOD, 38000, "케이크"],
  ["2026-12-25", "income", I.SALARY, 3450000, "12월 급여"],
  ["2026-12-26", "expense", E.SHOPPING, 79000, "겨울 운동화"],
  ["2026-12-27", "expense", E.FOOD, 27900, "배달 피자"],
  ["2026-12-28", "income", I.REFUND, 38700, "쿠팡 반품 환불"],
  ["2026-12-28", "expense", E.FOOD, 9500, "점심 김치찌개"],
  ["2026-12-29", "expense", E.MEDICAL, 12000, "안과 진료"],
  ["2026-12-30", "expense", E.FOOD, 72300, "연말 장보기"],
  ["2026-12-31", "expense", E.TRANSPORT, 21500, "택시 귀가"],

  // 2027-01
  ["2027-01-01", "expense", E.FOOD, 45000, "새해 가족 식사"],
  ["2027-01-02", "expense", E.TRANSPORT, 50000, "교통카드 충전"],
  ["2027-01-03", "expense", E.SUBSCRIPTION, 17000, "넷플릭스"],
  ["2027-01-04", "expense", E.FOOD, 9500, "점심 김치찌개"],
  ["2027-01-05", "expense", E.SHOPPING, 64900, "쿠팡 생필품"],
  ["2027-01-07", "expense", E.MEDICAL, 9800, "약국"],
  ["2027-01-08", "expense", E.SUBSCRIPTION, 14900, "유튜브 프리미엄"],
  ["2027-01-09", "income", I.REFUND, 64900, "쿠팡 반품 환불"],
];

export const mockTransactions: Transaction[] = rows.map(
  ([date, type, category, amount, memo], index) =>
    ({
      id: `mock-${String(index + 1).padStart(3, "0")}`,
      date,
      type,
      category,
      amount,
      memo,
    }) as Transaction,
);
