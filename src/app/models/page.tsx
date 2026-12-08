"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const MODELS = [
  {
    key: "xgboost",
    name: "XGBoost",
    port: 8000,
    algorithm: "eXtreme Gradient Boosting",
    type: "Gradient Boosting Decision Trees",
    description:
      "Ensemble of 300 decision trees (max_depth=6, learning_rate=0.05) trained with scikit-learn's XGBClassifier on real movie data.",
    features: [
      { name: "budget", type: "Numeric", role: "Production budget in USD" },
      { name: "genre", type: "Categorical", role: "Primary genre (one-hot encoded)" },
      { name: "duration", type: "Numeric", role: "Runtime in minutes" },
      { name: "release_date", type: "Date", role: "Derived into release_month + release_season" },
      { name: "language", type: "Categorical", role: "Original language (one-hot encoded)" },
      { name: "country", type: "Categorical", role: "Production country (one-hot encoded)" },
    ],
    endpoint: "/api/predict/xgboost",
  },
  {
    key: "gradient_descent",
    name: "Gradient Descent",
    port: 8001,
    algorithm: "Logistic Regression (from scratch)",
    type: "Linear classifier + Gradient Descent",
    description:
      "Logistic regression implemented from scratch with NumPy, optimised via regularised gradient descent (3000 epochs, lr=0.1, l2=0.001). Uses StandardScaler for numerics and OneHotEncoder for categoricals.",
    features: [
      { name: "budget", type: "Numeric", role: "Production budget in USD (standardised)" },
      { name: "genre", type: "Categorical", role: "Primary genre (one-hot encoded)" },
      { name: "duration", type: "Numeric", role: "Runtime in minutes (standardised)" },
      { name: "release_date", type: "Date", role: "Derived into release_month + release_season" },
      { name: "language", type: "Categorical", role: "Original language (one-hot encoded)" },
      { name: "country", type: "Categorical", role: "Production country (one-hot encoded)" },
    ],
    endpoint: "/api/predict/gradient-descent",
  },
];

const labelColor = (label: string) => {
    if (label === "success") return "border-emerald-900 text-emerald-900 bg-emerald-50";
    return "border-rose-900 text-rose-900 bg-rose-50";
  };

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary",
  "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Thriller", "Western",
];

