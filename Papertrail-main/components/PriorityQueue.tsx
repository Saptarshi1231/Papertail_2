"use client";

import Link from "next/link";
import { RiskBadge, ServiceIcon, StageBadge } from "@/components/OrderStatusBadge";
import { formatHumanDate } from "@/lib/dates";
import type { PriorityQueueItem } from "@/lib/types";

interface PriorityQueueProps {
  items: PriorityQueueItem[];
  openCount: number;
}

export function PriorityQueue({ items, openCount }: PriorityQueueProps) {
  const maxScore = Math.max(100, ...items.map((i) => i.score));

  return (
    <section
      aria-labelledby="priority-queue-heading"
      className="card-elevated overflow-hidden rounded-2xl"
    >
      <div className="flex flex-col gap-2 border-b border-[#dce4f0] bg-gradient-to-r from-[#0b2545] via-[#0f345d] to-[#0b4b66] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0ea5a4]/25 text-[#66e3e0] ring-1 ring-[#38d3d1]/30">
            <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </span>
          <div>
            <h2 id="priority-queue-heading" className="text-base font-bold text-white">
              Today&apos;s Priority Queue
            </h2>
            <p className="text-xs text-slate-200/85">
              Top {items.length} of {openCount} open orders ranked deterministically by SLA urgency, customer deadline, and wait time.
            </p>
          </div>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#38d3d1]/30 bg-[#0ea5a4]/20 px-3 py-1 text-xs font-semibold text-[#7eeae8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38d3d1]" />
          Explainable ranking
        </span>
      </div>

      {items.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500">
          All orders are delivered — nothing urgent in the queue.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
            <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="py-3 pl-5 pr-3">Rank</th>
                <th scope="col" className="px-3 py-3">Order</th>
                <th scope="col" className="px-3 py-3">Service</th>
                <th scope="col" className="px-3 py-3">Stage</th>
                <th scope="col" className="px-3 py-3">Due</th>
                <th scope="col" className="px-3 py-3">Score</th>
                <th scope="col" className="px-3 py-3">Why prioritized</th>
                <th scope="col" className="py-3 pl-3 pr-5 text-right">Next action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {items.map((item) => {
                const widthPct = Math.max(12, Math.round((item.score / maxScore) * 100));
                return (
                  <tr
                    key={item.reference}
                    className="group transition-colors hover:bg-[#f4f7fb]"
                  >
                    <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                          item.rank === 1
                            ? "bg-rose-600 text-white shadow-xs"
                            : item.rank <= 3
                              ? "bg-amber-500 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.rank}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <Link
                        href={`/orders/${encodeURIComponent(item.reference)}`}
                        className="font-semibold text-[#0b2545] transition-colors group-hover:text-[#0e63b8] hover:underline"
                      >
                        {item.reference}
                      </Link>
                      <div className="text-xs text-slate-500">{item.customerName}</div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
                        <ServiceIcon service={item.service} />
                        <span>{item.serviceLabel}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <StageBadge stage={item.stage} />
                        <RiskBadge riskStatus={item.riskStatus} />
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap tabular-nums text-slate-700">
                      <div className="text-xs font-semibold">
                        {formatHumanDate(item.dueDate)}
                      </div>
                      {item.neededBy && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Need: {formatHumanDate(item.neededBy)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              item.riskStatus === "LATE"
                                ? "bg-rose-500"
                                : item.riskStatus === "AT_RISK"
                                  ? "bg-amber-500"
                                  : "bg-[#0ea5a4]"
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold tabular-nums text-slate-600">
                          {item.score}
                        </span>
                      </div>
                    </td>
                    <td className="max-w-xs px-3 py-3">
                      <div className="text-xs font-semibold text-slate-800">
                        {item.primaryReason}
                      </div>
                      {item.reasons.length > 1 && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {item.reasons.slice(1).join(" ")}
                        </div>
                      )}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <Link
                        href={`/orders/${encodeURIComponent(item.reference)}`}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          item.stage === "ON_HOLD"
                            ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            : "border-[#dce4f0] bg-white text-[#0b2545] hover:border-[#0e63b8] hover:bg-[#e8f2fc] hover:text-[#0e63b8]"
                        }`}
                      >
                        {item.suggestedAction}
                        <span aria-hidden="true">→</span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
