import { redirect } from "next/navigation";
import { Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "@/features/auth/actions";

export default async function PendingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "active" && user.role) redirect("/dashboard");
  const suspended = user.status === "suspended" || user.status === "archived";
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Card>
        <h1 className="mb-2 text-xl font-semibold">{suspended ? "Account not active" : "Waiting for approval"}</h1>
        <p className="text-sm text-slate-600">
          {suspended
            ? "Your account has been suspended. Contact a training administrator if you think this is a mistake."
            : "Thanks for registering. A training administrator will review your account. You will be able to start training once it is approved."}
        </p>
        <form action={signOut} className="mt-6">
          <button className="text-sm text-brand underline">Sign out</button>
        </form>
      </Card>
    </main>
  );
}
