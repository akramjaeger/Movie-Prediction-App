/**
 * POST /api/auth/login
 * Body: { email, password }
 *
 * Authenticates user and requires email verification before issuing a token.
 */

import { NextResponse } from "next/server";
import { makeToken, setAuthCookie } from "@/lib/auth";
import { authenticateUser } from "@/lib/db";
import type { LoginInput } from "@/types";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = (await req.json()) as LoginInput;

    if (!body.email || !body.password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Normalize email
    body.email = body.email.trim().toLowerCase();

    const { user, token } = await authenticateUser(body);
    const response = NextResponse.json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role, emailVerified: user.emailVerified },
        token,
        emailVerified: user.emailVerified,
      },
    });
    setAuthCookie(response, token);
    return response;
  } catch (err: any) {
    if (err.status === 403 && err.code === "EMAIL_NOT_VERIFIED") {
      return NextResponse.json(
        { success: false, error: err.message, code: "EMAIL_NOT_VERIFIED" },
        { status: 403 }
      );
    }
    if (err.status === 401) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { success: false, error: err.message ?? "Login failed" },
      { status: 500 }
    );
  }
}
