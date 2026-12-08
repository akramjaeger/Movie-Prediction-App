/**
 * POST /api/auth/resend-verification
 * Body: { email }
 *
 * Resends the email verification link. Generic response to prevent email enumeration.
 */

import { NextResponse } from "next/server";
import { findUserByEmail, createVerificationToken } from "@/lib/db";
import { sendEmail, getFrontendUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

const RESEND_RATE_LIMIT = { windowMs: 60 * 60 * 1000, maxRequests: 3 }; // 3 per hour per email

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();
    const email = (body.email || "").trim().toLowerCase();

    // Rate limit
    const rl = rateLimit(`resend:${email}`, RESEND_RATE_LIMIT);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    // Always return success to prevent email enumeration
    const user = await findUserByEmail(email);

    if (user && !user.emailVerified) {
      const token = await createVerificationToken(user.id);
      const frontendUrl = getFrontendUrl();
      const verifyUrl = `${frontendUrl}/api/auth/verify-email?token=${token}`;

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
        </style></head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">CINE<span style="color:#b91c1c">PREDICT</span></div>
            </div>
            <div class="card">
              <h1>Verify your email address</h1>
              <p>Hi ${user.name},</p>
              <p>You requested a new verification link for your CinePredict account.</p>
              <a href="${verifyUrl}" class="btn">Verify Email</a>
              <p style="font-size: 14px; color: #666;">This link will expire in 1 hour.</p>
              <p style="font-size: 14px; color: #666;">If you didn't request this, you can safely ignore this email.</p>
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

You requested a new verification link for your CinePredict account. Please visit:
${verifyUrl}

This link will expire in 1 hour.

If you didn't request this, you can safely ignore this email.

© ${new Date().getFullYear()} CinePredict. All rights reserved.
      `;

      await sendEmail({
        to: email,
        subject: "Verify your email address - CinePredict",
        html,
        text,
      });
    }

    // Always return generic success
    return NextResponse.json({
      success: true,
      message: "If an account exists with this email address and is not yet verified, a verification email has been sent.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to resend verification email" },
      { status: 500 }
    );
  }
}
