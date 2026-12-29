"use client";

import { useState } from "react";
import { BrandMark, FingerprintWatermark } from "@/components/BrandLogo";
import { formatHumanDate } from "@/lib/dates";
import type { CustomerStatusResponse } from "@/lib/types";

const STATUS_BADGE_STYLES: Record<CustomerStatusResponse["statusKey"], string> = {
  RECEIVED: "bg-[#e8f2fc] text-[#0e4f96] ring-[#0e63b8]/25",
  DOCS_CHECKED: "bg-[#e6f6f5] text-[#0b7f7e] ring-[#0ea5a4]/25",
  SUBMITTED: "bg-[#edf2f8] text-[#0b2545] ring-[#0b2545]/20",
  ISSUED: "bg-cyan-50 text-cyan-800 ring-cyan-600/25",
  DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  ON_HOLD: "bg-amber-50 text-amber-800 ring-amber-600/25",
};

const CUSTOMER_STEPS: { key: CustomerStatusResponse["statusKey"]; label: string }[] = [
  { key: "RECEIVED", label: "Received" },
  { key: "DOCS_CHECKED", label: "Verified" },
  { key: "SUBMITTED", label: "Processing" },
  { key: "ISSUED", label: "Issued" },
  { key: "DELIVERED", label: "Delivered" },
];

export default function CustomerStatusPage() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CustomerStatusResponse | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const response = await fetch("/api/customer-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: reference.trim(),
          email: email.trim(),
        }),
      });

      const data = (await response.json()) as {
        status?: CustomerStatusResponse;
        error?: string;
      };

      if (!response.ok || !data.status) {
        setError(
          data.error ??
            "We could not find an order matching that reference and email address."
        );
      } else {
        setResult(data.status);
      }
    } catch {
      setError("Unable to reach the status service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const activeStepIndex = result
    ? CUSTOMER_STEPS.findIndex((s) => s.key === result.statusKey)
    : -1;

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      {/* Globeia Hero Banner */}
      <div className="bg-globeia-hero relative overflow-hidden rounded-2xl px-6 py-9 text-center text-white shadow-lg shadow-[#0b2545]/10 sm:px-10">
        <div className="bg-auth-grid pointer-events-none absolute inset-0" />
        <FingerprintWatermark className="pointer-events-none absolute -bottom-16 -right-12 h-60 w-60 text-[#38d3d1]/20" />
        <FingerprintWatermark className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 text-[#38a3f1]/15" />

        <div className="relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#38d3d1]/35 bg-[#0ea5a4]/20 px-3 py-1 text-xs font-semibold text-[#7eeae8]">
            <BrandMark className="h-3.5 w-3.5" />
            Globeia · Secure Applicant Tracking
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
            Track your document order
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-200/90">
            Check real-time progress for your fingerprinting, police clearance, or apostille request.
          </p>
        </div>
      </div>

      {/* Lookup Card */}
      <form
        onSubmit={handleSubmit}
        className="card-elevated space-y-4 rounded-2xl p-6 sm:p-7"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="order-reference"
              className="block text-sm font-semibold text-[#0b2545]"
            >
              Order reference
            </label>
            <input
              id="order-reference"
              type="text"
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="PT-1001"
              autoComplete="off"
              className="mt-1.5 block w-full rounded-xl border border-[#cdd8e6] bg-white px-3.5 py-2.5 text-sm text-[#0b2545] placeholder:text-slate-400 focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="customer-email"
              className="block text-sm font-semibold text-[#0b2545]"
            >
              Email address
            </label>
            <input
              id="customer-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="mt-1.5 block w-full rounded-xl border border-[#cdd8e6] bg-white px-3.5 py-2.5 text-sm text-[#0b2545] placeholder:text-slate-400 focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            <svg className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-[#0b2545] to-[#0e63b8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0b2545]/20 transition-all hover:from-[#10325c] hover:to-[#0c56a0] disabled:opacity-60"
        >
          {loading ? "Checking status..." : "Check order status"}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <svg className="h-3.5 w-3.5 text-[#0ea5a4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Both reference and email must match. Internal notes are never shown.
        </p>
      </form>

      {result && (
        <section
          aria-live="polite"
          className="card-elevated overflow-hidden rounded-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce4f0] bg-[#f4f7fb] px-6 py-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0e63b8]">
                Order {result.reference}
              </p>
              <h2 className="mt-0.5 text-lg font-bold text-[#0b2545]">
                {result.serviceLabel}
              </h2>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${STATUS_BADGE_STYLES[result.statusKey]}`}
            >
              {result.statusLabel}
            </span>
          </div>

          <div className="p-6">
            {result.statusKey !== "ON_HOLD" && (
              <ol className="mb-6 grid grid-cols-5 gap-2">
                {CUSTOMER_STEPS.map((step, idx) => {
                  const done =
                    idx < activeStepIndex || result.statusKey === "DELIVERED";
                  const current =
                    idx === activeStepIndex && result.statusKey !== "DELIVERED";
                  return (
                    <li key={step.key} className="text-center">
                      <div
                        className={`mx-auto h-1.5 w-full rounded-full ${
                          done
                            ? "bg-[#0ea5a4]"
                            : current
                              ? "bg-[#0b2545]"
                              : "bg-slate-200"
                        }`}
                      />
                      <span
                        className={`mt-1.5 block text-[11px] font-medium ${
                          current
                            ? "font-bold text-[#0b2545]"
                            : done
                              ? "text-[#0b7f7e]"
                              : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <p className="text-sm leading-relaxed text-slate-700">
              {result.message}
            </p>

            <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-[#f4f7fb] p-4 ring-1 ring-[#dce4f0] sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Received date
                </dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#0b2545]">
                  {formatHumanDate(result.receivedOn)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Expected completion date
                </dt>
                <dd className="mt-1 text-sm font-bold tabular-nums text-[#0b2545]">
                  {formatHumanDate(result.expectedCompletionDate)}
                </dd>
              </div>
            </dl>
          </div>
        </section>
      )}
    </div>
  );
}
