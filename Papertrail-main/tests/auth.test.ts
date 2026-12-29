import { describe, expect, it } from "vitest";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  normalizeAuthEmail,
  verifyPassword,
} from "@/lib/password";
import { validateLoginBody, validateSignupBody } from "@/lib/validation";

describe("authentication security utilities", () => {
  it("hashes passwords with unique salts and verifies them accurately", () => {
    const hash1 = hashPassword("correct-horse-battery");
    const hash2 = hashPassword("correct-horse-battery");

    expect(hash1).not.toBe(hash2);
    expect(verifyPassword("correct-horse-battery", hash1)).toBe(true);
    expect(verifyPassword("correct-horse-battery", hash2)).toBe(true);
    expect(verifyPassword("wrong-password", hash1)).toBe(false);
    expect(verifyPassword("correct-horse-battery", "malformed")).toBe(false);
  });

  it("generates opaque session tokens and deterministic SHA-256 digests", () => {
    const tokenA = generateSessionToken();
    const tokenB = generateSessionToken();

    expect(tokenA.length).toBeGreaterThanOrEqual(32);
    expect(tokenA).not.toBe(tokenB);
    expect(hashSessionToken(tokenA)).toBe(hashSessionToken(tokenA));
    expect(hashSessionToken(tokenA)).not.toBe(tokenA);
  });

  it("normalizes and validates signup and login payloads", () => {
    expect(normalizeAuthEmail("  Ops@PaperTrail.Local  ")).toBe("ops@papertrail.local");

    expect(
      validateSignupBody({
        name: "  Alex Rivera ",
        email: "  Alex@Example.com ",
        password: "strongpassword",
      })
    ).toEqual({
      ok: true,
      data: {
        name: "Alex Rivera",
        email: "alex@example.com",
        password: "strongpassword",
      },
    });

    expect(
      validateSignupBody({
        name: "Alex",
        email: "alex@example.com",
        password: "short",
      }).ok
    ).toBe(false);

    expect(
      validateLoginBody({
        email: "  OPS@PAPERTRAIL.LOCAL ",
        password: "secret",
      })
    ).toEqual({
      ok: true,
      data: {
        email: "ops@papertrail.local",
        password: "secret",
      },
    });

    expect(validateLoginBody({ email: "bad-email", password: "secret" }).ok).toBe(false);
    expect(validateLoginBody({ email: "ops@example.com", password: "" }).ok).toBe(false);
  });
});
