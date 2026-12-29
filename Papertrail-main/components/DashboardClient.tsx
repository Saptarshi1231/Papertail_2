"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HoldDialog, type ActionDialogMode } from "@/components/HoldDialog";
import { OrderFilters, type RiskFilter, type StageFilter } from "@/components/OrderFilters";
import { OrderTable } from "@/components/OrderTable";
import { PriorityQueue } from "@/components/PriorityQueue";
import type { AuthUser } from "@/lib/auth";
import type { EnrichedOrder, PriorityQueueItem } from "@/lib/types";

export interface DashboardSummary {
  total: number;
  open: number;
  late: number;
  atRisk: number;
  onHold: number;
  delivered: number;
  missingHoldReason: number;
}

export interface DashboardPayload {
  today: string;
  summary: DashboardSummary;
  orders: EnrichedOrder[];
  priorityQueue: PriorityQueueItem[];
}

export function DashboardClient({
  initialData,
  currentUser,
}: {
  initialData: DashboardPayload;
  currentUser: AuthUser;
}) {
  const [data, setData] = useState<DashboardPayload>(initialData);
  const [stageFilter, setStageFilter] = useState<StageFilter>("ALL");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<{
    order: EnrichedOrder;
    mode: ActionDialogMode;
  } | null>(null);

  const firstName = currentUser.name.trim().split(/\s+/)[0] ?? currentUser.name;

  const fetchOrders = useCallback(async (stage: StageFilter, risk: RiskFilter) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (stage !== "ALL") params.set("stage", stage);
      if (risk !== "ALL") params.set("risk", risk);
      const query = params.toString();
      const res = await fetch(`/api/orders${query ? `?${query}` : ""}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        window.location.href = "/login?next=/orders";
        return;
      }
      const json = (await res.json()) as DashboardPayload & { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to load orders.");
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while refreshing orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleStageChange = (stage: StageFilter) => {
    setStageFilter(stage);
    void fetchOrders(stage, riskFilter);
  };

  const handleRiskChange = (risk: RiskFilter) => {
    setRiskFilter(risk);
    void fetchOrders(stageFilter, risk);
  };

  const visibleOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.orders;
    return data.orders.filter(
      (o) =>
        o.reference.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.serviceLabel.toLowerCase().includes(q)
    );
  }, [data.orders, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0e63b8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5a4]" />
            Globeia Document Operations
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0b2545] sm:text-[28px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor fingerprinting, police clearance, and apostille SLAs across today&apos;s queue.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {loading ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f2fc] px-3 py-1 font-semibold text-[#0e63b8]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0e63b8]" />
              Refreshing...
            </span>
          ) : (
            <span className="rounded-full border border-[#dce4f0] bg-white px-3 py-1 font-medium tabular-nums text-[#0b2545] shadow-xs">
              Showing {visibleOrders.length} of {data.summary.total} orders
            </span>
          )}
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card-elevated rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Open Orders
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0b2545]/8 text-[#0b2545]">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
            {data.summary.open}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.summary.delivered} completed & delivered
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleRiskChange(riskFilter === "LATE" ? "ALL" : "LATE")}
          className={`card-elevated rounded-2xl p-5 text-left transition-all ${
            riskFilter === "LATE"
              ? "ring-2 ring-rose-500 bg-rose-50/40"
              : "hover:border-rose-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700">
              Late Orders
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-rose-700">
            {data.summary.late}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {riskFilter === "LATE" ? "Filter active · click to clear" : "Past SLA due date"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleRiskChange(riskFilter === "AT_RISK" ? "ALL" : "AT_RISK")}
          className={`card-elevated rounded-2xl p-5 text-left transition-all ${
            riskFilter === "AT_RISK"
              ? "ring-2 ring-amber-500 bg-amber-50/40"
              : "hover:border-amber-300 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-800">
              At Risk
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-amber-800">
            {data.summary.atRisk}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {riskFilter === "AT_RISK" ? "Filter active · click to clear" : "Due today or within 2 wd"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleStageChange(stageFilter === "ON_HOLD" ? "ALL" : "ON_HOLD")}
          className={`card-elevated rounded-2xl p-5 text-left transition-all ${
            stageFilter === "ON_HOLD"
              ? "ring-2 ring-[#0ea5a4] bg-[#e6f6f5]/50"
              : "hover:border-[#0ea5a4]/50 hover:shadow-md"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0b7f7e]">
              On Hold
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0ea5a4]/12 text-[#0b7f7e]">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-[#0b2545]">
            {data.summary.onHold}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {data.summary.missingHoldReason > 0
              ? `${data.summary.missingHoldReason} missing hold reason`
              : "All hold reasons recorded"}
          </div>
        </button>
      </div>

      {data.summary.missingHoldReason > 0 && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-900"
        >
          <svg
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div>
            <span className="font-semibold">Data-quality notice:</span>{" "}
            {data.summary.missingHoldReason} legacy held{" "}
            {data.summary.missingHoldReason === 1 ? "order has" : "orders have"} no recorded
            hold reason. All new hold actions require a reason.
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-xs"
        >
          <svg className="h-4 w-4 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {toast}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Part 2: Today's Priority Queue */}
      <PriorityQueue items={data.priorityQueue} openCount={data.summary.open} />

      {/* Full Order List */}
      <section aria-labelledby="all-orders-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="all-orders-heading" className="text-base font-bold text-slate-900">
            All Orders
          </h2>
          {(stageFilter !== "ALL" || riskFilter !== "ALL" || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStageFilter("ALL");
                setRiskFilter("ALL");
                void fetchOrders("ALL", "ALL");
              }}
              className="text-xs font-semibold text-[#0e63b8] hover:text-[#0b2545] hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
        <OrderFilters
          stageFilter={stageFilter}
          riskFilter={riskFilter}
          searchQuery={searchQuery}
          onStageChange={handleStageChange}
          onRiskChange={handleRiskChange}
          onSearchChange={setSearchQuery}
          counts={{
            all: data.summary.total,
            late: data.summary.late,
            atRisk: data.summary.atRisk,
          }}
        />
        <OrderTable
          orders={visibleOrders}
          onAction={(order, mode) => setActiveAction({ order, mode })}
        />
      </section>

      {activeAction && (
        <HoldDialog
          order={activeAction.order}
          mode={activeAction.mode}
          currentUser={currentUser}
          onClose={() => setActiveAction(null)}
          onSuccess={async () => {
            const ref = activeAction.order.reference;
            const mode = activeAction.mode;
            setActiveAction(null);
            await fetchOrders(stageFilter, riskFilter);
            setToast(
              mode === "hold"
                ? `Order ${ref} placed on hold.`
                : mode === "resume"
                  ? `Order ${ref} resumed.`
                  : `Order ${ref} moved to the next stage.`
            );
          }}
        />
      )}
    </div>
  );
}
