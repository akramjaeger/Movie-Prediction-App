/**
 * PATCH /api/auth/profile
 * Body: { name?, email?, currentPassword?, newPassword? }
 * Updates the current user's profile. Requires authentication.
 */

import { NextResponse } from "next/server";
import { getAuthCookie, decodeToken } from "@/lib/auth";
import { findUserById, updateUser, findUserByEmail } from "@/lib/db";

export async function PATCH(req: Request): Promise<NextResponse> {
  const token = await getAuthCookie();
  const payload = token ? decodeToken(token) : null;
  const user = payload ? await findUserById(payload.sub) : null;

  if (!user) {
    return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, email, currentPassword, newPassword } = body;

    // If changing email, check uniqueness
    if (email !== undefined && email !== null && email.trim() !== "") {
      const trimmed = email.trim().toLowerCase();
      if (trimmed !== user.email) {
        const existing = await findUserByEmail(trimmed);
        if (existing) {
          return NextResponse.json(
            { success: false, error: "Email already in use" },
            { status: 409 }
          );
        }
      }
    }

    // If changing password, verify current password
    if (newPassword) {
      if (!currentPassword || currentPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: "Current password is required to change password" },
          { status: 400 }
        );
      }
      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }
      // Verify current password against hash
      const bcrypt = await import("bcryptjs");
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { success: false, error: "Current password is incorrect" },
          { status: 400 }
        );
      }
    }

    const updated = await updateUser(user.id, {
      ...(name !== undefined && name !== null && name.trim() !== "" && { name: name.trim() }),
      ...(email !== undefined && email !== null && email.trim() !== "" && { email: email.trim().toLowerCase() }),
      ...(newPassword && { password: newPassword }),
    });

    if (!updated) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        user: { id: updated.id, name: updated.name, email: updated.email, role: updated.role },
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message ?? "Profile update failed" },
      { status: 500 }
    );
  }
}
