import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/orders");
  }

  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-slate-500">Loading...</div>}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
