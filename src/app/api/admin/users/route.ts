/**
 * GET /api/admin/users — List all users with search, filter, sort.
 * POST /api/admin/users — Create a new user (Admin only).
 * Requires ADMIN role.
 */

import { NextResponse } from "next/server";
import { getAuthCookie, decodeToken } from "@/lib/auth";
import { createUser, getAllUsers, findUserByEmail, updateUser } from "@/lib/db";

async function currentUser(): Promise<{ id: string; role: string } | null> {
  const token = await getAuthCookie();
  const payload = token ? decodeToken(token) : null;
  return payload ? { id: payload.sub, role: payload.role } : null;
}

export async function GET(req: Request): Promise<NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role");
    const isActive = searchParams.get("isActive");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

    let users = await getAllUsers();

    if (search) {
      const q = search.toLowerCase();
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q)
      );
    }
    if (role) {
      users = users.filter((u) => u.role === role);
    }
    if (isActive !== null && isActive !== "") {
      users = users.filter((u) => u.isActive === (isActive === "true"));
    }

    users.sort((a, b) => {
      const aVal = a[sortBy as keyof typeof a] ?? "";
      const bVal = b[sortBy as keyof typeof b] ?? "";
      const aStr = String(aVal);
      const bStr = String(bVal);
      if (aStr < bStr) return sortOrder === "asc" ? -1 : 1;
      if (aStr > bStr) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return NextResponse.json({ success: true, data: users });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to load users" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Forbidden: admin only" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: "Name, email and password are required" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Email already in use" },
        { status: 409 }
      );
    }

    const newUser = await createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    // Allow admin to specify role during creation
    if (role && role !== newUser.role) {
      await updateUser(newUser.id, { role: role as "USER" | "ADMIN" });
    }

    const finalUser = { ...newUser, role: role || newUser.role };

    return NextResponse.json(
      {
        success: true,
        data: {
          id: finalUser.id,
          name: finalUser.name,
          email: finalUser.email,
          role: finalUser.role,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err.status === 409) {
      return NextResponse.json({ success: false, error: "Email already in use" }, { status: 409 });
    }
    return NextResponse.json(
      { success: false, error: err.message ?? "Failed to create user" },
      { status: 500 }
    );
  }
}
