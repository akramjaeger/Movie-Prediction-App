/**
 * Email service using Nodemailer + SMTP
 *
 * Configure via environment variables:
 *   SMTP_HOST       - SMTP server hostname (e.g. smtp.gmail.com, smtp.ethereal.email)
 *   SMTP_PORT       - SMTP port (e.g. 587, 465)
 *   SMTP_USER       - SMTP username
 *   SMTP_PASSWORD   - SMTP password / app password
 *   EMAIL_FROM      - Sender address (e.g. "CinePredict <noreply@cinepredict.local>")
 *   FRONTEND_URL    - Base URL of the frontend (e.g. http://localhost:3000)
 */

import nodemailer, { Transporter } from "nodemailer";

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;

  if (!host || !user || !pass) {
    console.warn(
      "[EmailService] SMTP not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD. Emails will be logged to console only."
    );
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  return transporter;
}

interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export async function sendEmail(options: SendMailOptions): Promise<{ success: boolean; error?: string }> {
  const transport = getTransporter();

  if (!transport) {
    // Fallback: log email content to console for development
    console.log("╔══════════════════════════════════════════════════════════════════╗");
    console.log("║  EMAIL (SMTP not configured — logging to console)                ║");
    console.log("╠══════════════════════════════════════════════════════════════════╣");
    console.log(`║  To:      ${options.to.padEnd(60)}║`);
    console.log(`║  Subject: ${options.subject.padEnd(60)}║`);
    console.log("║  Text:                                                            ║");
    console.log(`║  ${options.text.padEnd(60)}║`);
    console.log("╚══════════════════════════════════════════════════════════════════╝");
    return { success: true };
  }

  try {
    const from = process.env.EMAIL_FROM || "CinePredict <noreply@cinepredict.local>";
    await transport.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
    return { success: true };
  } catch (err: any) {
    console.error("[EmailService] Failed to send email:", err.message);
    return { success: false, error: err.message };
  }
}

export function getFrontendUrl(): string {
  return process.env.FRONTEND_URL || "http://localhost:3000";
}

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "CinePredict <noreply@cinepredict.local>";
}
