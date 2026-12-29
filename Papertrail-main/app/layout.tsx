import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { formatHumanDate } from "@/lib/dates";
import { BrandMark } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "PaperTrail by Globeia — Order & Verification Tracking",
  description:
    "Operations dashboard, priority queue, and customer status portal for fingerprinting, police clearances, and apostille orders.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const todayLabel = formatHumanDate(getAppToday());
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#f4f7fb] text-[#0b1f3a]">
        <Navbar todayLabel={todayLabel} user={user} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="mt-10 border-t border-[#dce4f0] bg-white">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <BrandMark className="h-4 w-4 text-[#0b2545]" />
              <span className="font-semibold text-[#0b2545]">PaperTrail</span>
              <span>·</span>
              <span>Global Fingerprinting, Police Clearances &amp; Apostille Operations</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#0b7f7e]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0ea5a4]" />
                Encrypted Sessions
              </span>
              <span>Toronto · Washington, D.C. · Global</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
