/**
 * Authentication helpers
 * Simple JWT-in-cookie approach. Replace with Auth.js / NextAuth when you
 * connect a real identity provider.
 */

import { NextResponse } from "next/server";
import type { User } from "@/types";

const TOKEN_NAME = "cp_token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // 7 days
};

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(TOKEN_NAME, token, cookieOptions);
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(TOKEN_NAME, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthCookie(): Promise<string | undefined> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return store.get(TOKEN_NAME)?.value;
}

export function makeToken(user: Pick<User, "id" | "email" | "role">): string {
  const payload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: Date.now(),
  };
  return Buffer.from(JSON.stringify(payload)).toString("base64");
}

export function decodeToken(token: string): {
  sub: string;
  email: string;
  role: string;
  iat: number;
} | null {
  try {
    return JSON.parse(Buffer.from(token, "base64").toString("utf8"));
  } catch {
    return null;
  }
}
