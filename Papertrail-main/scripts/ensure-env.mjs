// Creates .env from .env.example on first setup, so Prisma can find DATABASE_URL.
// An existing .env is never overwritten.
import { copyFileSync, existsSync } from "node:fs";

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Created .env from .env.example");
}
