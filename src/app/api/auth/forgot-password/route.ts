/**
 * POST /api/auth/forgot-password
 * Body: { email }
 *
 * Generates a password reset token and sends a reset email.
 * Always returns generic success to prevent email enumeration.
 */

import { NextResponse } from "next/server";
import { findUserByEmail, createPasswordResetToken } from "@/lib/db";
import { sendEmail, getFrontendUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

const FORGOT_RATE_LIMIT = { windowMs: 60 * 60 * 1000, maxRequests: 3 }; // 3 per hour per email

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();

    // Basic email format check (still return generic response if invalid)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email address, you will receive a password reset link shortly.",
      });
    }

    // Rate limit
    const rl = rateLimit(`forgot:${email}`, FORGOT_RATE_LIMIT);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const user = await findUserByEmail(email);

    if (user) {
      const token = await createPasswordResetToken(user.id);
      const frontendUrl = getFrontendUrl();
      const resetUrl = `${frontendUrl}/auth/reset-password?token=${token}`;

      const html = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"><style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: 900; color: #b91c1c; }
          .card { background: #fff; border: 1px solid #e5e5e5; border-radius: 12px; padding: 32px; }
          .btn { display: inline-block; background: #b91c1c; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 20px; }
          .footer { margin-top: 30px; font-size: 12px; color: #666; text-align: center; }
          .warning { font-size: 14px; color: #666; background: #f9f9f9; border: 1px solid #e5e5e5; border-radius: 8px; padding: 16px; margin-top: 20px; }
        </style></head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">CINE<span style="color:#b91c1c">PREDICT</span></div>
            </div>
            <div class="card">
              <h1>Reset your password</h1>
              <p>Hi ${user.name},</p>
              <p>We received a request to reset the password for your CinePredict account.</p>
              <a href="${resetUrl}" class="btn">Reset Password</a>
              <div class="warning">
                <p><strong>Important:</strong></p>
                <ul>
                  <li>This link will expire in 1 hour.</li>
                  <li>This link can only be used once.</li>
                  <li>If you did not request a password reset, please ignore this email and contact support.</li>
                  <li>Your password will not change unless you click the link and enter a new password.</li>
                </ul>
              </div>
            </div>
            <div class="footer">
              © ${new Date().getFullYear()} CinePredict. All rights reserved.
            </div>
          </div>
        </body>
        </html>
      `;

      const text = `
Hi ${user.name},

We received a request to reset the password for your CinePredict account.

Reset your password: ${resetUrl}

Important:
- This link will expire in 1 hour.
- This link can only be used once.
- If you did not request a password reset, please ignore this email and contact support.
- Your password will not change unless you click the link and enter a new password.

© ${new Date().getFullYear()} CinePredict. All rights reserved.
      `;

      await sendEmail({
        to: email,
        subject: "Reset your password - CinePredict",
        html,
        text,
      });
    }

    // Always return generic success to prevent email enumeration
    return NextResponse.json({
      success: true,
      message: "If an account exists with this email address, you will receive a password reset link shortly.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to process password reset request" },
      { status: 500 }
    );
  }
}
