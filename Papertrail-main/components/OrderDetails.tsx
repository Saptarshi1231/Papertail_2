"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { HoldDialog, type ActionDialogMode } from "@/components/HoldDialog";
import { OrderHistory } from "@/components/OrderHistory";
import { RiskBadge, ServiceIcon, StageBadge } from "@/components/OrderStatusBadge";
import type { AuthUser } from "@/lib/auth";
import { ACTIVE_STAGE_PROGRESSION, SERVICE_SLA_DAYS, STAGE_LABELS } from "@/lib/config";
import { formatHumanDate } from "@/lib/dates";
import type { EnrichedOrder, OrderHistoryRecord } from "@/lib/types";

interface OrderDetailResponse {
  today: string;
  order: EnrichedOrder;
  history: OrderHistoryRecord[];
  error?: string;
}

export function OrderDetails({
  reference,
  initialData,
  currentUser,
}: {
  reference: string;
  initialData: OrderDetailResponse;
  currentUser: AuthUser;
}) {
  const router = useRouter();
  const [data, setData] = useState<OrderDetailResponse>(initialData);
  const [dialogMode, setDialogMode] = useState<ActionDialogMode | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    const res = await fetch(`/api/orders/${encodeURIComponent(reference)}`, {
      cache: "no-store",
    });
    if (res.status === 401) {
      window.location.href = `/login?next=${encodeURIComponent(`/orders/${reference}`)}`;
      return;
    }
    if (res.ok) {
      const next = (await res.json()) as OrderDetailResponse;
      setData(next);
      router.refresh();
    }
  }, [reference, router]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function handleCopyReference() {
    try {
      await navigator.clipboard.writeText(data.order.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  const { order, history } = data;
  const effectiveStage = order.stage === "ON_HOLD" ? order.heldFrom : order.stage;
  const activeStepIndex = effectiveStage
    ? ACTIVE_STAGE_PROGRESSION.indexOf(effectiveStage)
    : -1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition-colors hover:text-[#0e63b8]"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Back to Operations Dashboard
          </Link>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {order.reference}
            </h1>
            <button
              type="button"
              onClick={handleCopyReference}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            <StageBadge stage={order.stage} />
            <RiskBadge riskStatus={order.riskStatus} />
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{order.customerName}</span> · {order.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {order.canAdvance && order.nextStage && (
            <button
              type="button"
              onClick={() => setDialogMode("advance")}
              className="rounded-xl bg-[#0b2545] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#0b2545]/20 transition-colors hover:bg-[#0e63b8]"
            >
              Advance to {STAGE_LABELS[order.nextStage]}
            </button>
          )}
          {order.canHold && (
            <button
              type="button"
              onClick={() => setDialogMode("hold")}
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-100"
            >
              Put on hold
            </button>
          )}
          {order.canResume && (
            <button
              type="button"
              onClick={() => setDialogMode("resume")}
              className="rounded-xl border border-[#0ea5a4]/35 bg-[#0ea5a4]/10 px-4 py-2 text-sm font-semibold text-[#0b7f7e] transition-colors hover:bg-[#0ea5a4]/20"
            >
              Resume order
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {toast}
        </div>
      )}

      {order.stage === "ON_HOLD" && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 ${
            order.hasMissingHoldReason
              ? "border-amber-300 bg-amber-50 text-amber-900"
              : "border-[#0e63b8]/25 bg-[#e8f2fc] text-[#0b2545]"
          }`}
        >
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold">
              {order.hasMissingHoldReason
                ? "Data-quality warning: Order is on hold with no recorded reason"
                : "Order is currently paused on hold"}
            </span>
            <p className="text-sm opacity-90">
              Held from{" "}
              <span className="font-semibold">
                {order.heldFrom ? STAGE_LABELS[order.heldFrom] : "Unknown stage"}
              </span>
              .{" "}
              {order.holdReason
                ? `Internal reason: ${order.holdReason}`
                : "This legacy record was imported with a null holdReason. New holds always require a reason."}
            </p>
            <p className="text-xs opacity-75">
              Note: The SLA clock continues running while an order is on hold.
            </p>
          </div>
        </div>
      )}

      {/* Visual Stage Progression Stepper */}
      <section className="card-elevated rounded-2xl p-6">
        <h2 className="mb-5 text-sm font-bold text-slate-900">Processing Progress</h2>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {ACTIVE_STAGE_PROGRESSION.map((stage, idx) => {
            const completed = activeStepIndex > idx || order.stage === "DELIVERED";
            const current = activeStepIndex === idx && order.stage !== "DELIVERED";
            return (
              <li
                key={stage}
                className={`relative flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                  current
                    ? order.stage === "ON_HOLD"
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-[#0b2545] bg-[#0b2545] text-white shadow-sm shadow-[#0b2545]/20"
                    : completed
                      ? "border-[#0ea5a4]/30 bg-[#e6f6f5] text-[#0b4a4a]"
                      : "border-[#dce4f0] bg-[#f4f7fb]/70 text-slate-400"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    current
                      ? order.stage === "ON_HOLD"
                        ? "bg-amber-600 text-white"
                        : "bg-[#0ea5a4] text-white"
                      : completed
                        ? "bg-[#0ea5a4] text-white"
                        : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {completed ? (
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">{STAGE_LABELS[stage]}</div>
                  <div className="text-[11px] opacity-80">
                    {current
                      ? order.stage === "ON_HOLD"
                        ? "Paused here"
                        : "Current"
                      : completed
                        ? "Completed"
                        : "Pending"}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Two-Column Content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="card-elevated rounded-2xl p-6">
            <h2 className="mb-5 text-base font-bold text-slate-900">
              Operational Details
            </h2>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Service
                </dt>
                <dd className="mt-2 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <ServiceIcon service={order.service} />
                  <span>{order.serviceLabel}</span>
                </dd>
                <dd className="mt-1 text-xs text-slate-500">
                  SLA target: {SERVICE_SLA_DAYS[order.service]} working days
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  SLA Due Date
                </dt>
                <dd
                  className={`mt-2 text-sm font-bold tabular-nums ${
                    order.isLate
                      ? "text-rose-700"
                      : order.isAtRisk
                        ? "text-amber-800"
                        : "text-slate-900"
                  }`}
                >
                  {formatHumanDate(order.dueDate)}
                </dd>
                {order.stage !== "DELIVERED" && (
                  <dd className="mt-1 text-xs text-slate-500">
                    {order.workingDaysUntilDue < 0
                      ? `${Math.abs(order.workingDaysUntilDue)} working days overdue`
                      : order.workingDaysUntilDue === 0
                        ? "Due today"
                        : `${order.workingDaysUntilDue} working days remaining`}
                  </dd>
                )}
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Received On
                </dt>
                <dd className="mt-2 text-sm font-bold tabular-nums text-slate-900">
                  {formatHumanDate(order.receivedOn)}
                </dd>
                <dd className="mt-1 text-xs text-slate-500">
                  Day 1 is the next working day
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Customer Needed By
                </dt>
                <dd className="mt-2 text-sm font-bold tabular-nums text-slate-900">
                  {order.neededBy ? formatHumanDate(order.neededBy) : "Not specified"}
                </dd>
                <dd className="mt-1 text-xs text-slate-500">
                  Separate from SLA due date
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  In Current Stage Since
                </dt>
                <dd className="mt-2 text-sm font-bold tabular-nums text-slate-900">
                  {formatHumanDate(order.stageSince)}
                </dd>
                <dd className="mt-1 text-xs text-slate-500">
                  {order.workingDaysInStage} working days waiting
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Held From Stage
                </dt>
                <dd className="mt-2 text-sm font-bold text-slate-900">
                  {order.heldFrom ? STAGE_LABELS[order.heldFrom] : "—"}
                </dd>
                <dd className="mt-1 text-xs text-slate-500">
                  {order.stage === "ON_HOLD"
                    ? "Restored automatically on resume"
                    : "Not currently on hold"}
                </dd>
              </div>

              <div className="rounded-xl bg-slate-50/80 p-4 ring-1 ring-slate-200/70 sm:col-span-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Internal Hold Reason
                </dt>
                <dd className="mt-2 text-sm text-slate-900">
                  {order.stage === "ON_HOLD"
                    ? order.holdReason ?? (
                        <span className="font-semibold text-amber-800">
                          Missing (legacy import warning)
                        </span>
                      )
                    : "—"}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div className="lg:col-span-5">
          <OrderHistory history={history} />
        </div>
      </div>

      {dialogMode && (
        <HoldDialog
          order={order}
          mode={dialogMode}
          currentUser={currentUser}
          onClose={() => setDialogMode(null)}
          onSuccess={async () => {
            const label =
              dialogMode === "hold"
                ? `Order ${order.reference} placed on hold.`
                : dialogMode === "resume"
                  ? `Order ${order.reference} resumed.`
                  : `Order ${order.reference} advanced.`;
            setDialogMode(null);
            await refresh();
            setToast(label);
          }}
        />
      )}
    </div>
  );
}
