import dayjs from "dayjs";
import "dayjs/locale/ko";

const seoulDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 서울 기준 오늘 (YYYY-MM-DD). 서버/클라이언트 시간대 차이와 무관하게 같은 값을 낸다. */
export function getToday() {
  return seoulDateFormatter.format(new Date());
}

/** YYYY-MM-DD → YYYY-MM */
export function toMonthKey(date: string) {
  return date.slice(0, 7);
}

export function addMonths(month: string, delta: number) {
  return dayjs(`${month}-01`).add(delta, "month").format("YYYY-MM");
}

/** 2026-12 → 2026년 12월 */
export function formatMonthLabel(month: string) {
  return dayjs(`${month}-01`).format("YYYY년 M월");
}

/** 2026-11 → "11월". base(YYYY-MM)와 해가 다르면 "2025년 11월" */
export function formatMonthShort(month: string, base?: string) {
  const label = `${Number(month.slice(5, 7))}월`;
  if (base && base.slice(0, 4) !== month.slice(0, 4)) {
    return `${month.slice(0, 4)}년 ${label}`;
  }
  return label;
}

/** 2026-12-10 → 12월 10일 (목) */
export function formatDayTitle(date: string) {
  return dayjs(date).locale("ko").format("M월 D일 (dd)");
}

/** 2026-12-10 → 12월 10일 목요일 */
export function formatDayLong(date: string) {
  return dayjs(date).locale("ko").format("M월 D일 dddd");
}

export type CalendarDay = {
  date: string;
  day: number;
  weekday: number;
  /** 예산 월 기간 안의 날인지 */
  inPeriod: boolean;
};

export type CalendarGrid = {
  weeks: CalendarDay[][];
  /** 그리드 첫 칸(일요일) ~ 마지막 칸(토요일) */
  from: string;
  to: string;
};

/**
 * 일요일 시작 그리드. 예산 월 기간(from ~ to, 양 끝 포함)을 모두 덮는 주만 만든다.
 * 시작일이 1이면 기간이 그 달 1일 ~ 말일이라 일반 월간 달력과 같다.
 */
export function buildPeriodGrid(period: {
  from: string;
  to: string;
}): CalendarGrid {
  const start = dayjs(period.from).startOf("week");
  const end = dayjs(period.to).endOf("week");
  const weeks: CalendarDay[][] = [];

  for (
    let cursor = start;
    !cursor.isAfter(end, "day");
    cursor = cursor.add(1, "day")
  ) {
    const date = cursor.format("YYYY-MM-DD");
    if (cursor.day() === 0) weeks.push([]);
    weeks[weeks.length - 1].push({
      date,
      day: cursor.date(),
      weekday: cursor.day(),
      inPeriod: date >= period.from && date <= period.to,
    });
  }

  return {
    weeks,
    from: start.format("YYYY-MM-DD"),
    to: end.format("YYYY-MM-DD"),
  };
}

export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
