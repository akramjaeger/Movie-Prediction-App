"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface UserProfileModalProps {
  open: boolean;
  onClose: () => void;
  userId?: string;
}

export default function UserProfileModal({ open, onClose, userId }: UserProfileModalProps) {
  const [profile, setProfile] = useState<{
    user: { id: string; name: string; email: string; role: string; isActive: boolean; createdAt: string };
    stats: {
      totalMovies: number;
      totalPredictions: number;
      successCount: number;
      failureCount: number;
      recentPredictions: Array<{ id: string; inputSnapshot: { title: string }; result: string; successScore?: number | null; predictedAt: string }>;
      resultsDistribution: { label: string; count: number }[];
    };
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !userId) return;
    loadProfile();
  }, [open, userId]);

  const loadProfile = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to load user profile");
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Failed to load user profile");
      setProfile(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load user profile");
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const backdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={backdropClick}>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={backdropClick} />
        <div className="relative z-10 p-4">
          <div className="flex flex-col items-center justify-center min-w-[300px]">
            <div className="h-8 w-32 rounded bg-black/10 animate-pulse mb-4" />
            <div className="h-4 w-24 rounded bg-black/10 animate-pulse mb-2" />
            <div className="h-4 w-16 rounded bg-black/10 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={backdropClick}>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={backdropClick} />
        <div className="relative z-10 p-4">
          <div className="bg-white rounded-xl border border-red-900/30 p-6 max-w-md w-full shadow-xl">
            <h2 className="text-lg font-bold text-red-900 mb-2">Error</h2>
            <p className="text-black/60 text-sm mb-4">{error}</p>
            <button onClick={onClose} className="rounded bg-black px-4 py-2 text-sm font-bold text-white hover:bg-red-900 transition">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const { user, stats } = profile;
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={backdropClick}>
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={backdropClick} />
      <div className="relative z-10 p-4 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div className="bg-white rounded-xl border border-black/10 p-6 sm:p-8 shadow-2xl max-w-md w-full">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold tracking-tight">User Profile</h2>
            <button
              onClick={onClose}
              className="rounded p-2 text-black/40 hover:text-black hover:bg-black/5 transition"
            >
              ✕
            </button>
          </div>

          {/* Personal Information */}
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 mb-3">
                Personal information
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">Full name</span>
                  <span className="text-sm font-bold">{user.name}</span>
                </div>
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">Email</span>
                  <span className="text-sm font-bold">{user.email}</span>
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 mb-3">
                Account information
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">User ID</span>
                  <span className="text-sm font-mono font-bold">{user.id}</span>
                </div>
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">Registration date</span>
                  <span className="text-sm font-bold">{memberSince}</span>
                </div>
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">Role</span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tighter uppercase ${
                    user.role === "ADMIN"
                      ? "border-emerald-900 text-emerald-900 bg-emerald-50"
                      : "border-blue-900 text-blue-900 bg-blue-50"
                  }`}>
                    {user.role}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-black/5 pb-2">
                  <span className="text-sm text-black/60">Account status</span>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tighter uppercase ${
                    user.isActive
                      ? "border-emerald-900 text-emerald-900 bg-emerald-50"
                      : "border-red-900 text-red-900 bg-red-50"
                  }`}>
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
            </div>

            {/* User Statistics */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 mb-3">
                Statistics
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded border border-black/10 bg-black/2">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-black/50">Movies</div>
                  <div className="text-xl font-bold">{stats.totalMovies}</div>
                </div>
                <div className="p-3 rounded border border-black/10 bg-black/2">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-black/50">Predictions</div>
                  <div className="text-xl font-bold">{stats.totalPredictions}</div>
                </div>
                <div className="p-3 rounded border border-green-900/20 bg-green-50">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-green-900/60">Success</div>
                  <div className="text-xl font-bold text-green-900">{stats.successCount}</div>
                </div>
                <div className="p-3 rounded border border-red-900/20 bg-red-50">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-red-900/60">Failure</div>
                  <div className="text-xl font-bold text-red-900">{stats.failureCount}</div>
                </div>
              </div>
            </div>

            {/* Activity History */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-black/40 mb-3">
                Recent activity
              </h3>
              {stats.recentPredictions.length === 0 ? (
                <p className="text-xs text-black/40 text-center py-4">No recent activity</p>
              ) : (
                <div className="space-y-2">
                  {stats.recentPredictions.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 px-2 py-1.5 rounded hover:bg-black/2 transition">
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold truncate">{p.inputSnapshot.title}</span>
                        <span className="text-xs text-black/50 block">
                          {new Date(p.predictedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <span className={`text-[10px] font-bold tracking-tighter uppercase px-2.5 py-0.5 rounded-full border ${
                        p.result === "SUCCESS"
                          ? "border-emerald-900 text-emerald-900 bg-emerald-50"
                          : "border-red-900 text-red-900 bg-red-50"
                      }`}>
                        {p.result}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
