import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderHistoryRecord, toOrderRecord } from "@/lib/db-mappers";
import { enrichOrder, validateHoldTransition } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";
import { validateHoldBody } from "@/lib/validation";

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

    const parsed = validateHoldBody(rawBody);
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
      const holdCheck = validateHoldTransition(
        currentOrder.stage,
        parsed.data.reason
      );

      if (!holdCheck.ok) {
        return { kind: "conflict" as const, error: holdCheck.error };
      }

      const updated = await tx.order.update({
        where: { id: existing.id },
        data: {
          heldFrom: currentOrder.stage,
          stage: "ON_HOLD",
          holdReason: holdCheck.reason,
          stageSince: today,
        },
      });

      const historyEntry = await tx.orderHistory.create({
        data: {
          orderId: existing.id,
          actorName: user.name,
          action: "PUT_ON_HOLD",
          fromStage: currentOrder.stage,
          toStage: "ON_HOLD",
          reason: holdCheck.reason,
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
    console.error("POST /api/orders/[reference]/hold error:", error);
    return NextResponse.json(
      { error: "Failed to place order on hold." },
      { status: 500 }
    );
  }
}
