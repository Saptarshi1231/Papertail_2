import { describe, expect, it } from "vitest";
import { buildPriorityQueue } from "@/lib/order-priority";
import type { OrderRecord } from "@/lib/types";

const TODAY = "2027-01-11";

function makeOrder(overrides: Partial<OrderRecord> & Pick<OrderRecord, "reference">): OrderRecord {
  return {
    id: 1,
    customerName: "Test Customer",
    email: "test@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-08",
    stage: "RECEIVED",
    stageSince: "2027-01-08",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    createdAt: "2027-01-08T00:00:00.000Z",
    updatedAt: "2027-01-08T00:00:00.000Z",
    ...overrides,
  };
}

describe("priority queue algorithm", () => {
  it("excludes delivered orders", () => {
    const queue = buildPriorityQueue(
      [
        makeOrder({
          reference: "PT-DELIVERED",
          receivedOn: "2026-12-01",
          stage: "DELIVERED",
        }),
        makeOrder({
          reference: "PT-OPEN",
          receivedOn: "2027-01-08",
          stage: "RECEIVED",
        }),
      ],
      { today: TODAY }
    );

    expect(queue.map((q) => q.reference)).toEqual(["PT-OPEN"]);
  });

  it("ranks overdue SLA orders ahead of on-track orders", () => {
    const queue = buildPriorityQueue(
      [
        makeOrder({
          reference: "PT-ON-TRACK",
          receivedOn: "2027-01-08",
          service: "POLICE_CERT",
        }),
        makeOrder({
          reference: "PT-LATE",
          receivedOn: "2026-12-23",
          service: "POLICE_CERT",
          stage: "SUBMITTED",
          stageSince: "2026-12-30",
        }),
      ],
      { today: TODAY }
    );

    expect(queue[0]?.reference).toBe("PT-LATE");
    expect(queue[0]?.primaryReason).toMatch(/overdue/i);
  });

  it("uses customer neededBy deadlines to boost priority", () => {
    const queue = buildPriorityQueue(
      [
        makeOrder({
          reference: "PT-NO-DEADLINE",
          receivedOn: "2027-01-08",
          service: "FINGERPRINT",
          neededBy: null,
        }),
        makeOrder({
          reference: "PT-URGENT-NEEDED",
          receivedOn: "2027-01-08",
          service: "FINGERPRINT",
          neededBy: "2027-01-12", // tomorrow
        }),
      ],
      { today: TODAY }
    );

    expect(queue[0]?.reference).toBe("PT-URGENT-NEEDED");
    expect(queue[0]?.reasons.some((r) => /tomorrow/i.test(r))).toBe(true);
  });

  it("labels on-hold orders with 'Resolve hold' as their next action", () => {
    const queue = buildPriorityQueue(
      [
        makeOrder({
          reference: "PT-1009",
          receivedOn: "2026-12-23",
          service: "POLICE_CERT",
          stage: "ON_HOLD",
          stageSince: "2026-12-29",
          heldFrom: "DOCS_CHECKED",
          holdReason: null,
        }),
      ],
      { today: TODAY }
    );

    expect(queue[0]?.suggestedAction).toBe("Resolve hold");
    expect(queue[0]?.hasMissingHoldReason).toBe(true);
  });

  it("returns at most 10 orders deterministically for 40 open orders", () => {
    const fortyOrders: OrderRecord[] = Array.from({ length: 40 }, (_, i) =>
      makeOrder({
        id: i + 1,
        reference: `PT-${2000 + i}`,
        receivedOn: i % 3 === 0 ? "2026-12-23" : "2027-01-06",
        service: i % 2 === 0 ? "POLICE_CERT" : "FINGERPRINT",
        stage: i % 5 === 0 ? "ON_HOLD" : "DOCS_CHECKED",
        heldFrom: i % 5 === 0 ? "RECEIVED" : null,
        holdReason: i % 5 === 0 ? "Waiting on scan" : null,
      })
    );

    const run1 = buildPriorityQueue(fortyOrders, { today: TODAY });
    const run2 = buildPriorityQueue([...fortyOrders].reverse(), { today: TODAY });

    expect(run1).toHaveLength(10);
    expect(run1.map((item) => item.reference)).toEqual(run2.map((item) => item.reference));
    expect(run1.map((item) => item.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});
