"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/BrandLogo";
import type { AuthUser } from "@/lib/auth";

interface NavbarProps {
  todayLabel: string;
  user: AuthUser | null;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Navbar({ todayLabel, user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isOps = pathname === "/" || pathname.startsWith("/orders");
  const isCustomer = pathname.startsWith("/customer-status");
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#dce4f0] bg-white/95 backdrop-blur-md">
      {/* Globeia signature navy-to-teal top hairline accent */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#0b2545] via-[#0e63b8] to-[#0ea5a4]" />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            href={user ? "/orders" : "/login"}
            className="group flex items-center gap-3 text-[#0b2545]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0b2545] via-[#0e63b8] to-[#0ea5a4] text-white shadow-sm shadow-[#0b2545]/20 transition-transform group-hover:scale-[1.03]">
              <BrandMark className="h-5 w-5" />
            </span>
            <div className="flex flex-col leading-none">
              <div className="flex items-center gap-1.5">
                <span className="text-[16px] font-bold tracking-tight text-[#0b2545]">
                  PaperTrail
                </span>
                <span className="hidden rounded bg-[#0ea5a4]/12 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0b7f7e] sm:inline-block">
                  Globeia
                </span>
              </div>
              <span className="mt-0.5 hidden text-[10px] font-medium tracking-wide text-slate-500 sm:block">
                Fingerprinting &amp; Document Ops
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {user && (
              <Link
                href="/orders"
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  isOps
                    ? "bg-[#0b2545]/8 text-[#0b2545]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0b2545]"
                }`}
              >
                Operations
              </Link>
            )}
            <Link
              href="/customer-status"
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                isCustomer
                  ? "bg-[#0ea5a4]/12 text-[#0b7f7e]"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0b2545]"
              }`}
            >
              Track Order
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="hidden items-center gap-1.5 rounded-full border border-[#dce4f0] bg-[#f4f7fb] px-3 py-1 text-xs font-medium text-[#0b2545]/80 lg:inline-flex"
            title="Centralized evaluation date (APP_TODAY)"
          >
            <svg
              className="h-3.5 w-3.5 text-[#0e63b8]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {todayLabel}
          </span>

          {user ? (
            <div className="flex items-center gap-2.5 border-l border-[#dce4f0] pl-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#0b2545] to-[#0e63b8] text-xs font-bold text-white shadow-xs">
                  {getInitials(user.name)}
                </span>
                <div className="hidden text-left leading-tight sm:block">
                  <div className="text-xs font-semibold text-[#0b2545]">{user.name}</div>
                  <div className="text-[11px] text-slate-500">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={signingOut}
                className="rounded-lg border border-[#dce4f0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0b2545] transition-colors hover:border-[#0e63b8]/40 hover:bg-[#f4f7fb] disabled:opacity-50"
              >
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          ) : (
            !isAuthPage && (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-1.5 text-sm font-semibold text-[#0b2545] transition-colors hover:bg-[#f4f7fb]"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-[#0b2545] px-3.5 py-1.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#10325c]"
                >
                  Sign up
                </Link>
              </div>
            )
          )}
        </div>
      </div>
    </header>
  );
}
