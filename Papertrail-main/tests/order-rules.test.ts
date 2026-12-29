import { describe, expect, it } from "vitest";
import {
  normalizeEmail,
  toCustomerStatus,
  validateHoldTransition,
  validateResumeTransition,
  validateStageTransition,
} from "@/lib/order-rules";
import { validateCustomerLookupInput, validateHoldBody } from "@/lib/validation";

describe("order workflow rules", () => {
  it("allows valid sequential stage transitions", () => {
    expect(validateStageTransition("RECEIVED", "DOCS_CHECKED")).toEqual({
      ok: true,
      nextStage: "DOCS_CHECKED",
    });
    expect(validateStageTransition("DOCS_CHECKED", "SUBMITTED")).toEqual({
      ok: true,
      nextStage: "SUBMITTED",
    });
    expect(validateStageTransition("SUBMITTED", "ISSUED")).toEqual({
      ok: true,
      nextStage: "ISSUED",
    });
    expect(validateStageTransition("ISSUED", "DELIVERED")).toEqual({
      ok: true,
      nextStage: "DELIVERED",
    });
  });

  it("rejects stage skipping", () => {
    const result = validateStageTransition("RECEIVED", "SUBMITTED");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/skip/i);
    }
  });

  it("rejects backward stage transitions", () => {
    const result = validateStageTransition("SUBMITTED", "DOCS_CHECKED");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/backward/i);
    }
  });

  it("forbids advancing a delivered order", () => {
    const result = validateStageTransition("DELIVERED");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/delivered/i);
    }
  });

  it("forbids advancing an order while on hold", () => {
    const result = validateStageTransition("ON_HOLD");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/on hold/i);
    }
  });

  it("forbids holding a delivered order", () => {
    const result = validateHoldTransition("DELIVERED", "Customer requested pause");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/delivered/i);
    }
  });

  it("requires a non-empty reason for new holds", () => {
    expect(validateHoldTransition("RECEIVED", "").ok).toBe(false);
    expect(validateHoldTransition("RECEIVED", "   ").ok).toBe(false);
    expect(validateHoldTransition("RECEIVED", null).ok).toBe(false);
    expect(validateHoldBody({ actorName: "Alex", reason: "  " }).ok).toBe(false);
    expect(validateHoldTransition("RECEIVED", "Passport scan blurry")).toEqual({
      ok: true,
      reason: "Passport scan blurry",
    });
  });

  it("restores heldFrom when resuming an order on hold", () => {
    const result = validateResumeTransition("ON_HOLD", "DOCS_CHECKED");
    expect(result).toEqual({ ok: true, restoreStage: "DOCS_CHECKED" });

    // Cannot resume an order that is not on hold
    expect(validateResumeTransition("SUBMITTED", null).ok).toBe(false);
  });
});

describe("customer status portal privacy & normalization", () => {
  it("normalizes email whitespace and casing", () => {
    expect(normalizeEmail("  Mei.Tanaka@Example.com  ")).toBe("mei.tanaka@example.com");
    const parsed = validateCustomerLookupInput("pt-1003", "  MEI.TANAKA@EXAMPLE.COM ");
    expect(parsed).toEqual({
      ok: true,
      data: {
        reference: "PT-1003",
        email: "mei.tanaka@example.com",
      },
    });
  });

  it("rejects malformed email lookup inputs", () => {
    expect(validateCustomerLookupInput("", "a@b.com").ok).toBe(false);
    expect(validateCustomerLookupInput("PT-1001", "not-an-email").ok).toBe(false);
  });

  it("never exposes internal fields for held or active orders", () => {
    const publicHeld = toCustomerStatus({
      reference: "PT-1004",
      service: "POLICE_CERT",
      stage: "ON_HOLD",
      receivedOn: "2027-01-04",
    });

    expect(publicHeld.statusKey).toBe("ON_HOLD");
    expect(publicHeld.serviceLabel).toBe("Police Certificate");
    expect(publicHeld.message).toMatch(/temporarily paused/i);
    expect(publicHeld.message).not.toMatch(/passport/i);
    expect(Object.keys(publicHeld).sort()).toEqual([
      "expectedCompletionDate",
      "message",
      "receivedOn",
      "reference",
      "serviceLabel",
      "statusKey",
      "statusLabel",
    ]);
  });
});
