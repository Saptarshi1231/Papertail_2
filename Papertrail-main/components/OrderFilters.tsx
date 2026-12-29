"use client";

import type { OrderStage } from "@/lib/types";

export type StageFilter = "ALL" | OrderStage;
export type RiskFilter = "ALL" | "LATE" | "AT_RISK";

interface OrderFiltersProps {
  stageFilter: StageFilter;
  riskFilter: RiskFilter;
  searchQuery: string;
  onStageChange: (stage: StageFilter) => void;
  onRiskChange: (risk: RiskFilter) => void;
  onSearchChange: (value: string) => void;
  counts: {
    all: number;
    late: number;
    atRisk: number;
  };
}

const STAGE_OPTIONS: { value: StageFilter; label: string }[] = [
  { value: "ALL", label: "All stages" },
  { value: "RECEIVED", label: "Received" },
  { value: "DOCS_CHECKED", label: "Docs checked" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "ISSUED", label: "Issued" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "ON_HOLD", label: "On hold" },
];

export function OrderFilters({
  stageFilter,
  riskFilter,
  searchQuery,
  onStageChange,
  onRiskChange,
  onSearchChange,
  counts,
}: OrderFiltersProps) {
  return (
    <div className="card-elevated space-y-3 rounded-2xl p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <svg
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search reference, customer, email..."
            aria-label="Search orders"
            className="block w-full rounded-xl border border-[#dce4f0] bg-[#f4f7fb]/70 py-2 pl-9 pr-3 text-sm text-[#0b2545] placeholder:text-slate-400 transition-colors focus:border-[#0e63b8] focus:bg-white focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by SLA risk">
          <button
            type="button"
            onClick={() => onRiskChange("ALL")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              riskFilter === "ALL"
                ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            All <span className="ml-1 tabular-nums opacity-75">{counts.all}</span>
          </button>
          <button
            type="button"
            onClick={() => onRiskChange("LATE")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              riskFilter === "LATE"
                ? "border-rose-600 bg-rose-600 text-white shadow-xs"
                : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            Late <span className="ml-1 tabular-nums opacity-80">{counts.late}</span>
          </button>
          <button
            type="button"
            onClick={() => onRiskChange("AT_RISK")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
              riskFilter === "AT_RISK"
                ? "border-amber-600 bg-amber-600 text-white shadow-xs"
                : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
          >
            At risk <span className="ml-1 tabular-nums opacity-80">{counts.atRisk}</span>
          </button>
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3"
        role="group"
        aria-label="Filter by stage"
      >
        {STAGE_OPTIONS.map((option) => {
          const active = stageFilter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onStageChange(option.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0b2545] text-white shadow-xs"
                  : "bg-[#f4f7fb] text-slate-600 hover:bg-[#e3eaf4] hover:text-[#0b2545]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
