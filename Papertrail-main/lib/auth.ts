import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_DAYS,
  generateSessionToken,
  getSessionExpiryDate,
  hashSessionToken,
} from "@/lib/password";
import { prisma } from "@/lib/prisma";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

/**
 * Create a new database-backed session row for the given user and return the raw cookie token.
 */
export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = getSessionExpiryDate();

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { token, expiresAt };
}

/**
 * Attach the HttpOnly session cookie to a NextResponse.
 * Uses `secure` only on HTTPS requests so `next start` works cleanly on local http://localhost:3000.
 */
export function attachSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date,
  request?: NextRequest
): void {
  const forwardedProto = request?.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" ||
    request?.nextUrl.protocol === "https:" ||
    process.env.COOKIE_SECURE === "true";

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
    secure: isHttps,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function resolveSessionToken(token: string | undefined): Promise<AuthUser | null> {
  if (!token || token.length < 16) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }

  return session.user;
}

/**
 * Read the current authenticated staff user inside Server Components.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return resolveSessionToken(token);
}

/**
 * Read the current authenticated staff user inside Route Handlers.
 */
export async function getRequestUser(request: NextRequest): Promise<AuthUser | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return resolveSessionToken(token);
}

/**
 * Revoke the session identified by the request cookie (if any).
 */
export async function deleteRequestSession(request: NextRequest): Promise<void> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return;
  }
  const tokenHash = hashSessionToken(token);
  await prisma.session.deleteMany({ where: { tokenHash } });
}
