/**
 * POST /api/auth/reset-password
 * Body: { token, password }
 *
 * Validates the reset token, hashes the new password, updates the user,
 * and invalidates all reset tokens for that user.
 */

import { NextResponse } from "next/server";
import { verifyPasswordResetToken, updateUserPassword } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const RESET_RATE_LIMIT = { windowMs: 60 * 60 * 1000, maxRequests: 5 }; // 5 per hour per token

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();
    const { token, password } = body;

    if (!token || !password) {
      return NextResponse.json(
        { success: false, error: "Token and password are required" },
        { status: 400 }
      );
    }

    // Rate limit by token
    const rl = rateLimit(`reset:${token}`, RESET_RATE_LIMIT);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many reset attempts. Please try again later." },
        { status: 429 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Verify token (marks it as used) and get the user
    const user = await verifyPasswordResetToken(token);

    // Update password and invalidate remaining reset tokens
    await updateUserPassword(user.id, password);

    return NextResponse.json({
      success: true,
      message: "Your password has been reset successfully. You can now log in with your new password.",
    });
  } catch (err: any) {
    if (err.status === 400) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 400 }
      );
    }
    if (err.status === 404) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: err.message ?? "Password reset failed" },
      { status: 500 }
    );
  }
}
