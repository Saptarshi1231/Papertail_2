import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getCurrentUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderRecord } from "@/lib/db-mappers";
import { buildPriorityQueue } from "@/lib/order-priority";
import { enrichOrder } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/orders");
  }

  const today = getAppToday();
  const rows = await prisma.order.findMany({
    orderBy: [{ receivedOn: "asc" }, { reference: "asc" }],
  });

  const records = rows.map(toOrderRecord);
  const orders = records.map((order) => enrichOrder(order, today));
  const priorityQueue = buildPriorityQueue(records, { today, limit: 10 });

  const summary = {
    total: orders.length,
    open: orders.filter((o) => o.stage !== "DELIVERED").length,
    late: orders.filter((o) => o.isLate).length,
    atRisk: orders.filter((o) => o.isAtRisk).length,
    onHold: orders.filter((o) => o.stage === "ON_HOLD").length,
    delivered: orders.filter((o) => o.stage === "DELIVERED").length,
    missingHoldReason: orders.filter((o) => o.hasMissingHoldReason).length,
  };

  return (
    <DashboardClient
      currentUser={user}
      initialData={{
        today,
        summary,
        orders,
        priorityQueue,
      }}
    />
  );
}
