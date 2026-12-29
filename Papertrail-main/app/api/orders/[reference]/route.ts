import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderHistoryRecord, toOrderRecord } from "@/lib/db-mappers";
import { enrichOrder, validateStageTransition } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";
import { validateAdvanceStageBody } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ reference: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { reference } = await context.params;
    const normalizedRef = reference.trim().toUpperCase();
    const today = getAppToday();

    const row = await prisma.order.findUnique({
      where: { reference: normalizedRef },
      include: {
        history: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        },
      },
    });

    if (!row) {
      return NextResponse.json(
        { error: `Order ${normalizedRef} was not found.` },
        { status: 404 }
      );
    }

    const order = enrichOrder(toOrderRecord(row), today);
    const history = row.history.map(toOrderHistoryRecord).map((h) => ({
      ...h,
      createdAt: h.createdAt instanceof Date ? h.createdAt.toISOString() : h.createdAt,
    }));

    return NextResponse.json({ today, order, history });
  } catch (error) {
    console.error("GET /api/orders/[reference] error:", error);
    return NextResponse.json(
      { error: "Failed to load order details." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

    const parsed = validateAdvanceStageBody(rawBody);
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
      const transition = validateStageTransition(
        currentOrder.stage,
        parsed.data.targetStage
      );

      if (!transition.ok) {
        return { kind: "conflict" as const, error: transition.error };
      }

      const updated = await tx.order.update({
        where: { id: existing.id },
        data: {
          stage: transition.nextStage,
          stageSince: today,
        },
      });

      const historyEntry = await tx.orderHistory.create({
        data: {
          orderId: existing.id,
          actorName: user.name,
          action: "STAGE_ADVANCED",
          fromStage: currentOrder.stage,
          toStage: transition.nextStage,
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
    console.error("PATCH /api/orders/[reference] error:", error);
    return NextResponse.json(
      { error: "Failed to update order stage." },
      { status: 500 }
    );
  }
}
