/**
 * POST /api/auth/register
 * Body: { name, email, password }
 *
 * Creates a user in unverified state, generates a verification token,
 * and sends a verification email. Does NOT auto-login.
 */

import { NextResponse } from "next/server";
import { createUser, createVerificationToken } from "@/lib/db";
import { sendEmail, getFrontendUrl } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import type { RegisterInput } from "@/types";

const REGISTRATION_RATE_LIMIT = { windowMs: 60 * 60 * 1000, maxRequests: 5 }; // 5 per hour per IP

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = (await req.json()) as RegisterInput;

    // Rate limit by IP (we can't easily get IP in Next.js, use a fixed key for now)
    const rl = rateLimit("registration", REGISTRATION_RATE_LIMIT);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many registration attempts. Please try again later." },
        { status: 429 }
      );
    }

    if (!body.name || !body.email || !body.password) {
      return NextResponse.json(
        { success: false, error: "Name, email and password are required" },
        { status: 400 }
      );
    }

    // Trim and normalize email
    const email = body.email.trim().toLowerCase();
    const name = body.name.trim();

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const user = await createUser({ name, email, password: body.password });

    // Generate verification token and send email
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
            <p>Hi ${name},</p>
            <p>Thanks for creating an account with CinePredict. Please verify your email address by clicking the button below:</p>
            <a href="${verifyUrl}" class="btn">Verify Email</a>
            <p style="font-size: 14px; color: #666;">This link will expire in 1 hour.</p>
            <p style="font-size: 14px; color: #666;">If you didn't create this account, you can safely ignore this email.</p>
          </div>
          <div class="footer">
            © ${new Date().getFullYear()} CinePredict. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
Hi ${name},

Thanks for creating an account with CinePredict. Please verify your email address by visiting:
${verifyUrl}

This link will expire in 1 hour.

If you didn't create this account, you can safely ignore this email.

© ${new Date().getFullYear()} CinePredict. All rights reserved.
`;

    await sendEmail({
      to: email,
      subject: "Verify your email address - CinePredict",
      html,
      text,
    });

    return NextResponse.json({
      success: true,
      data: {
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        emailVerified: false,
        message: "Account created. Please check your email to verify your address.",
      },
    });
  } catch (err: any) {
    if (err.status === 409) {
      return NextResponse.json(
        { success: false, error: "Email already in use" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, error: err.message ?? "Registration failed" },
      { status: 500 }
    );
  }
}
