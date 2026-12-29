export type ServiceType = "POLICE_CERT" | "APOSTILLE" | "FINGERPRINT";

export type ActiveOrderStage =
  | "RECEIVED"
  | "DOCS_CHECKED"
  | "SUBMITTED"
  | "ISSUED"
  | "DELIVERED";

export type OrderStage = ActiveOrderStage | "ON_HOLD";

export type HistoryAction =
  | "IMPORTED"
  | "STAGE_ADVANCED"
  | "PUT_ON_HOLD"
  | "RESUMED";

export type RiskStatus = "LATE" | "AT_RISK" | "ON_TRACK" | "DELIVERED";

export interface OrderRecord {
  id: number;
  reference: string;
  customerName: string;
  email: string;
  service: ServiceType;
  receivedOn: string;
  stage: OrderStage;
  stageSince: string;
  neededBy: string | null;
  heldFrom: ActiveOrderStage | null;
  holdReason: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface OrderHistoryRecord {
  id: number;
  orderId: number;
  actorName: string;
  action: HistoryAction;
  fromStage: OrderStage | null;
  toStage: OrderStage | null;
  reason: string | null;
  createdAt: Date | string;
}

export interface EnrichedOrder {
  id: number;
  reference: string;
  customerName: string;
  email: string;
  service: ServiceType;
  serviceLabel: string;
  receivedOn: string;
  stage: OrderStage;
  stageLabel: string;
  stageSince: string;
  neededBy: string | null;
  heldFrom: ActiveOrderStage | null;
  holdReason: string | null;
  dueDate: string;
  riskStatus: RiskStatus;
  isLate: boolean;
  isAtRisk: boolean;
  workingDaysUntilDue: number;
  workingDaysInStage: number;
  workingDaysUntilNeededBy: number | null;
  nextStage: ActiveOrderStage | null;
  canAdvance: boolean;
  canHold: boolean;
  canResume: boolean;
  hasMissingHoldReason: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PriorityQueueItem {
  rank: number;
  reference: string;
  customerName: string;
  service: ServiceType;
  serviceLabel: string;
  stage: OrderStage;
  stageLabel: string;
  dueDate: string;
  neededBy: string | null;
  riskStatus: RiskStatus;
  score: number;
  primaryReason: string;
  reasons: string[];
  suggestedAction: string;
  hasMissingHoldReason: boolean;
}

export interface CustomerStatusResponse {
  reference: string;
  serviceLabel: string;
  statusLabel: string;
  statusKey: "RECEIVED" | "DOCS_CHECKED" | "SUBMITTED" | "ISSUED" | "DELIVERED" | "ON_HOLD";
  receivedOn: string;
  expectedCompletionDate: string;
  message: string;
}
