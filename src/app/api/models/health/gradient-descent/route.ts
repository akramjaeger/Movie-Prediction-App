/**
 * GET /api/models/health/gradient-descent
 * Proxies health check to Gradient Descent FastAPI server (port 8001).
 * Server-side — no CORS issues from the browser.
 */

import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  try {
    const res = await fetch("http://localhost:8001/health", {
      signal: AbortSignal.timeout(3000),
    });
    const data = await res.json();
    return NextResponse.json({ online: res.ok, data });
  } catch {
    return NextResponse.json({ online: false, data: null }, { status: 502 });
  }
}
