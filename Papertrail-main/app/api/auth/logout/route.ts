import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, deleteRequestSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await deleteRequestSession(request);
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("POST /api/auth/logout error:", error);
    return NextResponse.json({ error: "Unable to sign out." }, { status: 500 });
  }
}
