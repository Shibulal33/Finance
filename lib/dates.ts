import { fieldError } from "@/lib/errors";

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export function parseCivilDate(isoDate: string, field = "date"): Date {
  const match = DATE_PATTERN.exec(isoDate.trim());
  if (!match) {
    throw fieldError(field, "Enter a valid date");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2100) {
    throw fieldError(field, "Date must be between 2000 and 2100");
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw fieldError(field, "Enter a valid date");
  }

  return new Date(probe.getTime() - IST_OFFSET_MS);
}

export function startOfMonthIst(year: number, month: number): Date {
  return new Date(Date.UTC(year, month - 1, 1) - IST_OFFSET_MS);
}

export function startOfNextMonthIst(year: number, month: number): Date {
  const shifted = shiftMonth(year, month, 1);
  return startOfMonthIst(shifted.year, shifted.month);
}

export function monthBounds(monthKey: string): { start: Date; end: Date } {
  const { year, month } = parseMonthKey(monthKey);
  return {
    start: startOfMonthIst(year, month),
    end: startOfNextMonthIst(year, month),
  };
}

export function formatCivilDate(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const day = String(ist.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDisplayDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function todayCivilDate(now = new Date()): string {
  return formatCivilDate(now);
}

export function currentMonthKey(now = new Date()): string {
  return formatCivilDate(now).slice(0, 7);
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = MONTH_PATTERN.exec(monthKey.trim());
  if (!match) {
    throw fieldError("month", "Enter a month as YYYY-MM");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) {
    throw fieldError("month", "Enter a valid month");
  }
  return { year, month };
}

export function isMonthKey(value: string): boolean {
  try {
    parseMonthKey(value);
    return true;
  } catch {
    return false;
  }
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const index = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(index / 12);
  const nextMonth = index % 12;
  if (nextMonth >= 0) {
    return { year: nextYear, month: nextMonth + 1 };
  }
  return { year: nextYear - 1, month: nextMonth + 13 };
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const shifted = shiftMonth(year, month, delta);
  return `${shifted.year}-${String(shifted.month).padStart(2, "0")}`;
}

export function trailingMonthKeys(endKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(shiftMonthKey(endKey, -offset));
  }
  return keys;
}

export function formatMonthLabel(monthKey: string): string {
  const { year, month } = parseMonthKey(monthKey);
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

export function inclusiveDateRange(from?: string, to?: string): { start?: Date; end?: Date } {
  const range: { start?: Date; end?: Date } = {};
  if (from) range.start = parseCivilDate(from, "from");
  if (to) {
    const endDay = parseCivilDate(to, "to");
    range.end = new Date(endDay.getTime() + 24 * 60 * 60 * 1000);
  }
  return range;
}
