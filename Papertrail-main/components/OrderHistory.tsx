import { STAGE_LABELS } from "@/lib/config";
import type { HistoryAction, OrderHistoryRecord } from "@/lib/types";

const ACTION_LABELS: Record<HistoryAction, string> = {
  IMPORTED: "Order imported",
  STAGE_ADVANCED: "Stage advanced",
  PUT_ON_HOLD: "Placed on hold",
  RESUMED: "Resumed from hold",
};

const ACTION_DOT_STYLES: Record<HistoryAction, string> = {
  IMPORTED: "bg-slate-400",
  STAGE_ADVANCED: "bg-[#0e63b8]",
  PUT_ON_HOLD: "bg-amber-500",
  RESUMED: "bg-[#0ea5a4]",
};

function formatTimestamp(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return (
    new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " UTC"
  );
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function OrderHistory({ history }: { history: OrderHistoryRecord[] }) {
  return (
    <section
      aria-labelledby="audit-history-heading"
      className="card-elevated rounded-2xl p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 id="audit-history-heading" className="text-base font-bold text-slate-900">
            Audit History
          </h2>
          <p className="text-xs text-slate-500">
            Immutable log of all recorded actions.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-slate-600">
          {history.length}
        </span>
      </div>

      {history.length === 0 ? (
        <p className="text-sm text-slate-500">No history entries recorded yet.</p>
      ) : (
        <ol className="relative ml-2 border-l border-slate-200 pl-6">
          {history.map((entry) => (
            <li key={entry.id} className="mb-6 last:mb-0">
              <span
                className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${ACTION_DOT_STYLES[entry.action]}`}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {ACTION_LABELS[entry.action]}
                  </span>
                  <time className="text-[11px] tabular-nums text-slate-400">
                    {formatTimestamp(entry.createdAt)}
                  </time>
                </div>

                {(entry.fromStage || entry.toStage) && (
                  <div className="mt-0.5">
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {entry.fromStage ? STAGE_LABELS[entry.fromStage] : "None"}
                      <span aria-hidden="true">→</span>
                      {entry.toStage ? STAGE_LABELS[entry.toStage] : "None"}
                    </span>
                  </div>
                )}

                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0b2545]/10 text-[10px] font-bold text-[#0b2545]">
                    {getInitials(entry.actorName)}
                  </span>
                  <span className="font-medium text-slate-700">{entry.actorName}</span>
                </div>

                {entry.reason && (
                  <p className="mt-2 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    {entry.reason}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
