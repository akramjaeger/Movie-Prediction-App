"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import type { ModelChoice, ModelPredictionResult } from "@/types";

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary",
  "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Thriller", "Western",
];

const MODEL_OPTIONS: { value: ModelChoice; label: string; description: string }[] = [
  {
    value: "xgboost",
    label: "XGBoost",
    description: "Gradient boosting model (port 8000)",
  },
  {
    value: "gradient_descent",
    label: "Gradient Descent",
    description: "Logistic Regression from scratch (port 8001)",
  },
  {
    value: "both",
    label: "Both (compare)",
    description: "Run both models and compare results",
  },
];

interface Movie {
  id: string;
  title: string;
  genre: string[];
  budget: number;
  duration: number;
  releaseDate: string;
  language: string;
  country: string;
}

export default function PredictPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(
    searchParams.get("movieId") || null
  );

  // Form state — matches ML model inputs
  const [form, setForm] = useState({
    budget: "",
    genre: "",
    duration: "",
    releaseDate: "",
    language: "",
    country: "",
  });

  // Model selection
  const [modelChoice, setModelChoice] = useState<ModelChoice>("xgboost");

  // Results
  const [results, setResults] = useState<Record<string, ModelPredictionResult | null>>({
    xgboost: null,
    gradient_descent: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load movies for "existing movie" mode
  useEffect(() => {
    fetch("/api/movies", { cache: "no-store", credentials: "include" })
      .then((res) => res.json())
      .then((json) => {
        setMovies(json.data ?? []);
        // Auto-fill from ?movieId= URL param (e.g. coming from a movie page)
        const movieId = searchParams.get("movieId");
        if (movieId) {
          const movie = (json.data as Movie[]).find((m) => m.id === movieId);
          if (movie) {
            handleMovieSelect(movie);
          }
        }
      })
      .catch(() => setMovies([]));
  }, [searchParams]);

  const handleMovieSelect = (movie: Movie) => {
    setForm({
      budget: String(movie.budget),
      genre: movie.genre[0] || "", // primary genre
      duration: String(movie.duration),
      releaseDate: movie.releaseDate.slice(0, 10), // YYYY-MM-DD
      language: movie.language,
      country: movie.country,
    });
    setSelectedMovieId(movie.id);
  };

  const runPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResults({ xgboost: null, gradient_descent: null });
    setLoading(true);

    const releaseDate = form.releaseDate || new Date().toISOString().slice(0, 10);

    const payload = {
      budget: Number(form.budget) || 0,
      genre: form.genre,
      duration: Number(form.duration) || 0,
      release_date: releaseDate,
      language: form.language || "en",
      country: form.country || "US",
    };

    try {
      if (modelChoice === "both") {
        const res = await fetch("/api/predict/compare", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Comparison failed");
          setLoading(false);
          return;
        }
        setResults({
          xgboost: json.data.xgboost.prediction !== undefined ? json.data.xgboost : null,
          gradient_descent: json.data.gradient_descent.prediction !== undefined ? json.data.gradient_descent : null,
        });
      } else if (modelChoice === "xgboost") {
        const res = await fetch("/api/predict/xgboost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "XGBoost prediction failed");
          setLoading(false);
          return;
        }
        setResults({ xgboost: json.data, gradient_descent: null });
      } else {
        const res = await fetch("/api/predict/gradient-descent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Gradient Descent prediction failed");
          setLoading(false);
          return;
        }
        setResults({ xgboost: null, gradient_descent: json.data });
      }
    } catch (err: any) {
      setError(err.message ?? "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Predict success</h1>
          <p className="text-black/60">
            Choose a model, enter the movie details, and get a success prediction.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
        >
          → Dashboard
        </Link>
      </div>

      {/* Model selector */}
      <div className="mb-6 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-widest mb-4 text-black/60">
          Choose model(s)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {MODEL_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setModelChoice(opt.value)}
              className={`cursor-pointer rounded-lg border px-4 py-3 text-sm font-medium transition ${
                modelChoice === opt.value
                  ? "bg-black text-white border-black shadow-sm"
                  : "border-black text-black hover:bg-black/5"
              }`}
            >
              <div className="font-bold">{opt.label}</div>
              <div className="text-[10px] text-black/40 mt-1">{opt.description}</div>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={runPrediction} className="space-y-6">
        {/* Existing movie selector */}
        {movies.length > 0 && (
          <section className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-widest mb-4 text-black/60">
              Or pick an existing movie
            </h2>
            <div className="space-y-2">
              {movies.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleMovieSelect(m)}
                  className={`w-full text-left rounded border px-4 py-3 transition ${
                    selectedMovieId === m.id
                      ? "bg-black text-white border-black"
                      : "text-black hover:bg-black/5 border-black/50"
                  }`}
                >
                  <div className="font-bold">{m.title}</div>
                  <div className="text-xs text-black/50 mt-1">
                    {m.genre.join(", ")} • $ {m.budget.toLocaleString()} • {m.duration} min
                  </div>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-black/40 mt-3">
              Selecting a movie auto-fills the form below.
            </p>
          </section>
        )}

        {/* Model input form */}
        <section className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-widest mb-6 text-black/60">
            Movie details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Budget (USD)</label>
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
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Primary genre</label>
              <select
                value={form.genre}
                onChange={(e) => setForm((p) => ({ ...p, genre: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              >
                <option value="">Select genre</option>
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Duration (min)</label>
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
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Release date</label>
              <input
                type="date"
                value={form.releaseDate}
                onChange={(e) => setForm((p) => ({ ...p, releaseDate: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                required
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Language</label>
              <input
                type="text"
                placeholder="e.g. en"
                value={form.language}
                onChange={(e) => setForm((p) => ({ ...p, language: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
              />
            </div>

            <div className="field">
              <label className="block text-sm font-bold mb-1.5 tracking-tight">Country</label>
              <input
                type="text"
                placeholder="e.g. US"
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
              />
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end gap-3 mt-8">
            <button
              type="button"
              disabled={loading}
              onClick={() => router.push("/movies/new")}
              className="rounded border border-black px-5 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition disabled:opacity-50"
            >
              Add new movie
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
            >
              {loading ? "Predicting…" : "Run prediction"}
            </button>
          </div>
        </section>
      </form>

      {error && (
        <div className="mb-6 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </div>
      )}

      {/* Results */}
      {(results.xgboost || results.gradient_descent) && (
        <section className="mt-8 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-widest mb-6 text-black/60">
            Prediction results
          </h2>

          {modelChoice === "both" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ModelResultCard
                model="XGBoost"
                result={results.xgboost}
                loading={results.xgboost === null && !loading}
              />
              <ModelResultCard
                model="Gradient Descent"
                result={results.gradient_descent}
                loading={results.gradient_descent === null && !loading}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {modelChoice === "xgboost" && results.xgboost && (
                <ModelResultCard model="XGBoost" result={results.xgboost} loading={false} />
              )}
              {modelChoice === "gradient_descent" && results.gradient_descent && (
                <ModelResultCard
                  model="Gradient Descent"
                  result={results.gradient_descent}
                  loading={false}
                />
              )}
            </div>
          )}

          {modelChoice === "both" && results.xgboost && results.gradient_descent && (
            <div className="mt-6 rounded-lg border border-black/10 bg-black/2 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black/40 mb-3">
                Comparison
              </h3>
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-black/40">
                    XGBoost
                  </div>
                  <div className="text-xl font-bold">
                    {results.xgboost?.label === "success" ? "✅ Success" : "❌ Failure"}
                  </div>
                  <div className="text-sm text-black/60">
                    {((results.xgboost?.probability ?? 0) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="text-sm font-bold text-black">vs</div>
                <div className="flex-1 text-center">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-black/40">
                    Gradient Descent
                  </div>
                  <div className="text-xl font-bold">
                    {results.gradient_descent?.label === "success"
                      ? "✅ Success"
                      : "❌ Failure"
                    }
                  </div>
                  <div className="text-sm text-black/60">
                    {((results.gradient_descent?.probability ?? 0) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="mt-3 text-xs text-black/50 text-center">
                {results.xgboost?.label === results.gradient_descent?.label
                  ? "Both models agree."
                  : "Models disagree — review both probabilities."}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function verdictColor(label: string) {
  if (label === "success") return "border-emerald-900 text-emerald-900 bg-emerald-50";
  return "border-rose-900 text-rose-900 bg-rose-50";
}

function ModelResultCard({
  model,
  result,
  loading = false,
}: {
  model: string;
  result: ModelPredictionResult | null;
  loading?: boolean;
}) {
  const label = result?.label ?? "-";
  const prob = result?.probability ?? 0;
  const pred = result?.prediction ?? -1;

  if (loading) {
    return (
      <div className="rounded-lg border border-black/10 p-6 flex flex-col items-center justify-center">
        <div className="h-8 w-24 rounded bg-black/10 animate-pulse mb-2" />
        <div className="h-4 w-full rounded bg-black/10 animate-pulse" />
        <div className="h-4 w-3/4 rounded bg-black/10 animate-pulse mt-2" />
      </div>
    );
  }

  return (
    <div className={`rounded-lg border p-6 ${verdictColor(label)}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="text-[10px] font-bold uppercase tracking-wider text-black/60">{model}</div>
        <div className="text-xs font-bold uppercase tracking-wider">
          {pred === 1 ? "SUCCESS" : "FAILURE"}
        </div>
      </div>
      <div className="text-4xl font-black mb-1">
        {(prob * 100).toFixed(1)}%
      </div>
      <div className="text-sm text-black/60">
        {label.charAt(0).toUpperCase() + label.slice(1)}
      </div>
    </div>
  );
}
