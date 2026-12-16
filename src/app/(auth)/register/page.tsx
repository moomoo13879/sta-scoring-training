import Link from "next/link";
import { Card } from "@/components/ui";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <Card>
      <h1 className="mb-2 text-xl font-semibold">Request an account</h1>
      <p className="mb-4 text-sm text-slate-600">
        Open to STA email addresses. A training administrator approves each new account before training is available.
      </p>
      <RegisterForm />
      <p className="mt-6 text-sm">
        Already have an account? <Link href="/login" className="text-brand underline">Sign in</Link>
      </p>
    </Card>
  );
}
