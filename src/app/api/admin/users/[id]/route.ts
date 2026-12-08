/**
 * GET /api/admin/users/[id] — Get a single user (Admin only).
 * PATCH /api/admin/users/[id] — Update user (name, email, role, isActive, password).
 * DELETE /api/admin/users/[id] — Delete a user (Admin only).
 * Requires ADMIN role.
 */

import { NextResponse } from "next/server";
import { getAuthCookie, decodeToken } from "@/lib/auth";
import { findUserById, updateUser, deleteUser, getUserWithStats } from "@/lib/db";

async function currentUser(): Promise<{ id: string; role: string } | null> {
  const token = await getAuthCookie();
  const payload = token ? decodeToken(token) : null;
  return payload ? { id: payload.sub, role: payload.role } : null;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const data = await getUserWithStats(id);
    if (!data) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to load user" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  try {
    const { id } = await params;

    // Prevent self-deactivation or self-demotion
    if (id === user.id) {
      const body = await req.json();
      if (body.isActive === false || body.role === "USER") {
        return NextResponse.json(
          { success: false, error: "You cannot deactivate or demote your own account" },
          { status: 400 }
        );
      }
    }

    const body = await req.json();
    const { name, email, role, isActive, password } = body;

    const updated = await updateUser(id, {
      ...(name != null && { name: name.trim() }),
      ...(email != null && { email: email.trim().toLowerCase() }),
      ...(role != null && { role: role as "USER" | "ADMIN" }),
      ...(isActive != null && { isActive }),
      ...(password != null && { password }),
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: { id: updated.id, name: updated.name, email: updated.email, role: updated.role, isActive: updated.isActive },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  try {
    const { id } = await params;

    // Prevent self-deletion
    if (id === user.id) {
      return NextResponse.json(
        { success: false, error: "You cannot delete your own account" },
        { status: 400 }
      );
    }

    const ok = await deleteUser(id);
    if (!ok) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to delete user" },
      { status: 500 }
    );
  }
}
