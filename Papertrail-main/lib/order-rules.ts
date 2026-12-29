import {
  ACTIVE_STAGE_PROGRESSION,
  SERVICE_LABELS,
  STAGE_LABELS,
  getAppToday,
} from "@/lib/config";
import {
  getDueDate,
  getRiskStatus,
  getWorkingDaysBetween,
  isAtRisk,
  isLate,
} from "@/lib/dates";
import type {
  ActiveOrderStage,
  CustomerStatusResponse,
  EnrichedOrder,
  OrderRecord,
  OrderStage,
  ServiceType,
} from "@/lib/types";
import { isActiveOrderStage } from "@/lib/validation";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getNextStage(stage: OrderStage): ActiveOrderStage | null {
  if (stage === "ON_HOLD" || stage === "DELIVERED") {
    return null;
  }
  const index = ACTIVE_STAGE_PROGRESSION.indexOf(stage);
  if (index === -1 || index >= ACTIVE_STAGE_PROGRESSION.length - 1) {
    return null;
  }
  return ACTIVE_STAGE_PROGRESSION[index + 1] ?? null;
}

export type TransitionCheck =
  | { ok: true; nextStage: ActiveOrderStage }
  | { ok: false; error: string };

/**
 * Enforce strict linear stage progression:
 * RECEIVED -> DOCS_CHECKED -> SUBMITTED -> ISSUED -> DELIVERED
 * No skipping, no moving backward, no advancing from DELIVERED or ON_HOLD.
 */
export function validateStageTransition(
  currentStage: OrderStage,
  targetStage?: OrderStage
): TransitionCheck {
  if (currentStage === "ON_HOLD") {
    return {
      ok: false,
      error: "Cannot advance an order while it is on hold. Resume the order first.",
    };
  }
  if (currentStage === "DELIVERED") {
    return {
      ok: false,
      error: "Delivered orders cannot be moved to another stage.",
    };
  }

  const expectedNext = getNextStage(currentStage);
  if (!expectedNext) {
    return {
      ok: false,
      error: `No valid next stage exists from ${STAGE_LABELS[currentStage]}.`,
    };
  }

  if (targetStage === undefined) {
    return { ok: true, nextStage: expectedNext };
  }

  if (targetStage === "ON_HOLD") {
    return {
      ok: false,
      error: "Use the hold action to put an order on hold (a reason is required).",
    };
  }

  if (targetStage === currentStage) {
    return {
      ok: false,
      error: `Order is already in the ${STAGE_LABELS[currentStage]} stage.`,
    };
  }

  const currentIdx = ACTIVE_STAGE_PROGRESSION.indexOf(currentStage);
  const targetIdx = ACTIVE_STAGE_PROGRESSION.indexOf(targetStage);

  if (targetIdx < currentIdx) {
    return {
      ok: false,
      error: `Cannot move order backward from ${STAGE_LABELS[currentStage]} to ${STAGE_LABELS[targetStage]}.`,
    };
  }

  if (targetStage !== expectedNext) {
    return {
      ok: false,
      error: `Cannot skip stages. The next valid stage after ${STAGE_LABELS[currentStage]} is ${STAGE_LABELS[expectedNext]}.`,
    };
  }

  return { ok: true, nextStage: expectedNext };
}

export type HoldCheck =
  | { ok: true; reason: string }
  | { ok: false; error: string };

/**
 * Validate placing an order on hold.
 * Allowed from any stage except DELIVERED (and not already ON_HOLD).
 * A non-empty reason is mandatory for all new holds.
 */
export function validateHoldTransition(
  currentStage: OrderStage,
  reason: string | null | undefined
): HoldCheck {
  if (currentStage === "DELIVERED") {
    return { ok: false, error: "Delivered orders cannot be placed on hold." };
  }
  if (currentStage === "ON_HOLD") {
    return { ok: false, error: "Order is already on hold." };
  }
  const trimmed = typeof reason === "string" ? reason.trim() : "";
  if (trimmed.length === 0) {
    return { ok: false, error: "A non-empty hold reason is required." };
  }
  return { ok: true, reason: trimmed };
}

export type ResumeCheck =
  | { ok: true; restoreStage: ActiveOrderStage }
  | { ok: false; error: string };

/**
 * Validate resuming a held order back to its saved heldFrom stage.
 */
