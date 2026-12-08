"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { invalidateSession } from "@/lib/session";

interface LoginFormProps {
  verified: boolean;
}

export default function LoginForm({ verified }: LoginFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        // Handle unverified email specifically
        if (json.code === "EMAIL_NOT_VERIFIED") {
          setError(json.error);
          setLoading(false);
          return;
        }
        setError(json.error ?? "Invalid email or password");
        setLoading(false);
        return;
      }

      const callbackUrl = new URL(window.location.search, window.location.href).searchParams.get("callbackUrl");
      const userRole = json.data?.user?.role;
      invalidateSession();
      router.push(callbackUrl || (userRole === "ADMIN" ? "/admin" : "/dashboard"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-8 sm:p-10 shadow-sm">
      {error && (
        <div className="mb-6 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </div>
      )}
      {error && error.includes("verify your email") && (
        <div className="mb-6 rounded border border-amber-900/30 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-2">Please verify your email address before logging in.</p>
          <button
            onClick={() => router.push("/auth/resend-verification")}
            className="text-sm font-bold text-amber-900 hover:underline mr-3"
          >
            Resend verification email
          </button>
          <Link
            href="/auth/login"
            className="text-sm font-bold text-amber-900 hover:underline"
          >
            Try logging in again
          </Link>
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
        <div>
          <label className="block text-sm font-bold mb-1.5 tracking-tight">Password</label>
          <input
            type="password"
            className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="mt-8 text-center text-xs text-black/50">
        Don't have an account?{" "}
        <Link href="/auth/register" className="font-bold text-black hover:underline">
          Create account
        </Link>
      </p>
      {verified && (
        <div className="mb-6 rounded border border-emerald-900/30 bg-emerald-50 p-3 text-sm text-emerald-900">
          Your email has been verified. You can now log in.
        </div>
      )}
      <p className="mt-4 text-center text-xs text-black/50">
        <Link href="/auth/forgot-password" className="font-bold text-black hover:underline">
          Forgot password?
        </Link>
      </p>
      <p className="mt-6 text-center text-[10px] text-black/40 uppercase tracking-widest">
        Demo: any email + password (6+ chars) works
      </p>
    </div>
  );
}
