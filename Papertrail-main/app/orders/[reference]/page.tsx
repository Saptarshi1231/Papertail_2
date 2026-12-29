import { notFound, redirect } from "next/navigation";
import { OrderDetails } from "@/components/OrderDetails";
import { getCurrentUser } from "@/lib/auth";
import { getAppToday } from "@/lib/config";
import { toOrderHistoryRecord, toOrderRecord } from "@/lib/db-mappers";
import { enrichOrder } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const normalizedRef = decodeURIComponent(reference).trim().toUpperCase();

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/orders/${normalizedRef}`)}`);
  }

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
    notFound();
  }

  const order = enrichOrder(toOrderRecord(row), today);
  const history = row.history.map(toOrderHistoryRecord).map((entry) => ({
    ...entry,
    createdAt:
      entry.createdAt instanceof Date
        ? entry.createdAt.toISOString()
        : entry.createdAt,
  }));

  return (
    <OrderDetails
      reference={normalizedRef}
      currentUser={user}
      initialData={{ today, order, history }}
    />
  );
}
