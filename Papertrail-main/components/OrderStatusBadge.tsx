import { ACTIVE_STAGE_PROGRESSION, STAGE_LABELS } from "@/lib/config";
import type { ActiveOrderStage, OrderStage, RiskStatus, ServiceType } from "@/lib/types";

const STAGE_STYLES: Record<OrderStage, string> = {
  RECEIVED: "bg-[#e8f2fc] text-[#0e4f96] ring-[#0e63b8]/25",
  DOCS_CHECKED: "bg-[#e6f6f5] text-[#0b7f7e] ring-[#0ea5a4]/25",
  SUBMITTED: "bg-[#edf2f8] text-[#0b2545] ring-[#0b2545]/20",
  ISSUED: "bg-cyan-50 text-cyan-800 ring-cyan-600/25",
  DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  ON_HOLD: "bg-amber-50 text-amber-800 ring-amber-600/25",
};

const RISK_CONFIG: Record<RiskStatus, { label: string; className: string; dot: string }> = {
  LATE: {
    label: "Late",
    className: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500 animate-pulse",
  },
  AT_RISK: {
    label: "At Risk",
    className: "bg-amber-50 text-amber-800 ring-amber-600/25",
    dot: "bg-amber-500",
  },
  ON_TRACK: {
    label: "On Track",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  DELIVERED: {
    label: "Delivered",
    className: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dot: "bg-slate-400",
  },
};

export function StageBadge({ stage }: { stage: OrderStage }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${STAGE_STYLES[stage]}`}
    >
      {STAGE_LABELS[stage]}
    </span>
  );
}

export function RiskBadge({ riskStatus }: { riskStatus: RiskStatus }) {
  const cfg = RISK_CONFIG[riskStatus];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${cfg.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} aria-hidden="true" />
      {cfg.label}
    </span>
  );
}

export function StageProgressDots({
  stage,
  heldFrom,
}: {
  stage: OrderStage;
  heldFrom: ActiveOrderStage | null;
}) {
  const activeStage = stage === "ON_HOLD" ? heldFrom : stage;
  const activeIndex = activeStage
    ? ACTIVE_STAGE_PROGRESSION.indexOf(activeStage)
    : -1;

  return (
    <div
      className="mt-1.5 flex items-center gap-1"
      aria-label={`Stage progress: ${STAGE_LABELS[stage]}`}
    >
      {ACTIVE_STAGE_PROGRESSION.map((step, idx) => {
        const done = idx < activeIndex || stage === "DELIVERED";
        const current = idx === activeIndex && stage !== "DELIVERED";
        return (
          <span
            key={step}
            className={`h-1.5 w-4 rounded-full transition-colors ${
              current
                ? stage === "ON_HOLD"
                  ? "bg-amber-500"
                  : "bg-[#0e63b8]"
                : done
                  ? "bg-[#0ea5a4]"
                  : "bg-slate-200"
            }`}
            title={STAGE_LABELS[step]}
          />
        );
      })}
    </div>
  );
}

export function ServiceIcon({ service }: { service: ServiceType }) {
  if (service === "POLICE_CERT") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0b2545]/8 text-[#0b2545]">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      </span>
    );
  }
  if (service === "APOSTILLE") {
    return (
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0e63b8]/10 text-[#0e63b8]">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="6" />
          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
        </svg>
      </span>
    );
  }
  return (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0ea5a4]/12 text-[#0b7f7e]">
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2 12C2 6.5 6.5 2 12 2a10 10 0 0 1 8 4" />
        <path d="M5 19.5C5.5 18 6 15 6 12c0-.7.12-1.37.34-2" />
        <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
        <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
      </svg>
    </span>
  );
}
