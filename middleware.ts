import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = [
  "/",
  "/auth/login",
  "/auth/register",
  "/auth/verify-email",
  "/auth/resend-verification",
  "/auth/forgot-password",
  "/auth/reset-password",
];
const AUTH_PREFIX = "/auth";

function decodeToken(token: string): { role?: string; emailVerified?: boolean } | null {
  try {
    const payload = JSON.parse(Buffer.from(token, "base64").toString("utf8"));
    return payload;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("cp_token")?.value;

  const isPublic = PUBLIC_PATHS.includes(pathname) || pathname.startsWith("/api");
  const isAuthPage = pathname.startsWith(AUTH_PREFIX);
  const isAdminRoute = pathname.startsWith("/admin");
  const isDashboardRoute = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  // Decode token to get role and verification status
  const decoded = token ? decodeToken(token) : null;
  const userRole = decoded?.role;
  const emailVerified = decoded?.emailVerified;

  // Redirect authenticated users away from login/register pages
  if (token && isAuthPage && !pathname.startsWith("/auth/reset-password")) {
    // If email not verified, send to resend-verification instead of dashboard
    if (emailVerified === false) {
      return NextResponse.redirect(new URL("/auth/resend-verification", req.url));
    }
    const target = userRole === "ADMIN" ? "/admin" : "/dashboard";
    return NextResponse.redirect(new URL(target, req.url));
  }

  // Protect /admin routes - only ADMIN role can access, and must be verified
  if (isAdminRoute) {
    if (!token) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (emailVerified === false) {
      return NextResponse.redirect(new URL("/auth/resend-verification", req.url));
    }
    if (userRole !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  // Protect /dashboard - must be authenticated and email verified
  if (isDashboardRoute) {
    if (!token) {
      const loginUrl = new URL("/auth/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (emailVerified === false) {
      return NextResponse.redirect(new URL("/auth/resend-verification", req.url));
    }
  }

  // Protect private pages (non-admin, non-api, non-auth)
  if (!token && !isPublic && !isAdminRoute && !isDashboardRoute) {
    const loginUrl = new URL("/auth/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
