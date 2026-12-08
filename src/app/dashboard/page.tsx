"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardStatsCard from "@/components/dashboard/StatsCard";
import ResultsChart from "@/components/dashboard/ResultsChart";
import RecentPredictions from "@/components/dashboard/RecentPredictions";
import { fetchCurrentUser, logout } from "@/lib/session";
import type { User, DashboardStats } from "@/types";

interface CurrentUser extends User {
  isActive: boolean;
}

export default function DashboardPage() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    let userTimer: NodeJS.Timeout;

    const loadData = async () => {
      try {
        const u = await fetchCurrentUser();
        if (!mounted) return;
        if (!u) {
          setError("Not authenticated");
          setLoading(false);
          return;
        }
        setUser(u as CurrentUser);

        const res = await fetch("/api/dashboard", {
          cache: "no-store",
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to load dashboard stats");
        const json = await res.json();
        setStats(json.data ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadData();

    // Auto-refresh stats every 30 seconds for dynamic updates
    userTimer = setInterval(() => {
      if (mounted) {
        fetch("/api/dashboard", { cache: "no-store", credentials: "include" })
          .then((r) => r.json())
          .then((json) => {
            if (mounted) setStats(json.data ?? null);
          })
          .catch(() => {});
      }
    }, 30000);

    return () => {
      mounted = false;
      clearInterval(userTimer);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/auth/login";
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center text-black/40">Loading your dashboard…</div>
      </div>
    );
  }

  if (!user || !stats) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-xl border border-red-900/30 bg-red-50 p-6 text-center">
          <h2 className="text-xl font-bold text-red-900">{error || "Failed to load dashboard"}</h2>
          <Link
            href="/auth/login"
            className="mt-4 inline-block rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition"
          >
            Log in
          </Link>
        </div>
      </div>
    );
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Personalized Welcome Section */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              Welcome back, {user.name.split(" ")[0]}!
            </h1>
            <p className="text-black/60">
              Here is your activity at a glance, {user.name}.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-black/40">
                Member since
              </p>
              <p className="text-sm font-bold">{memberSince}</p>
            </div>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-4 border-black text-2xl font-black">
              {user.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
        <Link
          href="/predict"
          className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
        >
          New prediction
        </Link>
      </div>

      {/* Profile & Role Info */}
      <div className="mb-8 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row gap-6 items-center sm:items-start justify-between">
        <div className="flex-1">
          <h2 className="text-sm font-bold uppercase tracking-widest text-black/60 mb-2">
            Your profile
          </h2>
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-black/60 text-sm mt-1">{user.email}</p>
          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-bold tracking-tighter uppercase mt-3 ${
            user.role === "ADMIN"
              ? "border-emerald-900 text-emerald-900 bg-emerald-50"
              : "border-blue-900 text-blue-900 bg-blue-50"
          }`}>
            {user.role}
          </span>
        </div>
        <div className="flex gap-4">
          <Link
            href="/profile"
            className="flex-1 rounded border border-black px-5 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition text-center"
          >
            Edit profile
          </Link>
          <button
            onClick={handleLogout}
            className="flex-1 rounded border border-red-900 px-5 py-2.5 text-sm font-bold text-red-900 hover:bg-red-50 transition text-center"
          >
            Log out
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <DashboardStatsCard title="Movies registered" value={stats.totalMovies} icon="🎬" />
        <DashboardStatsCard title="Predictions" value={stats.totalPredictions} icon="🔮" />
        <DashboardStatsCard
          title="Predicted success"
          value={stats.successCount}
          icon="✅"
          variant="green"
        />
        <DashboardStatsCard
          title="Predicted failure"
          value={stats.failureCount}
          icon="❌"
          variant="red"
        />
      </div>

      {/* Charts & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-widest mb-6">
            Results distribution
          </h2>
          <ResultsChart distribution={stats.resultsDistribution} />
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
          <RecentPredictions predictions={stats.recentPredictions} />
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-12 rounded-xl border border-black/10 bg-black/5 p-8 text-center">
        <h3 className="text-sm font-bold uppercase tracking-widest mb-4">
          Quick actions
        </h3>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/movies"
            className="rounded border border-black px-6 py-3 text-sm font-bold text-black hover:bg-black/5 transition"
          >
            Manage movies
          </Link>
          <Link
            href="/predict"
            className="rounded bg-black px-6 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
          >
            Run prediction
          </Link>
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="rounded border border-black px-6 py-3 text-sm font-bold text-black hover:bg-black/5 transition"
            >
              Admin dashboard
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
