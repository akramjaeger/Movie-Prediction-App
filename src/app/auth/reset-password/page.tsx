import Link from "next/link";
import ResetPasswordForm from "./reset-password-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const tokenParam = searchParams.token;
  const token = Array.isArray(tokenParam) ? tokenParam[0] : (tokenParam || "");

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <span className="h-1 w-8 bg-red-900 rounded inline-block mb-3"></span>
        <h1 className="text-3xl font-black tracking-tight">Reset password</h1>
        <p className="mt-2 text-black/60">Enter your new password below</p>
      </div>

      <ResetPasswordForm token={token} />
    </div>
  );
}
