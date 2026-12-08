"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error ?? "Failed to process password reset request");
        setLoading(false);
        return;
      }

      setSent(true);
      setMessage(
        json.message || "If an account exists with this email address, you will receive a password reset link shortly."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process password reset request");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <span className="h-1 w-8 bg-red-900 rounded inline-block mb-3"></span>
        <h1 className="text-3xl font-black tracking-tight">Forgot password</h1>
        <p className="mt-2 text-black/60">Reset your CinePredict account password</p>
      </div>

      <div className="rounded-xl border border-black/10 bg-white p-8 sm:p-10 shadow-sm">
        {sent && (
          <div className="mb-6 rounded border border-emerald-900/30 bg-emerald-50 p-3 text-sm text-emerald-900">
            {message}
          </div>
        )}
        {!sent && (
          <>
            {error && (
              <div className="mb-6 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Email address</label>
                <input
                  type="email"
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
              >
                {loading ? "Sending…" : "Send reset link"}
              </button>
            </form>
          </>
        )}
        <p className="mt-8 text-center text-xs text-black/50 uppercase tracking-widest">
          CinePredict
        </p>
      </div>
    </div>
  );
}
