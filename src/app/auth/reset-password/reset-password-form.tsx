"use client";

import { useState } from "react";
import Link from "next/link";

interface ResetPasswordFormProps {
  token: string;
}

export default function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [loading, setLoading] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Password strength check
  const getPasswordStrength = (pw: string): { score: number; label: string; color: string } => {
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
    const colors = ["text-red-900", "text-red-700", "text-amber-700", "text-emerald-700", "text-emerald-900"];
    return { score, label: labels[Math.min(score, 4)], color: colors[Math.min(score, 4)] };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Invalid or missing reset token.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ token, password }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        setError(json.error ?? "Password reset failed");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-emerald-900/30 bg-emerald-50 p-8 sm:p-10 shadow-sm text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-4 border-emerald-900 bg-emerald-50 mb-6">
            <span className="text-2xl font-black">✓</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight">Password reset</h1>
          <p className="mt-2 text-black/60">Your password has been reset successfully.</p>
          <div className="mt-8">
            <Link
              href="/auth/login"
              className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
            >
              Go to login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-black/10 bg-white p-8 sm:p-10 shadow-sm">
      {error && (
        <div className="mb-6 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-bold mb-1.5 tracking-tight">New password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900 pr-12"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-black/40 hover:text-black transition"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {password && (
            <div className="mt-2 flex items-center gap-2">
              <div
                className={`h-1 w-full rounded overflow-hidden ${getPasswordStrength(password).color}`}
              >
                <div
                  className={`h-full bg-current ${getPasswordStrength(
                    password
                  ).color} transition-all duration-300`}
                  style={{ width: `${(getPasswordStrength(password).score / 4) * 100}%` }}
                />
              </div>
              <span className={`text-[10px] font-bold ${getPasswordStrength(password).color}`}>
                {getPasswordStrength(password).label}
              </span>
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm font-bold mb-1.5 tracking-tight">Confirm new password</label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900 pr-12"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-black/40 hover:text-black transition"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
        >
          {loading ? "Resetting…" : "Reset password"}
        </button>
      </form>
      <p className="mt-8 text-center text-xs text-black/50 uppercase tracking-widest">
        CinePredict
      </p>
    </div>
  );
}
