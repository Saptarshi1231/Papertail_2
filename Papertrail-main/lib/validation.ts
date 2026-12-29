import type { ActiveOrderStage, OrderStage, ServiceType } from "@/lib/types";

export const VALID_SERVICES: readonly ServiceType[] = [
  "POLICE_CERT",
  "APOSTILLE",
  "FINGERPRINT",
] as const;

export const VALID_ACTIVE_STAGES: readonly ActiveOrderStage[] = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
  "DELIVERED",
] as const;

export const VALID_STAGES: readonly OrderStage[] = [
  ...VALID_ACTIVE_STAGES,
  "ON_HOLD",
] as const;

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function isServiceType(value: unknown): value is ServiceType {
  return typeof value === "string" && (VALID_SERVICES as readonly string[]).includes(value);
}

export function isActiveOrderStage(value: unknown): value is ActiveOrderStage {
  return (
    typeof value === "string" &&
    (VALID_ACTIVE_STAGES as readonly string[]).includes(value)
  );
}

export function isOrderStage(value: unknown): value is OrderStage {
  return typeof value === "string" && (VALID_STAGES as readonly string[]).includes(value);
}

function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function parseNonEmptyString(
  raw: unknown,
  fieldLabel: string,
  maxLength = 120
): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: `${fieldLabel} is required.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: `${fieldLabel} cannot be empty.` };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${fieldLabel} must be ${maxLength} characters or fewer.` };
  }
  return { ok: true, data: trimmed };
}

export function validateAdvanceStageBody(
  body: unknown
): ValidationResult<{ targetStage?: ActiveOrderStage; actorName?: string; note?: string }> {
  const obj = asObject(body);
  if (!obj) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  let actorName: string | undefined;
  if (obj.actorName !== undefined && obj.actorName !== null) {
    const actor = parseNonEmptyString(obj.actorName, "Staff name", 80);
    if (!actor.ok) {
      return actor;
    }
    actorName = actor.data;
  }

  let targetStage: ActiveOrderStage | undefined;
  if (obj.targetStage !== undefined && obj.targetStage !== null) {
    if (!isActiveOrderStage(obj.targetStage)) {
      return {
        ok: false,
        error: `Invalid target stage "${String(obj.targetStage)}".`,
      };
    }
    targetStage = obj.targetStage;
  }

  let note: string | undefined;
  if (obj.note !== undefined && obj.note !== null) {
    if (typeof obj.note !== "string") {
      return { ok: false, error: "Note must be a string." };
    }
    const trimmed = obj.note.trim();
    if (trimmed.length > 300) {
      return { ok: false, error: "Note must be 300 characters or fewer." };
    }
    if (trimmed.length > 0) {
      note = trimmed;
    }
  }

  return { ok: true, data: { targetStage, actorName, note } };
}

export function validateHoldBody(
  body: unknown
): ValidationResult<{ actorName?: string; reason: string }> {
  const obj = asObject(body);
  if (!obj) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  let actorName: string | undefined;
  if (obj.actorName !== undefined && obj.actorName !== null) {
    const actor = parseNonEmptyString(obj.actorName, "Staff name", 80);
    if (!actor.ok) {
      return actor;
    }
    actorName = actor.data;
  }

  const reason = parseNonEmptyString(obj.reason, "Hold reason", 300);
  if (!reason.ok) {
    return reason;
  }

  return { ok: true, data: { actorName, reason: reason.data } };
}

export function validateResumeBody(
  body: unknown
): ValidationResult<{ actorName?: string; note?: string }> {
  const obj = asObject(body);
  if (!obj) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  let actorName: string | undefined;
  if (obj.actorName !== undefined && obj.actorName !== null) {
    const actor = parseNonEmptyString(obj.actorName, "Staff name", 80);
    if (!actor.ok) {
      return actor;
    }
    actorName = actor.data;
  }

  let note: string | undefined;
  if (obj.note !== undefined && obj.note !== null) {
    if (typeof obj.note !== "string") {
      return { ok: false, error: "Note must be a string." };
    }
    const trimmed = obj.note.trim();
    if (trimmed.length > 300) {
      return { ok: false, error: "Note must be 300 characters or fewer." };
    }
    if (trimmed.length > 0) {
      note = trimmed;
    }
  }

  return { ok: true, data: { actorName, note } };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignupBody(
  body: unknown
): ValidationResult<{ name: string; email: string; password: string }> {
  const obj = asObject(body);
  if (!obj) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const name = parseNonEmptyString(obj.name, "Full name", 80);
  if (!name.ok) {
    return name;
  }

  const email = parseNonEmptyString(obj.email, "Email address", 160);
  if (!email.ok) {
    return email;
  }
  const normalizedEmail = email.data.toLowerCase();
  if (!EMAIL_RE.test(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (typeof obj.password !== "string" || obj.password.length < 8) {
    return { ok: false, error: "Password must be at least 8 characters long." };
  }
  if (obj.password.length > 128) {
    return { ok: false, error: "Password must be 128 characters or fewer." };
  }

  return {
    ok: true,
    data: {
      name: name.data,
      email: normalizedEmail,
      password: obj.password,
    },
  };
}

export function validateLoginBody(
  body: unknown
): ValidationResult<{ email: string; password: string }> {
  const obj = asObject(body);
  if (!obj) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const email = parseNonEmptyString(obj.email, "Email address", 160);
  if (!email.ok) {
    return email;
  }
  const normalizedEmail = email.data.toLowerCase();
  if (!EMAIL_RE.test(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (typeof obj.password !== "string" || obj.password.length === 0) {
    return { ok: false, error: "Password is required." };
  }

  return {
    ok: true,
    data: {
      email: normalizedEmail,
      password: obj.password,
    },
  };
}

export function validateCustomerLookupInput(
  referenceRaw: unknown,
  emailRaw: unknown
): ValidationResult<{ reference: string; email: string }> {
  const refResult = parseNonEmptyString(referenceRaw, "Order reference", 40);
  if (!refResult.ok) {
    return refResult;
  }

  const emailResult = parseNonEmptyString(emailRaw, "Email address", 160);
  if (!emailResult.ok) {
    return emailResult;
  }

  const normalizedEmail = emailResult.data.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  return {
    ok: true,
    data: {
      reference: refResult.data.toUpperCase(),
      email: normalizedEmail,
    },
  };
}
