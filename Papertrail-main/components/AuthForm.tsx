"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BrandMark, FingerprintWatermark } from "@/components/BrandLogo";

interface AuthFormProps {
  mode: "login" | "signup";
}

function getSafeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/orders";
  }
  return raw;
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSignup = mode === "signup";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const payload = isSignup
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Authentication failed. Please try again.");
        setLoading(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setEmail("ops@papertrail.local");
    setPassword("papertrail123");
    setError(null);
  }

  return (
    <div className="mx-auto my-2 grid max-w-5xl overflow-hidden rounded-2xl border border-[#dce4f0] bg-white shadow-xl shadow-[#0b2545]/8 lg:grid-cols-12">
      {/* Left Globeia Navy Biometric Panel */}
      <div className="bg-globeia-hero relative flex flex-col justify-between overflow-hidden p-8 text-white lg:col-span-5 lg:p-10">
        <div className="bg-auth-grid pointer-events-none absolute inset-0" />
        <FingerprintWatermark className="pointer-events-none absolute -bottom-14 -right-14 h-72 w-72 text-[#38d3d1]/20" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#38d3d1]/30 bg-[#0ea5a4]/15 px-3 py-1 text-xs font-semibold text-[#7eeae8] backdrop-blur">
            <BrandMark className="h-3.5 w-3.5" />
            Globeia Verification Platform
          </div>

          <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight text-white">
            Trusted fingerprinting &amp; document tracking.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-200/90">
            Coordinate police clearances, apostilles, and FD-258 / RCMP fingerprinting submissions with strict SLA visibility and verified audit history.
          </p>

          <ul className="mt-8 space-y-4 text-sm text-slate-100">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0ea5a4]/25 text-[#66e3e0]">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span>
                <strong className="font-semibold text-white">Daily Priority Queue</strong> — surfaces the top 10 urgent orders every morning.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0ea5a4]/25 text-[#66e3e0]">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span>
                <strong className="font-semibold text-white">Compliance-Ready Audit Log</strong> — every stage change attributed to your account.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0ea5a4]/25 text-[#66e3e0]">
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span>
                <strong className="font-semibold text-white">Private Client Portal</strong> — applicants track orders without exposing internal notes.
              </span>
            </li>
          </ul>
        </div>

        <div className="relative z-10 mt-10 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs text-slate-200">
            <span className="font-medium">Standard SLA Targets</span>
            <span className="rounded-full bg-[#0ea5a4]/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#7eeae8]">
              Mon–Fri UTC
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-lg bg-[#071a33]/50 py-2">
              <div className="text-lg font-bold tabular-nums text-white">10d</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Police Cert</div>
            </div>
            <div className="rounded-lg bg-[#071a33]/50 py-2">
              <div className="text-lg font-bold tabular-nums text-white">7d</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Apostille</div>
            </div>
            <div className="rounded-lg bg-[#071a33]/50 py-2">
              <div className="text-lg font-bold tabular-nums text-[#66e3e0]">3d</div>
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Fingerprint</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 inline-flex w-full rounded-xl bg-[#f4f7fb] p-1 ring-1 ring-[#dce4f0]">
            <Link
              href="/login"
              className={`flex-1 rounded-lg py-2 text-center text-sm font-semibold transition-all ${
                !isSignup
                  ? "bg-[#0b2545] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#0b2545]"
              }`}
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className={`flex-1 rounded-lg py-2 text-center text-sm font-semibold transition-all ${
                isSignup
                  ? "bg-[#0b2545] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#0b2545]"
              }`}
            >
              Create account
            </Link>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#0b2545]">
            {isSignup ? "Create operations account" : "Sign in to PaperTrail"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {isSignup
              ? "Register to manage fingerprinting, apostille, and police check orders."
              : "Access your Globeia document operations workspace."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {isSignup && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-sm font-semibold text-[#0b2545]"
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Lee"
                  className="mt-1.5 block w-full rounded-xl border border-[#cdd8e6] bg-white px-3.5 py-2.5 text-sm text-[#0b2545] placeholder:text-slate-400 transition-colors focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-semibold text-[#0b2545]"
              >
                Work email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@papertrail.local"
                className="mt-1.5 block w-full rounded-xl border border-[#cdd8e6] bg-white px-3.5 py-2.5 text-sm text-[#0b2545] placeholder:text-slate-400 transition-colors focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[#0b2545]"
                >
                  Password
                </label>
                {isSignup && (
                  <span className="text-xs text-slate-400">Minimum 8 characters</span>
                )}
              </div>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isSignup ? 8 : undefined}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? "At least 8 characters" : "Enter your password"}
                  className="block w-full rounded-xl border border-[#cdd8e6] bg-white px-3.5 py-2.5 pr-16 text-sm text-[#0b2545] placeholder:text-slate-400 transition-colors focus:border-[#0e63b8] focus:ring-4 focus:ring-[#0e63b8]/12 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3.5 text-xs font-semibold text-[#0e63b8] hover:text-[#0b2545]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
              >
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-500"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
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
              className="w-full rounded-xl bg-gradient-to-r from-[#0b2545] to-[#0e63b8] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0b2545]/20 transition-all hover:from-[#10325c] hover:to-[#0c56a0] focus:ring-4 focus:ring-[#0e63b8]/25 disabled:opacity-60"
            >
              {loading
                ? isSignup
                  ? "Creating account..."
                  : "Signing in..."
                : isSignup
                  ? "Create account"
                  : "Sign in to workspace"}
            </button>
          </form>

          {!isSignup && (
            <div className="mt-6 rounded-xl border border-[#0ea5a4]/30 bg-[#0ea5a4]/6 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-[#0b2545]">
                    Demo Operations Account
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#0b7f7e]">
                    ops@papertrail.local / papertrail123
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="shrink-0 rounded-lg border border-[#0ea5a4]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#0b7f7e] shadow-xs transition-colors hover:bg-[#0ea5a4]/10"
                >
                  Auto-fill
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-slate-500">
            Tracking your own document?{" "}
            <Link
              href="/customer-status"
              className="font-semibold text-[#0e63b8] hover:text-[#0b2545] hover:underline"
            >
              Open Customer Status Portal →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
