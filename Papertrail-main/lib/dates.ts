import { AT_RISK_WINDOW_WORKING_DAYS, SERVICE_SLA_DAYS, getAppToday } from "@/lib/config";
import type { OrderStage, RiskStatus, ServiceType } from "@/lib/types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parse a YYYY-MM-DD date-only string into a UTC midnight Date object.
 * Throws if the format or calendar date is invalid (e.g., 2027-02-30).
 */
export function parseDateOnly(dateStr: string): Date {
  if (!ISO_DATE_RE.test(dateStr)) {
    throw new Error(`Invalid date-only string "${dateStr}". Expected YYYY-MM-DD.`);
  }
  const parts = dateStr.split("-").map(Number);
  const year = parts[0]!;
  const month = parts[1]!;
  const day = parts[2]!;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${dateStr}".`);
  }
  return date;
}

/**
 * Format a Date object into a UTC YYYY-MM-DD date-only string.
 */
export function formatDateOnly(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidDateOnly(dateStr: string): boolean {
  try {
    parseDateOnly(dateStr);
    return true;
  } catch {
    return false;
  }
}

export function isWeekendUtc(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
}

/**
 * Add (or subtract) Monday-Friday working days to a date-only string.
 * Day 1 is the first working day strictly AFTER startDate.
 * Example: received Thu 2027-01-07 -> Day 1 is Fri 2027-01-08, Day 2 is Mon 2027-01-11.
 */
export function addWorkingDays(startDate: string, workingDays: number): string {
  const date = parseDateOnly(startDate);
  if (!Number.isInteger(workingDays)) {
    throw new Error(`workingDays must be an integer, received ${workingDays}.`);
  }
  if (workingDays === 0) {
    return formatDateOnly(date);
  }

  const direction = workingDays > 0 ? 1 : -1;
  let remaining = Math.abs(workingDays);

  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + direction);
    if (!isWeekendUtc(date)) {
      remaining -= 1;
    }
  }

  return formatDateOnly(date);
}

/**
 * Calculate the SLA due date for an order based on receivedOn and service target days.
 */
export function getDueDate(receivedOn: string, service: ServiceType): string {
  return addWorkingDays(receivedOn, SERVICE_SLA_DAYS[service]);
}

/**
 * Count working days strictly after startDate up to and including endDate.
 * Returns a negative number when endDate is before startDate.
 * Satisfies: getWorkingDaysBetween(d, addWorkingDays(d, n)) === n for n >= 0.
 */
export function getWorkingDaysBetween(startDate: string, endDate: string): number {
  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);

  const startMs = start.getTime();
  const endMs = end.getTime();
  if (startMs === endMs) {
    return 0;
  }

  const forward = endMs > startMs;
  const cursor = new Date(forward ? startMs : endMs);
  const limitMs = forward ? endMs : startMs;

  let count = 0;
  while (cursor.getTime() < limitMs) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (!isWeekendUtc(cursor)) {
      count += 1;
    }
  }

  return forward ? count : -count;
}

/**
 * Calendar day difference helper (UTC) used strictly for display or checks.
 */
export function getCalendarDaysBetween(startDate: string, endDate: string): number {
  const start = parseDateOnly(startDate).getTime();
  const end = parseDateOnly(endDate).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}

export interface OrderDateInput {
  stage: OrderStage;
  receivedOn: string;
  service: ServiceType;
}

/**
 * An order is late when its calculated due date has passed AND it is not DELIVERED.
 */
export function isLate(order: OrderDateInput, today: string = getAppToday()): boolean {
  if (order.stage === "DELIVERED") {
    return false;
  }
  const dueDate = getDueDate(order.receivedOn, order.service);
  return dueDate < today;
}

/**
 * An order is at risk when it is not DELIVERED AND its due date is today
 * or within the next two working days.
 */
export function isAtRisk(order: OrderDateInput, today: string = getAppToday()): boolean {
  if (order.stage === "DELIVERED") {
    return false;
  }
  const dueDate = getDueDate(order.receivedOn, order.service);
  if (dueDate < today) {
    return false;
  }
  const workingDaysRemaining = getWorkingDaysBetween(today, dueDate);
  return workingDaysRemaining >= 0 && workingDaysRemaining <= AT_RISK_WINDOW_WORKING_DAYS;
}

export function getRiskStatus(order: OrderDateInput, today: string = getAppToday()): RiskStatus {
  if (order.stage === "DELIVERED") {
    return "DELIVERED";
  }
  if (isLate(order, today)) {
    return "LATE";
  }
  if (isAtRisk(order, today)) {
    return "AT_RISK";
  }
  return "ON_TRACK";
}

export function formatHumanDate(dateStr: string): string {
  const date = parseDateOnly(dateStr);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
