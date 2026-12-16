import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { SetPasswordForm } from "./set-password-form";

export default async function SetPasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <Card>
      <h1 className="mb-2 text-xl font-semibold">Choose a password</h1>
      <p className="mb-4 text-sm text-slate-600">{user.mustChangePassword ? "Your account was set up with a temporary password. Choose your own to continue." : `Signed in as ${user.email}.`}</p>
      <SetPasswordForm />
    </Card>
  );
}
