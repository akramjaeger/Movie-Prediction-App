/**
 * POST /api/predict/compare
 * Calls both XGBoost (port 8000) and Gradient Descent (port 8001) model servers
 * and returns both results side by side for comparison.
 *
 * Requires both Python model servers to be running:
 *   python model_xgboost.py --serve        # port 8000
 *   python model_gradient_descent.py --serve   # port 8001
 */

import { NextResponse } from "next/server";

const XGBOOST_URL = "http://localhost:8000/predict";
const GD_URL = "http://localhost:8001/predict";

async function callModel(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();

    const [xgbResult, gdResult] = await Promise.all([
      callModel(XGBOOST_URL, body),
      callModel(GD_URL, body),
    ]);

    const errors: string[] = [];
    if (!xgbResult.ok) errors.push(`XGBoost: ${(xgbResult.data as any)?.detail ?? "failed"}`);
    if (!gdResult.ok) errors.push(`Gradient Descent: ${(gdResult.data as any)?.detail ?? "failed"}`);

    if (errors.length === 2) {
      return NextResponse.json(
        { success: false, error: "Both model servers are unavailable. Start them first." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        xgboost: xgbResult.ok ? xgbResult.data : { error: (xgbResult.data as any)?.detail ?? "unavailable" },
        gradient_descent: gdResult.ok ? gdResult.data : { error: (gdResult.data as any)?.detail ?? "unavailable" },
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Comparison failed" },
      { status: 500 }
    );
  }
}
