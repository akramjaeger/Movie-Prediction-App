import Link from "next/link";
import LoginForm from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const verifiedParam = searchParams.verified;
  const verified = Array.isArray(verifiedParam) ? verifiedParam.includes("1") : verifiedParam === "1";

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10">
        <span className="h-1 w-8 bg-red-900 rounded inline-block mb-3"></span>
        <h1 className="text-3xl font-black tracking-tight">Log in</h1>
        <p className="mt-2 text-black/60">Sign in to your CinePredict account</p>
      </div>

      <LoginForm verified={verified} />
    </div>
  );
}