export function validateResumeTransition(
  currentStage: OrderStage,
  heldFrom: string | null
): ResumeCheck {
  if (currentStage !== "ON_HOLD") {
    return { ok: false, error: "Only orders currently on hold can be resumed." };
  }
  if (!heldFrom || !isActiveOrderStage(heldFrom) || heldFrom === "DELIVERED") {
    return {
      ok: false,
      error: "Cannot resume order because its previous stage (heldFrom) is missing or invalid.",
    };
  }
  return { ok: true, restoreStage: heldFrom };
}

export function enrichOrder(
  order: OrderRecord,
  today: string = getAppToday()
): EnrichedOrder {
  const dueDate = getDueDate(order.receivedOn, order.service);
  const late = isLate(order, today);
  const atRisk = isAtRisk(order, today);
  const riskStatus = getRiskStatus(order, today);
  const workingDaysUntilDue = getWorkingDaysBetween(today, dueDate);
  const workingDaysInStage = Math.max(0, getWorkingDaysBetween(order.stageSince, today));
  const workingDaysUntilNeededBy = order.neededBy
    ? getWorkingDaysBetween(today, order.neededBy)
    : null;
  const nextStage = getNextStage(order.stage);
  const hasMissingHoldReason =
    order.stage === "ON_HOLD" &&
    (!order.holdReason || order.holdReason.trim().length === 0);

  return {
    id: order.id,
    reference: order.reference,
    customerName: order.customerName,
    email: order.email,
    service: order.service,
    serviceLabel: SERVICE_LABELS[order.service],
    receivedOn: order.receivedOn,
    stage: order.stage,
    stageLabel: STAGE_LABELS[order.stage],
    stageSince: order.stageSince,
    neededBy: order.neededBy,
    heldFrom: order.heldFrom,
    holdReason: order.holdReason,
    dueDate,
    riskStatus,
    isLate: late,
    isAtRisk: atRisk,
    workingDaysUntilDue,
    workingDaysInStage,
    workingDaysUntilNeededBy,
    nextStage,
    canAdvance: nextStage !== null,
    canHold: order.stage !== "DELIVERED" && order.stage !== "ON_HOLD",
    canResume: order.stage === "ON_HOLD" && order.heldFrom !== null,
    hasMissingHoldReason,
    createdAt:
      order.createdAt instanceof Date ? order.createdAt.toISOString() : order.createdAt,
    updatedAt:
      order.updatedAt instanceof Date ? order.updatedAt.toISOString() : order.updatedAt,
  };
}

function getCustomerMessage(serviceLabel: string, stage: OrderStage): string {
  const serviceLower = serviceLabel.toLowerCase();
  switch (stage) {
    case "RECEIVED":
      return `We have received your ${serviceLower} order and it is queued for initial review.`;
    case "DOCS_CHECKED":
      return `Your documents for the ${serviceLower} order have been verified and it is being prepared for submission.`;
    case "SUBMITTED":
      return `Your ${serviceLower} order has been submitted and is currently being processed.`;
    case "ISSUED":
      return `Your ${serviceLower} document has been issued and is being prepared for final delivery.`;
    case "DELIVERED":
      return `Your ${serviceLower} order has been completed and delivered.`;
    case "ON_HOLD":
      return "Your order is temporarily paused. Our team will contact you if any further information is required.";
  }
}

function getCustomerStatusLabel(stage: OrderStage): string {
  switch (stage) {
    case "RECEIVED":
      return "Received";
    case "DOCS_CHECKED":
      return "Documents Verified";
    case "SUBMITTED":
      return "In Processing";
    case "ISSUED":
      return "Issued";
    case "DELIVERED":
      return "Delivered";
    case "ON_HOLD":
      return "Temporarily Paused";
  }
}

/**
 * Explicitly project an OrderRecord to the safe public fields allowed in the
 * customer status portal. Never includes holdReason, heldFrom, email, history,
 * or internal staff notes.
 */
export function toCustomerStatus(order: {
  reference: string;
  service: ServiceType;
  stage: OrderStage;
  receivedOn: string;
}): CustomerStatusResponse {
  const serviceLabel = SERVICE_LABELS[order.service];
  return {
    reference: order.reference,
    serviceLabel,
    statusLabel: getCustomerStatusLabel(order.stage),
    statusKey: order.stage,
    receivedOn: order.receivedOn,
    expectedCompletionDate: getDueDate(order.receivedOn, order.service),
    message: getCustomerMessage(serviceLabel, order.stage),
  };
}
