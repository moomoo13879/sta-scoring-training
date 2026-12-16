import Link from "next/link";
import { Card, Notice } from "@/components/ui";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams;
  return (
    <Card>
      <h1 className="mb-4 text-xl font-semibold">Sign in</h1>
      {link === "expired" ? (
        <div className="mb-4"><Notice kind="info">That email link has expired or was opened in a different browser. Sign in, or ask for a new link.</Notice></div>
      ) : null}
      <LoginForm />
      <div className="mt-6 flex justify-between text-sm">
        <Link href="/register" className="text-brand underline">Request an account</Link>
        <Link href="/forgot-password" className="text-brand underline">Forgot password?</Link>
      </div>
    </Card>
  );
}
