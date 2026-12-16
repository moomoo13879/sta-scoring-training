import Link from "next/link";
import { requireActiveUser, canViewAllProgress } from "@/lib/auth";
import { signOut } from "@/features/auth/actions";

const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Administrator",
  training_admin: "Training Administrator",
  trainer: "Trainer",
  learner: "Scorer/Learner",
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/dashboard" className="font-semibold text-brand">STA Scoring Training</Link>
            <Link href="/dashboard" className="hover:underline">My training</Link>
            <Link href="/practice" className="hover:underline">Practical scoring</Link>
            {canViewAllProgress(user.role) ? <Link href="/admin" className="hover:underline">Administration</Link> : null}
          </nav>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{user.fullName || user.email} · {ROLE_LABEL[user.role ?? ""] ?? ""}</span>
            <form action={signOut}><button className="text-brand underline">Sign out</button></form>
          </div>
        </div>
      </header>
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900">
        Proof of concept. Training content is draft and awaiting clinical review.
      </div>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
