"use client";

import Link from "next/link";
import {
  RiskBadge,
  ServiceIcon,
  StageBadge,
  StageProgressDots,
} from "@/components/OrderStatusBadge";
import type { ActionDialogMode } from "@/components/HoldDialog";
import { STAGE_LABELS } from "@/lib/config";
import { formatHumanDate } from "@/lib/dates";
import type { EnrichedOrder } from "@/lib/types";

interface OrderTableProps {
  orders: EnrichedOrder[];
  onAction: (order: EnrichedOrder, mode: ActionDialogMode) => void;
}

export function OrderTable({ orders, onAction }: OrderTableProps) {
  if (orders.length === 0) {
    return (
      <div className="card-elevated rounded-2xl border-dashed px-6 py-14 text-center">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-800">
          No orders match your current filters
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Try clearing the search query, stage filter, or SLA risk filter.
        </p>
      </div>
    );
  }

  return (
    <div className="card-elevated overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
          <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="py-3.5 pl-5 pr-3">Reference</th>
              <th scope="col" className="px-3 py-3.5">Customer</th>
              <th scope="col" className="px-3 py-3.5">Service</th>
              <th scope="col" className="px-3 py-3.5">Stage & Progress</th>
              <th scope="col" className="px-3 py-3.5">Received</th>
              <th scope="col" className="px-3 py-3.5">Due date</th>
              <th scope="col" className="px-3 py-3.5">Needed by</th>
              <th scope="col" className="px-3 py-3.5">Status</th>
              <th scope="col" className="py-3.5 pl-3 pr-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {orders.map((order) => (
              <tr
                key={order.reference}
                className={`group transition-colors hover:bg-slate-50/90 ${
                  order.isLate
                    ? "border-l-[3px] border-l-rose-500 bg-rose-50/20"
                    : order.isAtRisk
                      ? "border-l-[3px] border-l-amber-400"
                      : "border-l-[3px] border-l-transparent"
                }`}
              >
                <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                  <Link
                    href={`/orders/${encodeURIComponent(order.reference)}`}
                    className="font-bold text-[#0b2545] group-hover:text-[#0e63b8] hover:underline"
                  >
                    {order.reference}
                  </Link>
                  {order.hasMissingHoldReason && (
                    <span
                      className="ml-2 inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800"
                      title="Legacy data-quality warning: order is on hold with no recorded reason"
                    >
                      No reason
                    </span>
                  )}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap">
                  <div className="font-semibold text-slate-800">{order.customerName}</div>
                  <div className="text-xs text-slate-500">{order.email}</div>
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <ServiceIcon service={order.service} />
                    <span>{order.serviceLabel}</span>
                  </div>
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap">
                  <StageBadge stage={order.stage} />
                  <StageProgressDots stage={order.stage} heldFrom={order.heldFrom} />
                  {order.stage === "ON_HOLD" && order.heldFrom && (
                    <div className="mt-1 text-[11px] text-slate-500">
                      From {STAGE_LABELS[order.heldFrom]}
                    </div>
                  )}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap text-xs tabular-nums text-slate-600">
                  {formatHumanDate(order.receivedOn)}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap tabular-nums">
                  <div
                    className={`text-xs font-bold ${
                      order.isLate
                        ? "text-rose-700"
                        : order.isAtRisk
                          ? "text-amber-800"
                          : "text-slate-700"
                    }`}
                  >
                    {formatHumanDate(order.dueDate)}
                  </div>
                  {order.stage !== "DELIVERED" && (
                    <div className="text-[11px] text-slate-500">
                      {order.workingDaysUntilDue < 0
                        ? `${Math.abs(order.workingDaysUntilDue)} wd overdue`
                        : order.workingDaysUntilDue === 0
                          ? "Due today"
                          : `In ${order.workingDaysUntilDue} wd`}
                    </div>
                  )}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap text-xs tabular-nums text-slate-600">
                  {order.neededBy ? (
                    formatHumanDate(order.neededBy)
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="px-3 py-3.5 whitespace-nowrap">
                  <RiskBadge riskStatus={order.riskStatus} />
                </td>
                <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    {order.canAdvance && order.nextStage && (
                      <button
                        type="button"
                        onClick={() => onAction(order, "advance")}
                        className="rounded-lg bg-[#0b2545] px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0e63b8]"
                        title={`Advance to ${STAGE_LABELS[order.nextStage]}`}
                      >
                        Advance
                      </button>
                    )}
                    {order.canHold && (
                      <button
                        type="button"
                        onClick={() => onAction(order, "hold")}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100"
                      >
                        Hold
                      </button>
                    )}
                    {order.canResume && (
                      <button
                        type="button"
                        onClick={() => onAction(order, "resume")}
                        className="rounded-lg border border-[#0ea5a4]/30 bg-[#0ea5a4]/10 px-2.5 py-1.5 text-xs font-semibold text-[#0b7f7e] transition-colors hover:bg-[#0ea5a4]/20"
                      >
                        Resume
                      </button>
                    )}
                    <Link
                      href={`/orders/${encodeURIComponent(order.reference)}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Details
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
