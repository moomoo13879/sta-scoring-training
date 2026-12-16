import Link from "next/link";
import { Card } from "@/components/ui";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <Card>
      <h1 className="mb-4 text-xl font-semibold">Sign in</h1>
      <LoginForm />
      <div className="mt-6 flex justify-between text-sm">
        <Link href="/register" className="text-brand underline">Request an account</Link>
        <Link href="/forgot-password" className="text-brand underline">Forgot password?</Link>
      </div>
    </Card>
  );
}
