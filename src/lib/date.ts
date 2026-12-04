/*
 * 日期的计算：一律用 `YYYY-MM-DD` 字符串，不带时间，也不带时区。
 *
 * 为什么不用 Date 对象传来传去：Date 带时区，跨时区时“同一天”会变成前一天
 * 或后一天。这里只做“哪一天”的加减，全部按 UTC 计算，结果稳定。
 * 只有“今天”需要读本机时间，也只取年月日三个数字。
 *
 * 调用示例：
 *   addDays("2026-12-04", 3)        // "2026-12-07"
 *   monthGrid("2026-12")            // 6 行 × 7 列，前后补齐相邻月份
 *   daysBetween("2026-01-01", "2026-02-01") // 31
 */

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH = /^(\d{4})-(\d{2})$/;
const DAY_MS = 86_400_000;

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

const toUTC = (date: string) => {
  const match = DATE.exec(date);
  if (!match) return Number.NaN;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const fromUTC = (time: number) => {
  const date = new Date(time);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};

/** 是不是一个真实存在的日期（`2026-02-30` 不算）。 */
export function isDate(value: unknown): value is string {
  return typeof value === "string" && fromUTC(toUTC(value)) === value;
}

/** 今天，按本机时区取年月日。 */
export function today(): string {
  const now = new Date();
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 拆出年、月（1–12）、日。 */
export function dateParts(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return { year: year!, month: month!, day: day! };
}

/** 加几天，负数是往前。 */
export function addDays(date: string, days: number): string {
  return fromUTC(toUTC(date) + days * DAY_MS);
}

/** 某年某月有多少天。 */
export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 加几个月；目标月没有这一天时贴到月末（1 月 31 日 + 1 月 = 2 月 28 日）。 */
export function addMonths(date: string, months: number): string {
  const { year, month, day } = dateParts(date);
  const index = year * 12 + (month - 1) + months;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  return `${pad(nextYear, 4)}-${pad(nextMonth)}-${pad(
    Math.min(day, daysInMonth(nextYear, nextMonth)),
  )}`;
}

/** 从 `from` 到 `to` 隔几天；`to` 在前时是负数。 */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to) - toUTC(from)) / DAY_MS);
}

/** 星期几：0 是周日，6 是周六。 */
export function dayOfWeek(date: string): number {
  return new Date(toUTC(date)).getUTCDay();
}

/** 把日期夹在 `min` 和 `max` 之间。 */
export function clampDate(date: string, min?: string, max?: string): string {
  if (min && date < min) return min;
  if (max && date > max) return max;
  return date;
}

/** 两个日期排成 [小, 大]，用于区间选择。 */
export function orderDates(a: string, b: string): [string, string] {
  return a <= b ? [a, b] : [b, a];
}

/** 日期所在月份，`YYYY-MM`。 */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** 是不是一个合法的月份字符串。 */
export function isMonth(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = MONTH.exec(value);
  return !!match && Number(match[2]) >= 1 && Number(match[2]) <= 12;
}

/** 月份加几个月。 */
export function addMonthsToMonth(month: string, months: number): string {
  return monthOf(addMonths(`${month}-01`, months));
}

/** 这一周的第一天。`weekStartsOn` 0 是周日，1 是周一。 */
export function startOfWeek(date: string, weekStartsOn: 0 | 1 = 1): string {
  return addDays(date, -((dayOfWeek(date) - weekStartsOn + 7) % 7));
}

/**
 * 一个月的日历格子：固定 6 行 × 7 列，前后用相邻月份的日期补齐。
 * 固定行数是为了翻月时高度不跳。
 */
export function monthGrid(month: string, weekStartsOn: 0 | 1 = 1): string[][] {
  const first = startOfWeek(`${month}-01`, weekStartsOn);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)),
  );
}

/** 从 `start` 到 `end`（含两端）的每一天。 */
export function eachDay(start: string, end: string): string[] {
  const count = daysBetween(start, end) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, offset) =>
    addDays(start, offset),
  );
}

/** 转成 Date 对象；格式化时记得加 `timeZone: "UTC"`。 */
export function toDateObject(date: string): Date {
  return new Date(toUTC(date));
}

/** 用 Intl 格式化日期或月份；默认中文。 */
export function formatDate(
  value: string,
  options: Intl.DateTimeFormatOptions,
  locale = "zh-CN",
): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    ...options,
  }).format(toDateObject(value));
}
