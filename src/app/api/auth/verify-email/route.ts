/**
 * GET /api/auth/verify-email?token=xxx
 * Validates the email verification token, marks the email as verified,
 * auto-logs the user in, and redirects to their dashboard.
 */

import { NextResponse } from "next/server";
import { verifyEmailToken } from "@/lib/db";
import { makeToken, setAuthCookie } from "@/lib/auth";

export async function GET(req: Request): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(
      new URL("/auth/verify-email?status=invalid", req.url)
    );
  }

  try {
    // Verify token and get the user (marks token as used, sets emailVerified=true)
    const user = await verifyEmailToken(token);

    // Create auth token and set cookie for auto-login
    const authToken = makeToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.redirect(
      new URL(user.role === "ADMIN" ? "/admin" : "/dashboard", req.url)
    );
    setAuthCookie(response, authToken);

    return response;
  } catch (err: any) {
    if (err.status === 400 && err.message?.includes("expired")) {
      return NextResponse.redirect(new URL("/auth/verify-email?status=expired", req.url));
    }
    return NextResponse.redirect(new URL("/auth/verify-email?status=invalid", req.url));
  }
}
