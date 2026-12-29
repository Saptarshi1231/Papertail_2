"use client";

import { useEffect, useState } from "react";
import type { AuthUser } from "@/lib/auth";
import { STAGE_LABELS } from "@/lib/config";
import type { EnrichedOrder } from "@/lib/types";

export type ActionDialogMode = "advance" | "hold" | "resume";

interface HoldDialogProps {
  order: EnrichedOrder;
  mode: ActionDialogMode;
  currentUser: AuthUser;
  onClose: () => void;
  onSuccess: () => void;
}

export function HoldDialog({
  order,
  mode,
  currentUser,
  onClose,
  onSuccess,
}: HoldDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const title =
    mode === "hold"
      ? `Put ${order.reference} on hold`
      : mode === "resume"
        ? `Resume ${order.reference}`
        : `Advance ${order.reference}`;

  const toStageLabel =
    mode === "hold"
      ? "On Hold"
      : mode === "resume"
        ? order.heldFrom
          ? STAGE_LABELS[order.heldFrom]
          : "Previous stage"
        : order.nextStage
          ? STAGE_LABELS[order.nextStage]
          : "Next stage";

  const description =
    mode === "hold"
      ? "The previous stage will be saved so the order can be resumed later. Note: the SLA clock continues running while on hold."
      : mode === "resume"
        ? "The order will return to its saved stage and the internal hold reason will be cleared."
        : "Move this order to the next step in the linear workflow.";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (mode === "hold" && !reason.trim()) {
      setError("A hold reason is required.");
      return;
    }

    setSubmitting(true);
    try {
      let endpoint = `/api/orders/${encodeURIComponent(order.reference)}`;
      let method: "PATCH" | "POST" = "PATCH";
      let payload: Record<string, string> = {};

      if (mode === "hold") {
        endpoint = `/api/orders/${encodeURIComponent(order.reference)}/hold`;
        method = "POST";
        payload = { reason: reason.trim() };
      } else if (mode === "resume") {
        endpoint = `/api/orders/${encodeURIComponent(order.reference)}/resume`;
        method = "POST";
        payload = reason.trim() ? { note: reason.trim() } : {};
      } else {
        payload = {
          ...(order.nextStage ? { targetStage: order.nextStage } : {}),
          ...(reason.trim() ? { note: reason.trim() } : {}),
        };
      }

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "The action could not be completed.");
        setSubmitting(false);
        return;
      }

      onSuccess();
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="action-dialog-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="action-dialog-title" className="text-lg font-bold text-slate-900">
              {title}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close dialog"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Visual transition summary */}
        <div className="mt-4 flex items-center justify-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 text-xs font-semibold">
          <span className="rounded-md bg-white px-2.5 py-1 text-slate-700 shadow-xs ring-1 ring-slate-200">
            {STAGE_LABELS[order.stage]}
          </span>
          <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
          <span
            className={`rounded-md px-2.5 py-1 shadow-xs ring-1 ${
              mode === "hold"
                ? "bg-amber-50 text-amber-800 ring-amber-200"
                : mode === "resume"
                  ? "bg-[#e6f6f5] text-[#0b7f7e] ring-[#0ea5a4]/30"
                  : "bg-[#e8f2fc] text-[#0e4f96] ring-[#0e63b8]/25"
            }`}
          >
            {toStageLabel}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="action-reason"
              className="block text-sm font-medium text-slate-700"
            >
              {mode === "hold" ? (
                <>
                  Hold reason <span className="text-rose-600">*</span>
                </>
              ) : (
                "Optional audit note"
              )}
            </label>
            <textarea
              id="action-reason"
              rows={3}
              autoFocus
              required={mode === "hold"}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                mode === "hold"
                  ? "Explain why this order is paused (internal only)..."
                  : "Optional context for the audit timeline..."
              }
              className="mt-1.5 block w-full rounded-xl border border-[#cdd8e6] px-3.5 py-2.5 text-sm text-[#0b2545] placeholder:text-slate-400 focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200/70">
            <svg className="h-3.5 w-3.5 text-[#0ea5a4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>
              Recorded automatically as <strong className="text-slate-900">{currentUser.name}</strong>
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-60 ${
                mode === "hold"
                  ? "bg-amber-600 hover:bg-amber-700"
                  : mode === "resume"
                    ? "bg-[#0ea5a4] hover:bg-[#0b8584]"
                    : "bg-[#0b2545] hover:bg-[#0e63b8]"
              }`}
            >
              {submitting
                ? "Saving..."
                : mode === "hold"
                  ? "Place on hold"
                  : mode === "resume"
                    ? "Resume order"
                    : "Confirm advance"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
