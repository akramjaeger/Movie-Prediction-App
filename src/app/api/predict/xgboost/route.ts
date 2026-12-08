/**
 * POST /api/predict/xgboost
 * Proxies a prediction request to the XGBoost FastAPI server (port 8000).
 *
 * Requires the Python model server to be running:
 *   cd C:\Users\HP\OneDrive\Documents\models\movie_success_models
 *   python model_xgboost.py --serve
 */

import { NextResponse } from "next/server";

const XGBOOST_URL = "http://localhost:8000/predict";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();

    const res = await fetch(XGBOOST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: data.detail ?? "XGBoost prediction failed" },
        { status: res.status }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "XGBoost prediction failed" },
      { status: 500 }
    );
  }
}
