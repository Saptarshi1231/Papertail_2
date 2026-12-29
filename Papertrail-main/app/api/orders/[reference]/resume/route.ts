import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderHistoryRecord, toOrderRecord } from "@/lib/db-mappers";
import { enrichOrder, validateResumeTransition } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";
import { validateResumeBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ reference: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { reference } = await context.params;
    const normalizedRef = reference.trim().toUpperCase();

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const parsed = validateResumeBody(rawBody);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const today = getAppToday();

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { reference: normalizedRef },
      });

      if (!existing) {
        return { kind: "not_found" as const };
      }

      const currentOrder = toOrderRecord(existing);
      const resumeCheck = validateResumeTransition(
        currentOrder.stage,
        currentOrder.heldFrom
      );

      if (!resumeCheck.ok) {
        return { kind: "conflict" as const, error: resumeCheck.error };
      }

      const updated = await tx.order.update({
        where: { id: existing.id },
        data: {
          stage: resumeCheck.restoreStage,
          heldFrom: null,
          holdReason: null,
          stageSince: today,
        },
      });

      const historyEntry = await tx.orderHistory.create({
        data: {
          orderId: existing.id,
          actorName: user.name,
          action: "RESUMED",
          fromStage: "ON_HOLD",
          toStage: resumeCheck.restoreStage,
          reason: parsed.data.note ?? null,
        },
      });

      return { kind: "ok" as const, updated, historyEntry };
    });

    if (result.kind === "not_found") {
      return NextResponse.json(
        { error: `Order ${normalizedRef} was not found.` },
        { status: 404 }
      );
    }

    if (result.kind === "conflict") {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    return NextResponse.json({
      today,
      order: enrichOrder(toOrderRecord(result.updated), today),
      historyEntry: {
        ...toOrderHistoryRecord(result.historyEntry),
        createdAt: result.historyEntry.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("POST /api/orders/[reference]/resume error:", error);
    return NextResponse.json(
      { error: "Failed to resume order." },
      { status: 500 }
    );
  }
}
