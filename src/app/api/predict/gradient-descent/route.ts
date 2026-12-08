/**
 * POST /api/predict/gradient-descent
 * Proxies a prediction request to the Gradient Descent (Logistic Regression)
 * FastAPI server (port 8001).
 *
 * Requires the Python model server to be running:
 *   cd C:\Users\HP\OneDrive\Documents\models\movie_success_models
 *   python model_gradient_descent.py --serve
 */

import { NextResponse } from "next/server";

const GD_URL = "http://localhost:8001/predict";

export async function POST(req: Request): Promise<NextResponse> {
  try {
    const body = await req.json();

    const res = await fetch(GD_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: data.detail ?? "Gradient Descent prediction failed" },
        { status: res.status }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Gradient Descent prediction failed" },
      { status: 500 }
    );
  }
}
