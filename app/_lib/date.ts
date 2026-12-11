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
  inMonth: boolean;
};

/** 일요일 시작 월간 그리드. 필요한 주 수만큼만 만든다. */
export function buildMonthGrid(month: string): CalendarDay[][] {
  const first = dayjs(`${month}-01`);
  const start = first.startOf("week");
  const end = first.endOf("month").endOf("week");
  const weeks: CalendarDay[][] = [];

  for (
    let cursor = start;
    !cursor.isAfter(end, "day");
    cursor = cursor.add(1, "day")
  ) {
    if (cursor.day() === 0) weeks.push([]);
    weeks[weeks.length - 1].push({
      date: cursor.format("YYYY-MM-DD"),
      day: cursor.date(),
      weekday: cursor.day(),
      inMonth: cursor.month() === first.month(),
    });
  }

  return weeks;
}

export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
