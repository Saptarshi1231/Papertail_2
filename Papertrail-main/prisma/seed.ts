import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../lib/password";

const prisma = new PrismaClient();

const DEMO_USERS = [
  {
    name: "Operations Lead",
    email: "ops@papertrail.local",
    password: "papertrail123",
    role: "STAFF",
  },
];

interface SeedOrder {
  reference: string;
  customerName: string;
  email: string;
  service: "POLICE_CERT" | "APOSTILLE" | "FINGERPRINT";
  receivedOn: string;
  stage: "RECEIVED" | "DOCS_CHECKED" | "SUBMITTED" | "ISSUED" | "DELIVERED" | "ON_HOLD";
  stageSince: string;
  neededBy: string | null;
  heldFrom: "RECEIVED" | "DOCS_CHECKED" | "SUBMITTED" | "ISSUED" | null;
  holdReason: string | null;
}

const SAMPLE_ORDERS: SeedOrder[] = [
  {
    reference: "PT-1001",
    customerName: "Asha Menon",
    email: "asha.menon@example.com",
    service: "POLICE_CERT",
    receivedOn: "2026-12-24",
    stage: "SUBMITTED",
    stageSince: "2026-12-30",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1002",
    customerName: "Daniel Okoro",
    email: "daniel.okoro@example.com",
    service: "APOSTILLE",
    receivedOn: "2026-12-31",
    stage: "DOCS_CHECKED",
    stageSince: "2027-01-04",
    neededBy: "2027-01-13",
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1003",
    customerName: "Mei Tanaka",
    email: "Mei.Tanaka@Example.com ",
    service: "FINGERPRINT",
    receivedOn: "2027-01-07",
    stage: "RECEIVED",
    stageSince: "2027-01-07",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1004",
    customerName: "Lucas Pereira",
    email: "lucas.pereira@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-04",
    stage: "ON_HOLD",
    stageSince: "2027-01-06",
    neededBy: null,
    heldFrom: "RECEIVED",
    holdReason: "Passport scan unreadable",
  },
  {
    reference: "PT-1005",
    customerName: "Sara Haddad",
    email: "sara.haddad@example.com",
    service: "APOSTILLE",
    receivedOn: "2026-12-21",
    stage: "DELIVERED",
    stageSince: "2027-01-05",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1006",
    customerName: "Tom Becker",
    email: "tom.becker@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-02",
    stage: "SUBMITTED",
    stageSince: "2027-01-08",
    neededBy: "2027-01-29",
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1007",
    customerName: "Priya Nair",
    email: "priya.nair@example.com",
    service: "FINGERPRINT",
    receivedOn: "2027-01-08",
    stage: "RECEIVED",
    stageSince: "2027-01-08",
    neededBy: "2027-01-12",
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1008",
    customerName: "Priya Nair",
    email: "priya.nair@example.com",
    service: "FINGERPRINT",
    receivedOn: "2027-01-08",
    stage: "RECEIVED",
    stageSince: "2027-01-08",
    neededBy: "2027-01-12",
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1009",
    customerName: "Owen Clarke",
    email: "owen.clarke@example.com",
    service: "POLICE_CERT",
    receivedOn: "2026-12-23",
    stage: "ON_HOLD",
    stageSince: "2026-12-29",
    neededBy: "2027-01-20",
    heldFrom: "DOCS_CHECKED",
    holdReason: null,
  },
  {
    reference: "PT-1010",
    customerName: "Elif Kaya",
    email: "elif.kaya@example.com",
    service: "APOSTILLE",
    receivedOn: "2026-12-30",
    stage: "ISSUED",
    stageSince: "2027-01-08",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1011",
    customerName: "Noah Fischer",
    email: "noah.fischer@example.com",
    service: "POLICE_CERT",
    receivedOn: "2027-01-08",
    stage: "RECEIVED",
    stageSince: "2027-01-08",
    neededBy: "2027-01-14",
    heldFrom: null,
    holdReason: null,
  },
  {
    reference: "PT-1012",
    customerName: "Grace Mwangi",
    email: "grace.mwangi@example.com",
    service: "FINGERPRINT",
    receivedOn: "2027-01-05",
    stage: "DOCS_CHECKED",
    stageSince: "2027-01-06",
    neededBy: null,
    heldFrom: null,
    holdReason: null,
  },
];

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function main() {
  let created = 0;
  let skipped = 0;

  for (const item of SAMPLE_ORDERS) {
    const existing = await prisma.order.findUnique({
      where: { reference: item.reference },
      select: { id: true },
    });

    if (existing) {
      skipped += 1;
      continue;
    }

    const importReason =
      item.stage === "ON_HOLD" && item.holdReason === null
        ? "Legacy spreadsheet import (warning: missing hold reason)"
        : "Initial spreadsheet import";

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          reference: item.reference,
          customerName: item.customerName.trim(),
          email: normalizeEmail(item.email),
          service: item.service,
          receivedOn: item.receivedOn,
          stage: item.stage,
          stageSince: item.stageSince,
          neededBy: item.neededBy,
          heldFrom: item.heldFrom,
          holdReason: item.holdReason,
        },
      });

      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          actorName: "System Seed",
          action: "IMPORTED",
          fromStage: null,
          toStage: item.stage,
          reason: importReason,
        },
      });
    });

    created += 1;
  }

  let usersCreated = 0;
  for (const account of DEMO_USERS) {
    const existingUser = await prisma.user.findUnique({
      where: { email: account.email },
      select: { id: true },
    });
    if (!existingUser) {
      await prisma.user.create({
        data: {
          name: account.name,
          email: account.email,
          passwordHash: hashPassword(account.password),
          role: account.role,
        },
      });
      usersCreated += 1;
    }
  }

  console.log(
    `Seed complete: ${created} orders created, ${skipped} orders already existed, ${usersCreated} demo user(s) created.`
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
