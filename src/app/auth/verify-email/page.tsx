import Link from "next/link";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const statusParam = searchParams.status;
  const status = Array.isArray(statusParam) ? statusParam[0] : (statusParam || "unknown");

  const getContent = () => {
    switch (status) {
      case "success":
        return {
          title: "Email verified!",
          message:
            "Your email address has been successfully verified. You can now log in to your account.",
          action: (
            <Link
              href="/auth/login?verified=1"
              className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
            >
              Go to login
            </Link>
          ),
        };
      case "expired":
        return {
          title: "Verification link expired",
          message:
            "The verification link has expired. Please request a new verification email.",
          action: (
            <Link
              href="/auth/resend-verification"
              className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
            >
              Resend verification email
            </Link>
          ),
        };
      case "invalid":
        return {
          title: "Invalid verification link",
          message:
            "The verification link is invalid or has already been used. Please request a new one.",
          action: (
            <Link
              href="/auth/resend-verification"
              className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg"
            >
              Resend verification email
            </Link>
          ),
        };
      case "pending":
        return {
          title: "Account created",
          message:
            "Your account has been created. A verification email has been sent to your inbox. Please verify your email address before logging in.",
          action: (
            <>
              <Link
                href="/auth/resend-verification"
                className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg mr-3"
              >
                Resend verification email
              </Link>
              <Link
                href="/auth/login"
                className="rounded border border-black px-5 py-3 text-sm font-bold text-black hover:bg-black/5 transition"
              >
                Go to login
              </Link>
            </>
          ),
        };
      default:
        return {
          title: "Email verification",
          message:
            "Please check your email for the verification link, or request a new one.",
          action: (
            <>
              <Link
                href="/auth/resend-verification"
                className="rounded bg-black px-5 py-3 text-sm font-bold text-white hover:bg-red-900 transition shadow-lg mr-3"
              >
                Resend verification email
              </Link>
              <Link
                href="/auth/login"
                className="rounded border border-black px-5 py-3 text-sm font-bold text-black hover:bg-black/5 transition"
              >
                Go to login
              </Link>
            </>
          ),
        };
    }
  };

  const { title, message, action } = getContent();

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-black/10 bg-white p-8 sm:p-10 shadow-sm text-center">
        <div className="mb-6">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              status === "success"
                ? "border-4 border-emerald-900 bg-emerald-50"
                : "border-4 border-red-900 bg-red-50"
            }`}
          >
            {status === "success" ? "✓" : "!"}
          </div>
          <h1 className="mt-6 text-3xl font-black tracking-tight">{title}</h1>
          <p className="mt-2 text-black/60">{message}</p>
        </div>
        {action && (
          <div className="mt-8">{action}</div>
        )}
        <p className="mt-8 text-center text-xs text-black/50 uppercase tracking-widest">
          CinePredict
        </p>
      </div>
    </div>
  );
}
