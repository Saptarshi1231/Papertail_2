import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderRecord } from "@/lib/db-mappers";
import { buildPriorityQueue } from "@/lib/order-priority";
import { enrichOrder } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";
import { isOrderStage } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const today = getAppToday();
    const { searchParams } = new URL(request.url);
    const stageParam = searchParams.get("stage");
    const riskParam = searchParams.get("risk");

    if (stageParam && stageParam !== "ALL" && !isOrderStage(stageParam)) {
      return NextResponse.json(
        { error: `Invalid stage filter "${stageParam}".` },
        { status: 400 }
      );
    }

    if (
      riskParam &&
      riskParam !== "ALL" &&
      riskParam !== "LATE" &&
      riskParam !== "AT_RISK"
    ) {
      return NextResponse.json(
        { error: `Invalid risk filter "${riskParam}".` },
        { status: 400 }
      );
    }

    const rows = await prisma.order.findMany({
      orderBy: [{ receivedOn: "asc" }, { reference: "asc" }],
    });

    const records = rows.map(toOrderRecord);
    const allEnriched = records.map((order) => enrichOrder(order, today));

    const summary = {
      total: allEnriched.length,
      open: allEnriched.filter((o) => o.stage !== "DELIVERED").length,
      late: allEnriched.filter((o) => o.isLate).length,
      atRisk: allEnriched.filter((o) => o.isAtRisk).length,
      onHold: allEnriched.filter((o) => o.stage === "ON_HOLD").length,
      delivered: allEnriched.filter((o) => o.stage === "DELIVERED").length,
      missingHoldReason: allEnriched.filter((o) => o.hasMissingHoldReason).length,
    };

    const filteredOrders = allEnriched.filter((order) => {
      if (stageParam && stageParam !== "ALL" && order.stage !== stageParam) {
        return false;
      }
      if (riskParam === "LATE" && !order.isLate) {
        return false;
      }
      if (riskParam === "AT_RISK" && !order.isAtRisk) {
        return false;
      }
      return true;
    });

    const priorityQueue = buildPriorityQueue(records, { today, limit: 10 });

    return NextResponse.json({
      today,
      summary,
      orders: filteredOrders,
      priorityQueue,
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders." },
      { status: 500 }
    );
  }
}
