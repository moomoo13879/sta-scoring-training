import { Card, secondaryButtonClass } from "@/components/ui";
import { isAdminRole, requireProgressViewer } from "@/lib/auth";
import { listModules } from "@/features/content/load";
import { allProgress } from "@/features/progress/queries";
import { summariseModule } from "@/features/progress/summary";
import { approveUser, setUserStatus } from "@/features/admin/actions";
import { InviteForm } from "./invite-form";

const ROLES = [
  { value: "learner", label: "Scorer/Learner" },
  { value: "trainer", label: "Trainer" },
  { value: "training_admin", label: "Training Administrator" },
  { value: "super_admin", label: "Super Administrator" },
];

export default async function AdminPage() {
  const viewer = await requireProgressViewer();
  const canManage = isAdminRole(viewer.role);
  const [modules, data] = await Promise.all([listModules(), allProgress()]);
  const pending = data.profiles.filter((p) => p.status === "pending");
  const people = data.profiles.filter((p) => p.status !== "pending");
  const roleOptions = viewer.role === "super_admin" ? ROLES : ROLES.filter((r) => r.value !== "super_admin");

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Administration</h1>
        <a href="/admin/export" className={secondaryButtonClass}>Download progress (CSV)</a>
      </div>

      {canManage ? (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Waiting for approval ({pending.length})</h2>
          {pending.length === 0 ? <p className="text-sm text-slate-600">Nobody is waiting.</p> : (
            <ul className="divide-y divide-slate-100">
              {pending.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <span><strong>{p.full_name || "(no name)"}</strong> · {p.email} · registered {new Date(p.created_at).toLocaleDateString("en-AU")}</span>
                  <form action={approveUser} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={p.id} />
                    <select name="role" defaultValue="learner" className="rounded-md border border-slate-300 px-2 py-1">
                      {roleOptions.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                    <button className={secondaryButtonClass}>Approve</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}

      {canManage ? (
        <Card>
          <h2 className="mb-3 text-lg font-semibold">Invite someone</h2>
          <InviteForm roles={roleOptions} />
        </Card>
      ) : null}

      <Card>
        <h2 className="mb-3 text-lg font-semibold">Training progress</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Staff ID</th>
                <th className="py-2 pr-4">Account</th>
                {modules.map((m) => <th key={m.slug} className="py-2 pr-4">{m.title}</th>)}
                {canManage ? <th className="py-2" /> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 pr-4"><div className="font-medium">{p.full_name || p.email}</div><div className="text-xs text-slate-500">{p.email}</div></td>
                  <td className="py-2 pr-4">{p.staff_id ?? "—"}</td>
                  <td className="py-2 pr-4">{p.status}{p.role ? ` · ${ROLES.find((r) => r.value === p.role)?.label}` : ""}</td>
                  {modules.map((m) => {
                    const s = summariseModule(m, p.id, data.lessons, data.attempts);
                    return (
                      <td key={m.slug} className="py-2 pr-4">
                        <div>{s.status}</div>
                        <div className="text-xs text-slate-500">
                          Lessons {s.lessonsDone}/{s.lessonsTotal} · Best {s.bestPercent === null ? "—" : `${s.bestPercent}%`} · {s.attempts} attempt{s.attempts === 1 ? "" : "s"}
                        </div>
                      </td>
                    );
                  })}
                  {canManage ? (
                    <td className="py-2">
                      {p.id !== viewer.id ? (
                        <form action={setUserStatus}>
                          <input type="hidden" name="userId" value={p.id} />
                          <input type="hidden" name="status" value={p.status === "suspended" ? "active" : "suspended"} />
                          <button className="text-xs text-brand underline">{p.status === "suspended" ? "Reactivate" : "Suspend"}</button>
                        </form>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
