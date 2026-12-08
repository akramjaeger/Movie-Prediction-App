/**
 * GET /api/models/health/xgboost
 * Proxies health check to XGBoost FastAPI server (port 8000).
 * Server-side — no CORS issues from the browser.
 */

import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  try {
    const res = await fetch("http://localhost:8000/health", {
      signal: AbortSignal.timeout(3000),
    });
    const data = await res.json();
    return NextResponse.json({ online: res.ok, data });
  } catch {
    return NextResponse.json({ online: false, data: null }, { status: 502 });
  }
}
