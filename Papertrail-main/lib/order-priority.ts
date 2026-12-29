import { PRIORITY_QUEUE_LIMIT, STAGE_LABELS, getAppToday } from "@/lib/config";
import { enrichOrder } from "@/lib/order-rules";
import type { EnrichedOrder, OrderRecord, PriorityQueueItem } from "@/lib/types";

function pluralizeDays(days: number): string {
  return days === 1 ? "1 working day" : `${days} working days`;
}

function scoreOrder(order: EnrichedOrder): Omit<PriorityQueueItem, "rank"> {
  let score = 0;
  const reasons: string[] = [];

  // 1. SLA overdue (highest priority)
  if (order.workingDaysUntilDue < 0) {
    const overdueDays = Math.abs(order.workingDaysUntilDue);
    score += 100 + Math.min(overdueDays, 10) * 15;
    reasons.push(`SLA overdue by ${pluralizeDays(overdueDays)}.`);
  } else if (order.workingDaysUntilDue === 0) {
    // 3. SLA due today
    score += 65;
    reasons.push("SLA due date is today.");
  } else if (order.workingDaysUntilDue === 1) {
    score += 50;
    reasons.push("SLA due tomorrow (1 working day left).");
  } else if (order.workingDaysUntilDue === 2) {
    score += 38;
    reasons.push("SLA due in 2 working days.");
  }

  // 2 & 4. Customer needed-by date
  if (order.workingDaysUntilNeededBy !== null) {
    if (order.workingDaysUntilNeededBy < 0) {
      const pastDays = Math.abs(order.workingDaysUntilNeededBy);
      score += 80 + Math.min(pastDays, 10) * 10;
      reasons.push(`Customer needed-by date passed ${pluralizeDays(pastDays)} ago.`);
    } else if (order.workingDaysUntilNeededBy === 0) {
      score += 55;
      reasons.push("Customer needs this document today.");
    } else if (order.workingDaysUntilNeededBy === 1) {
      score += 42;
      reasons.push("Customer needs this document tomorrow.");
    } else if (order.workingDaysUntilNeededBy === 2) {
      score += 30;
      reasons.push("Customer needs this document in 2 working days.");
    }
  }

  // 5. Waiting time in current stage (smaller tie-breaking bump)
  if (order.workingDaysInStage > 0) {
    score += Math.min(order.workingDaysInStage, 10) * 2;
    if (order.workingDaysInStage >= 2) {
      reasons.push(`Waiting in current stage for ${pluralizeDays(order.workingDaysInStage)}.`);
    }
  }

  // Missing hold reason data-quality alert
  if (order.hasMissingHoldReason) {
    reasons.push("Missing hold reason — clarify why paused.");
  }

  if (reasons.length === 0) {
    reasons.push(`On track; SLA due in ${pluralizeDays(order.workingDaysUntilDue)}.`);
  }

  const suggestedAction =
    order.stage === "ON_HOLD"
      ? "Resolve hold"
      : order.nextStage
        ? `Advance to ${STAGE_LABELS[order.nextStage]}`
        : "No action required";

  return {
    reference: order.reference,
    customerName: order.customerName,
    service: order.service,
    serviceLabel: order.serviceLabel,
    stage: order.stage,
    stageLabel: order.stageLabel,
    dueDate: order.dueDate,
    neededBy: order.neededBy,
    riskStatus: order.riskStatus,
    score,
    primaryReason: reasons[0]!,
    reasons,
    suggestedAction,
    hasMissingHoldReason: order.hasMissingHoldReason,
  };
}

/**
 * Compute Today's Priority Queue deterministically without mutating orders.
 * Excludes DELIVERED orders, ranks open orders (including ON_HOLD orders whose
 * suggested action is "Resolve hold"), and returns the top `limit` (default 10).
 */
export function buildPriorityQueue(
  orders: OrderRecord[],
  options: { today?: string; limit?: number } = {}
): PriorityQueueItem[] {
  const today = options.today ?? getAppToday();
  const limit = options.limit ?? PRIORITY_QUEUE_LIMIT;

  const openEnriched = orders
    .filter((order) => order.stage !== "DELIVERED")
    .map((order) => enrichOrder(order, today));

  const scored = openEnriched.map((order) => ({
    order,
    item: scoreOrder(order),
  }));

  scored.sort((a, b) => {
    // 1. Higher score first
    if (b.item.score !== a.item.score) {
      return b.item.score - a.item.score;
    }
    // 2. Earliest SLA due date first
    if (a.order.dueDate !== b.order.dueDate) {
      return a.order.dueDate.localeCompare(b.order.dueDate);
    }
    // 3. Earliest customer needed-by date first (nulls last)
    if (a.order.neededBy !== b.order.neededBy) {
      if (a.order.neededBy === null) return 1;
      if (b.order.neededBy === null) return -1;
      return a.order.neededBy.localeCompare(b.order.neededBy);
    }
    // 4. Longest wait in current stage first
    if (b.order.workingDaysInStage !== a.order.workingDaysInStage) {
      return b.order.workingDaysInStage - a.order.workingDaysInStage;
    }
    // 5. Stable reference tie-breaker for full determinism
    return a.order.reference.localeCompare(b.order.reference);
  });

  return scored.slice(0, limit).map(({ item }, index) => ({
    rank: index + 1,
    ...item,
  }));
}
