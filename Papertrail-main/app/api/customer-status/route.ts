import { NextRequest, NextResponse } from "next/server";
import { toCustomerStatus } from "@/lib/order-rules";
import { prisma } from "@/lib/prisma";
import type { OrderStage, ServiceType } from "@/lib/types";
import { validateCustomerLookupInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

const NOT_FOUND_MESSAGE =
  "We could not find an order matching that reference and email address.";

export async function POST(request: NextRequest) {
  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (typeof rawBody !== "object" || rawBody === null || Array.isArray(rawBody)) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const body = rawBody as Record<string, unknown>;
    const parsed = validateCustomerLookupInput(body.reference, body.email);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    // Select only the minimal columns needed for verification and public projection.
    const row = await prisma.order.findUnique({
      where: { reference: parsed.data.reference },
      select: {
        reference: true,
        email: true,
        service: true,
        stage: true,
        receivedOn: true,
      },
    });

    // Always return the same generic error whether the reference is unknown or email mismatches.
    if (!row || row.email.trim().toLowerCase() !== parsed.data.email) {
      return NextResponse.json({ error: NOT_FOUND_MESSAGE }, { status: 404 });
    }

    const publicStatus = toCustomerStatus({
      reference: row.reference,
      service: row.service as ServiceType,
      stage: row.stage as OrderStage,
      receivedOn: row.receivedOn,
    });

    return NextResponse.json({ status: publicStatus });
  } catch (error) {
    console.error("POST /api/customer-status error:", error);
    return NextResponse.json(
      { error: "Unable to check order status right now." },
      { status: 500 }
    );
  }
}
