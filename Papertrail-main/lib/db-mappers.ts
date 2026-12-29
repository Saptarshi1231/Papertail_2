import type { Order, OrderHistory } from "@prisma/client";
import type {
  ActiveOrderStage,
  HistoryAction,
  OrderHistoryRecord,
  OrderRecord,
  OrderStage,
  ServiceType,
} from "@/lib/types";

export function toOrderRecord(row: Order): OrderRecord {
  return {
    id: row.id,
    reference: row.reference,
    customerName: row.customerName,
    email: row.email,
    service: row.service as ServiceType,
    receivedOn: row.receivedOn,
    stage: row.stage as OrderStage,
    stageSince: row.stageSince,
    neededBy: row.neededBy,
    heldFrom: row.heldFrom as ActiveOrderStage | null,
    holdReason: row.holdReason,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function toOrderHistoryRecord(row: OrderHistory): OrderHistoryRecord {
  return {
    id: row.id,
    orderId: row.orderId,
    actorName: row.actorName,
    action: row.action as HistoryAction,
    fromStage: row.fromStage as OrderStage | null,
    toStage: row.toStage as OrderStage | null,
    reason: row.reason,
    createdAt: row.createdAt,
  };
}