export default function ModelsPage() {
  const [servers, setServers] = useState<Record<string, { online: boolean }>>({
    xgboost: { online: false },
    gradient_descent: { online: false },
  });
  const [form, setForm] = useState({
    budget: "15000000",
    genre: "Action",
    duration: "120",
    releaseDate: "",
    language: "en",
    country: "US",
  });

  // Set today's date on the client (avoids Next.js prerender warning)
  useEffect(() => {
    if (!form.releaseDate) {
      setForm((prev) => ({ ...prev, releaseDate: new Date().toISOString().slice(0, 10) }));
    }
  }, []);
  const [results, setResults] = useState<Record<string, { ok: boolean; data: any } | null>>({
    xgboost: null,
    gradient_descent: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check server health on load (via Next.js API routes — server-side, no CORS)
  useEffect(() => {
    const checkHealth = async () => {
      for (const model of MODELS) {
        // Model keys use underscores, route segments use hyphens
        const routeSegment = model.key === "gradient_descent" ? "gradient-descent" : model.key;
        try {
          const res = await fetch(`/api/models/health/${routeSegment}`, {
            signal: AbortSignal.timeout(5000),
          });
          const data = await res.json();
          setServers((prev) => ({ ...prev, [model.key]: { online: data.online ?? false } }));
        } catch {
          setServers((prev) => ({ ...prev, [model.key]: { online: false } }));
        }
      }
    };
    checkHealth();
  }, []);

  const runPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResults({ xgboost: null, gradient_descent: null });
    setLoading(true);

    const payload = {
      budget: Number(form.budget) || 0,
      genre: form.genre,
      duration: Number(form.duration) || 0,
      release_date: form.releaseDate,
      language: form.language || "en",
      country: form.country || "US",
    };

    try {
      const [xgbRes, gdRes] = await Promise.all([
        fetch("/api/predict/xgboost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        fetch("/api/predict/gradient-descent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
      ]);

      const xgbData = await xgbRes.json();
      const gdData = await gdRes.json();

      setResults({
        xgboost: { ok: xgbRes.ok, data: xgbData.data ?? xgbData },
        gradient_descent: { ok: gdRes.ok, data: gdData.data ?? gdData },
      });
    } catch (err: any) {
      setError(err.message ?? "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  const labelColor = (label: string) => {
    if (label === "success") return "border-emerald-900 text-emerald-900 bg-emerald-50";
    return "border-rose-900 text-rose-900 bg-rose-50";
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">ML Models</h1>
          <p className="text-black/60">
            Two models trained on real movie data, served via FastAPI with scikit-learn preprocessing.
          </p>
        </div>
        <Link
          href="/predict"
          className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
        >
          → Run Prediction
        </Link>
      </div>

      {/* Server status */}
      <div className="mb-8 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-4 text-black/60">
          Model server status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {MODELS.map((m) => {
            const online = servers[m.key]?.online;
            return (
              <div
                key={m.key}
                className={`rounded-lg border p-4 flex items-center justify-between ${
                  online ? "border-emerald-900 bg-emerald-50" : "border-rose-900 bg-rose-50"
                }`}
              >
                <div>
                  <div className="font-bold text-black">{m.name}</div>
                  <div className="text-xs text-black/60">
                    FastAPI on port {m.port} • {online ? "online" : "offline"}
                  </div>
                </div>
                <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-900" : "bg-rose-900"}`} />
              </div>
            );
          })}
        </div>
        {!servers.xgboost.online || !servers.gradient_descent.online ? (
          <div className="mt-4 text-sm text-black/60">
            Start the servers to get live predictions:{" "}
            <br />
            <code className="text-black font-mono text-xs">
              python model_xgboost.py --serve &nbsp;|&nbsp; python model_gradient_descent.py --serve
            </code>
          </div>
        ) : null}
      </div>

      {/* Model details */}
      <div className="mb-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {MODELS.map((m) => (
          <div
            key={m.key}
            className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-black">{m.name}</h2>
                <p className="text-black/60 text-sm">{m.algorithm}</p>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-black border border-black px-2 py-0.5 rounded">
                Port {m.port}
              </span>
            </div>
            <p className="text-black text-sm mb-4 leading-relaxed">
              {m.description}
            </p>
            <h3 className="text-xs font-bold uppercase tracking-wider text-black/40 mb-2">
              Type: {m.type}
            </h3>
            <h3 className="text-sm font-bold mb-2 text-black">Input features</h3>
            <ul className="space-y-2 text-sm text-black/80">
              {m.features.map((f) => (
                <li key={f.name} className="flex justify-between">
                  <span className="font-medium">{f.name}</span>
                  <span className="text-black/50">{f.type} — {f.role}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 pt-4 border-t border-black/10 text-[10px] font-bold uppercase tracking-wider text-black/40">
              Endpoint: POST {m.endpoint}
            </div>
          </div>
        ))}
      </div>

      {/* Live test form */}
      <section className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-6 text-black/60">
          Live model test
        </h2>
        <p className="text-black/60 text-sm mb-6">
          Send the same input to both models and compare their predictions.
        </p>

        {error && (
          <div className="mb-4 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </div>
        )}

        <form onSubmit={runPrediction} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Budget (USD)
              </label>
              <input
                type="number"
                placeholder="e.g. 15000000"
                value={form.budget}
                onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Primary genre
              </label>
              <select
                value={form.genre}
                onChange={(e) => setForm((p) => ({ ...p, genre: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Duration (min)
              </label>
              <input
                type="number"
                placeholder="e.g. 120"
                value={form.duration}
                onChange={(e) => setForm((p) => ({ ...p, duration: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Release date
              </label>
              <input
                type="date"
                value={form.releaseDate}
                onChange={(e) => setForm((p) => ({ ...p, releaseDate: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Language
              </label>
              <input
                type="text"
                placeholder="e.g. en"
                value={form.language}
                onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">
                Country
              </label>
              <input
                type="text"
                placeholder="e.g. US"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8">
            <button
              type="button"
              disabled={loading}
              onClick={() => setForm({
                budget: "15000000",
                genre: "Action",
                duration: "120",
                releaseDate: new Date().toISOString().slice(0, 10),
                language: "en",
                country: "US",
              })}
              className="rounded border border-black px-5 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition disabled:opacity-50"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
            >
              {loading ? "Testing both models…" : "Run on both models"}
            </button>
          </div>
        </form>

        {/* Results */}
        {(results.xgboost || results.gradient_descent) && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <ModelResultCard
              model="XGBoost"
              port={8000}
              result={results.xgboost}
              loading={!results.xgboost && loading}
            />
            <ModelResultCard
              model="Gradient Descent"
              port={8001}
              result={results.gradient_descent}
              loading={!results.gradient_descent && loading}
            />
          </div>
        )}

        {results.xgboost && results.gradient_descent && results.xgboost.ok && results.gradient_descent.ok && (
          <div className="mt-6 rounded-lg border border-black/10 bg-black/2 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-black/40 mb-3">
              Head-to-head comparison
            </h3>
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-black/40">
                  XGBoost
                </div>
                <div className={`text-xl font-bold ${results.xgboost.data.label === "success" ? "text-emerald-900" : "text-rose-900"}`}>
                  {results.xgboost.data.label === "success" ? "✅ Success" : "❌ Failure"}
                </div>
                <div className="text-sm text-black/60">
                  {((results.xgboost.data.probability ?? 0) * 100).toFixed(1)}%
                </div>
              </div>
              <div className="text-sm font-bold text-black">vs</div>
              <div className="flex-1 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-black/40">
                  Gradient Descent
                </div>
                <div className={`text-xl font-bold ${results.gradient_descent.data.label === "success" ? "text-emerald-900" : "text-rose-900"}`}>
                  {results.gradient_descent.data.label === "success" ? "✅ Success" : "❌ Failure"}
                </div>
                <div className="text-sm text-black/60">
                  {((results.gradient_descent.data.probability ?? 0) * 100).toFixed(1)}%
                </div>
              </div>
            </div>
            <div className="mt-3 text-xs text-black/50 text-center">
              {results.xgboost.data.label === results.gradient_descent.data.label
                ? "Both models agree."
                : "Models disagree — review both probabilities."}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ModelResultCard({
  model,
  port,
  result,
  loading = false,
}: {
  model: string;
  port: number;
  result: { ok: boolean; data: any } | null;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-lg border border-black/10 p-6 flex flex-col items-center justify-center">
        <div className="h-8 w-24 rounded bg-black/10 animate-pulse mb-2" />
        <div className="h-4 w-full rounded bg-black/10 animate-pulse" />
        <div className="h-4 w-3/4 rounded bg-black/10 animate-pulse mt-2" />
      </div>
    );
  }

  if (!result || !result.ok) {
    const errMsg = result?.data?.detail ?? result?.data?.error ?? "Server unavailable";
    return (
      <div className="rounded-lg border border-rose-900/30 bg-rose-50 p-6">
        <div className="flex items-start justify-between mb-2">
          <div className="font-bold text-black">{model}</div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-900">
            Port {port}
          </span>
        </div>
        <div className="text-sm text-rose-900">{errMsg}</div>
        <div className="mt-2 text-[10px] text-black/40">
          Make sure the FastAPI server is running on port {port}.
        </div>
      </div>
    );
  }

  const data = result.data;
  const label = data.label ?? "failure";
  const prob = data.probability ?? 0;
  const pred = data.prediction ?? -1;

  return (
    <div className={`rounded-lg border p-6 ${labelColor(label)}`}>
      <div className="flex items-start justify-between mb-4">
        <div className="font-bold text-black">{model}</div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-black/40">
          Port {port}
        </span>
      </div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-bold uppercase tracking-wider">
          {pred === 1 ? "SUCCESS" : "FAILURE"}
        </div>
        <div className="text-2xl font-black">{`${(prob * 100).toFixed(1)}%`}</div>
      </div>
      <div className="text-sm text-black/60">
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </div>
    </div>
  );
}
