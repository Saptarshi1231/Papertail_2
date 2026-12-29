import type { OrderStage, ServiceType } from "@/lib/types";

const DEFAULT_APP_TODAY = "2027-01-11";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Single centralized evaluation date ("today") for the entire application.
 * Defaults to 2027-01-11 as required by the specification and can be
 * overridden via the APP_TODAY environment variable (YYYY-MM-DD, UTC date-only).
 */
export function getAppToday(): string {
  const configured = process.env.APP_TODAY?.trim();
  if (configured && ISO_DATE_RE.test(configured)) {
    return configured;
  }
  return DEFAULT_APP_TODAY;
}

export const SERVICE_SLA_DAYS: Record<ServiceType, number> = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
};

export const SERVICE_LABELS: Record<ServiceType, string> = {
  POLICE_CERT: "Police Certificate",
  APOSTILLE: "Apostille",
  FINGERPRINT: "Fingerprinting",
};

export const STAGE_LABELS: Record<OrderStage, string> = {
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents Checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  DELIVERED: "Delivered",
  ON_HOLD: "On Hold",
};

export const ACTIVE_STAGE_PROGRESSION: readonly Exclude<OrderStage, "ON_HOLD">[] = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
] as const;

export const AT_RISK_WINDOW_WORKING_DAYS = 2;
export const PRIORITY_QUEUE_LIMIT = 10;
