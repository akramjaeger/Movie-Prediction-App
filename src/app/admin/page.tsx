"use client";

import { useEffect, useState, useCallback } from "react";
import Sidebar from "@/components/admin/Sidebar";
import UserProfileModal from "@/components/admin/UserProfileModal";
import { fetchCurrentUser, logout } from "@/lib/session";
import type { User, AdminStats } from "@/types";

type View = "overview" | "users";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [view, setView] = useState<View>("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Overview state
  const [stats, setStats] = useState<AdminStats | null>(null);

  // User management state
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Modals & forms
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileUserId, setProfileUserId] = useState<string | undefined>(undefined);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editUser, setEditUser] = useState<AdminUser | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  // Form state for create/edit
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formRole, setFormRole] = useState("USER");

  useEffect(() => {
    let mounted = true;
    const loadCurrentUser = async () => {
      try {
        const u = await fetchCurrentUser();
        if (mounted && u) {
          setCurrentUser({ id: u.id, name: u.name, email: u.email, role: u.role });
        }
      } catch {}
    };
    loadCurrentUser();
    return () => { mounted = false; };
  }, []);

  // Load overview stats
  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store", credentials: "include" });
      if (!res.ok) throw new Error("Failed to load admin stats");
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load statistics");
    }
  }, []);

  // Load users
  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);
      if (statusFilter !== "") params.set("isActive", statusFilter);
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);

      const res = await fetch(`/api/admin/users?${params}`, { cache: "no-store", credentials: "include" });
      if (!res.ok) throw new Error("Failed to load users");
      const json = await res.json();
      if (json.success) setUsers(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  }, [search, roleFilter, statusFilter, sortBy, sortOrder]);

  useEffect(() => {
    if (view === "overview") loadStats();
    if (view === "users") loadUsers();
  }, [view, loadStats, loadUsers]);

  useEffect(() => {
    if (view === "users") loadUsers();
  }, [search, roleFilter, statusFilter, sortBy, sortOrder, loadUsers]);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/auth/login";
  };

  // --- User Management Actions ---

  const openCreate = () => {
    setFormName("");
    setFormEmail("");
    setFormPassword("");
    setFormRole("USER");
    setFormError("");
    setCreateOpen(true);
  };

  const openEdit = (u: AdminUser) => {
    setEditUser(u);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormPassword("");
    setFormRole(u.role);
    setFormError("");
    setEditOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormLoading(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: formName, email: formEmail, password: formPassword, role: formRole }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to create user");
      setCreateOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setFormLoading(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setFormError("");
    setFormLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${editUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: formName,
          email: formEmail,
          role: formRole,
          ...(formPassword ? { password: formPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to update user");
      setEditOpen(false);
      await loadUsers();
      if (view === "overview") await loadStats();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${deleteId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error ?? "Failed to delete user");
      setDeleteId(null);
      await loadUsers();
      if (view === "overview") await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user");
    } finally {
      setDeleteLoading(false);
    }
  };

  if (loading && !currentUser) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center text-black/40">Loading admin dashboard…</div>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "ADMIN") {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="rounded-xl border border-red-900/30 bg-red-50 p-6 text-center">
          <h2 className="text-xl font-bold text-red-900">Access denied</h2>
          <p className="mt-2 text-black/60">Admin access required.</p>
        </div>
      </div>
    );
  }

  const activeCount = stats?.activeUsers ?? 0;
  const inactiveCount = stats?.inactiveUsers ?? 0;
  const recentCount = stats?.recentUsers ?? 0;
  const totalUsers = stats?.totalUsers ?? 0;
  const totalMovies = stats?.totalMovies ?? 0;
  const totalPredictions = stats?.totalPredictions ?? 0;
  const totalSuccess = stats?.totalSuccess ?? 0;
  const totalFailure = stats?.totalFailure ?? 0;

  return (
    <div className="flex h-screen bg-black/2">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black tracking-tight">
              {view === "overview" ? "Admin Overview" : "User Management"}
            </h1>
            <p className="text-black/60">
              {view === "overview" ? "Global statistics and platform activity" : "Manage registered users and accounts"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-black/40">
              {currentUser.name} ({currentUser.role})
            </span>
            <button
              onClick={handleLogout}
              className="rounded border border-red-900 px-4 py-2 text-sm font-bold text-red-900 hover:bg-red-50 transition"
            >
              Log out
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
            {error}
          </div>
        )}

        {/* ==================== OVERVIEW ==================== */}
        {view === "overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">Total users</div>
                <div className="text-3xl font-black">{totalUsers}</div>
              </div>
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">Active users</div>
                <div className="text-3xl font-black text-green-900">{activeCount}</div>
              </div>
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">Inactive users</div>
                <div className="text-3xl font-black text-red-900">{inactiveCount}</div>
              </div>
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">New (30 days)</div>
                <div className="text-3xl font-black">{recentCount}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">Total movies</div>
                <div className="text-3xl font-black">{totalMovies}</div>
              </div>
              <div className="rounded-xl border border-black/10 bg-white p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-black/50 mb-1">Total predictions</div>
                <div className="text-3xl font-black">{totalPredictions}</div>
              </div>
              <div className="rounded-xl border border-green-900/10 bg-green-50 p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-green-900/60 mb-1">Successful predictions</div>
                <div className="text-3xl font-black text-green-900">{totalSuccess}</div>
              </div>
              <div className="rounded-xl border border-red-900/10 bg-red-50 p-6 shadow-sm">
                <div className="text-[10px] font-bold uppercase tracking-widest text-red-900/60 mb-1">Failed predictions</div>
                <div className="text-3xl font-black text-red-900">{totalFailure}</div>
              </div>
            </div>

            <div className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm mb-8">
              <h2 className="text-sm font-bold uppercase tracking-widest mb-6">User registration growth</h2>
              <div className="h-64 flex items-end gap-2">
                {(stats?.userGrowth ?? []).map((item) => {
                  const maxCount = Math.max(...(stats?.userGrowth ?? []).map((g) => g.count), 1);
                  const height = Math.max(20, (item.count / maxCount) * 200);
                  return (
                    <div key={item.month} className="flex-1 flex flex-col items-center">
                      <div
                        className="w-full rounded-t border border-black bg-black/5"
                        style={{ height: `${height}px` }}
                      />
                      <span className="text-[10px] font-bold text-black/50 mt-2">{item.count}</span>
                      <span className="text-[10px] font-bold text-black/40 mt-1">{item.month}</span>
                    </div>
                  );
                })}
                {(stats?.userGrowth ?? []).length === 0 && (
                  <div className="flex-1 flex items-center justify-center h-full">
                    <p className="text-black/40 text-sm">No registration data</p>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
                <h2 className="text-sm font-bold uppercase tracking-widest mb-6">Platform activity</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded border border-black/10 bg-black/2">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-black/50">Movies created</div>
                    <div className="text-2xl font-black">{totalMovies}</div>
                  </div>
                  <div className="p-4 rounded border border-black/10 bg-black/2">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-black/50">Predictions run</div>
                    <div className="text-2xl font-black">{totalPredictions}</div>
                  </div>
                  <div className="p-4 rounded border border-green-900/20 bg-green-50">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-green-900/60">Success rate</div>
                    <div className="text-2xl font-black text-green-900">
                      {totalPredictions > 0 ? ((totalSuccess / totalPredictions) * 100).toFixed(1) + "%" : "0%"}
                    </div>
                  </div>
                  <div className="p-4 rounded border border-red-900/20 bg-red-50">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-red-900/60">Failure rate</div>
                    <div className="text-2xl font-black text-red-900">
                      {totalPredictions > 0 ? ((totalFailure / totalPredictions) * 100).toFixed(1) + "%" : "0%"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-black/10 bg-white p-6 sm:p-8 shadow-sm">
                <h2 className="text-sm font-bold uppercase tracking-widest mb-6">Quick actions</h2>
                <div className="space-y-3">
                  <button
                    onClick={openCreate}
                    className="w-full rounded border border-black px-4 py-3 text-sm font-bold text-black hover:bg-black/5 transition text-left"
                  >
                    + Create new user
                  </button>
                  <button
                    onClick={() => setView("users")}
                    className="w-full rounded border border-black px-4 py-3 text-sm font-bold text-black hover:bg-black/5 transition text-left"
                  >
                    Browse all users
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ==================== USER MANAGEMENT ==================== */}
        {view === "users" && (
          <>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black tracking-tight">User Management</h2>
                <p className="text-black/60">Create, edit, and manage registered users.</p>
              </div>
              <button
                onClick={openCreate}
                className="rounded bg-black px-5 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
              >
                + Create user
              </button>
            </div>

            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Search by name, email, or ID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div className="w-full lg:w-auto">
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                >
                  <option value="">All roles</option>
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="w-full lg:w-auto">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                >
                  <option value="">All statuses</option>
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-black/10 bg-white shadow-sm overflow-hidden">
              {usersLoading ? (
                <div className="p-12 text-center">
                  <div className="h-8 w-32 rounded bg-black/10 animate-pulse mb-2" />
                  <p className="text-black/40 text-sm">Loading users…</p>
                </div>
              ) : users.length === 0 ? (
                <div className="p-12 text-center">
                  <p className="text-black/50 text-sm">No users found.</p>
                </div>
              ) : (
                <table className="w-full text-sm divide-y divide-black/10">
                  <thead>
                    <tr className="border-b border-black bg-black/5">
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-black/50 cursor-pointer hover:text-black" onClick={() => { setSortBy("name"); setSortOrder(sortBy === "name" && sortOrder === "asc" ? "desc" : "asc"); }}>
                        Name
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-black/50 cursor-pointer hover:text-black" onClick={() => { setSortBy("email"); setSortOrder(sortBy === "email" && sortOrder === "asc" ? "desc" : "asc"); }}>
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-black/50 cursor-pointer hover:text-black" onClick={() => { setSortBy("role"); setSortOrder(sortBy === "role" && sortOrder === "asc" ? "desc" : "asc"); }}>
                        Role
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-black/50 cursor-pointer hover:text-black" onClick={() => { setSortBy("isActive"); setSortOrder(sortBy === "isActive" && sortOrder === "asc" ? "desc" : "asc"); }}>
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-widest text-black/50 cursor-pointer hover:text-black" onClick={() => { setSortBy("createdAt"); setSortOrder(sortBy === "createdAt" && sortOrder === "asc" ? "desc" : "asc"); }}>
                        Registered
                      </th>
                      <th className="px-4 py-3 text-right text-[10px] font-bold uppercase tracking-widest text-black/50">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-black/2 transition group">
                        <td className="px-4 py-4">
                          <span className="font-bold">{u.name}</span>
                          <div className="text-xs text-black/50 mt-0.5">{u.id}</div>
                        </td>
                        <td className="px-4 py-4 text-black/60">{u.email}</td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tighter uppercase ${
                            u.role === "ADMIN"
                              ? "border-emerald-900 text-emerald-900 bg-emerald-50"
                              : "border-blue-900 text-blue-900 bg-blue-50"
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tighter uppercase ${
                            u.isActive
                              ? "border-emerald-900 text-emerald-900 bg-emerald-50"
                              : "border-red-900 text-red-900 bg-red-50"
                          }`}>
                            {u.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-black/60">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <button
                            onClick={() => {
                              setProfileUserId(u.id);
                              setProfileOpen(true);
                            }}
                            className="text-xs font-bold text-blue-600 hover:underline mr-3"
                          >
                            View
                          </button>
                          <button
                            onClick={() => openEdit(u)}
                            className="text-xs font-bold text-green-600 hover:underline mr-3"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              setDeleteId(u.id);
                            }}
                            className="text-xs font-bold underline underline-offset-4 hover:text-red-900"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 text-xs text-black/40">
              Showing {users.length} user{users.length !== 1 ? "s" : ""} of {totalUsers}
            </div>
          </>
        )}
      </main>

      {/* Profile Modal */}
      <UserProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        userId={profileUserId}
      />

      {/* Create User Dialog */}
      <div className={`fixed inset-0 z-50 ${createOpen ? "flex items-center justify-center" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setCreateOpen(false)} />
        <div className="relative z-10 p-4 sm:p-6 max-w-md w-full">
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold tracking-tight">Create new user</h2>
              <button
                onClick={() => setCreateOpen(false)}
                className="rounded p-2 text-black/40 hover:text-black hover:bg-black/5 transition"
              >
                ✕
              </button>
            </div>
            {formError && (
              <div className="mb-4 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
                {formError}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Full name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Email address</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  required
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Password</label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Role</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="flex-1 rounded border border-black px-4 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 rounded bg-black px-4 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
                >
                  {formLoading ? "Creating…" : "Create user"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Edit User Dialog */}
      <div className={`fixed inset-0 z-50 ${editOpen ? "flex items-center justify-center" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setEditOpen(false)} />
        <div className="relative z-10 p-4 sm:p-6 max-w-md w-full">
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold tracking-tight">Edit user</h2>
              <button
                onClick={() => setEditOpen(false)}
                className="rounded p-2 text-black/40 hover:text-black hover:bg-black/5 transition"
              >
                ✕
              </button>
            </div>
            {formError && (
              <div className="mb-4 rounded border border-red-900/30 bg-red-50 p-3 text-sm text-red-900">
                {formError}
              </div>
            )}
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Full name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Email address</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  required
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">New password (leave blank to keep current)</label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  minLength={6}
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1.5 tracking-tight">Role</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value)}
                  className="w-full rounded border border-black px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-red-900"
                >
                  <option value="USER">User</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="flex-1 rounded border border-black px-4 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 rounded bg-black px-4 py-2.5 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg disabled:opacity-50"
                >
                  {formLoading ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <div className={`fixed inset-0 z-50 ${deleteId ? "flex items-center justify-center" : "hidden"}`}>
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
        <div className="relative z-10 p-4 sm:p-6 max-w-md w-full">
          <div className="bg-white rounded-xl border border-black/10 p-6 shadow-2xl text-center">
            <h2 className="text-lg font-bold tracking-tight mb-2">Delete user?</h2>
            <p className="text-black/60 text-sm mb-6">
              This action cannot be undone. The user's movies and predictions will also be removed.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setDeleteId(null)}
                className="rounded border border-black px-5 py-2.5 text-sm font-bold text-black hover:bg-black/5 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteLoading}
                className="rounded border border-red-900 px-5 py-2.5 text-sm font-bold text-red-900 hover:bg-red-50 transition disabled:opacity-50"
              >
                {deleteLoading ? "Deleting…" : "Delete user"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
