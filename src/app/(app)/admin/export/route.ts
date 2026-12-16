import { NextResponse } from "next/server";
import { getCurrentUser, canViewAllProgress } from "@/lib/auth";
import { listModules } from "@/features/content/load";
import { allProgress } from "@/features/progress/queries";
import { csvCell, summariseModule } from "@/features/progress/summary";
import { audit } from "@/lib/audit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !canViewAllProgress(user.role)) {
    return new NextResponse("Not authorised", { status: 403 });
  }
  const [modules, data] = await Promise.all([listModules(), allProgress()]);
  const header = ["Name", "Email", "Staff ID", "Account status", "Role", "Module", "Status", "Lessons done", "Lessons total", "Quiz attempts", "Best %", "Passed", "Last activity"];
  const rows = [header.map(csvCell).join(",")];
  for (const p of data.profiles) {
    for (const m of modules) {
      const s = summariseModule(m, p.id, data.lessons, data.attempts);
      rows.push([p.full_name, p.email, p.staff_id, p.status, p.role, m.title, s.status, s.lessonsDone, s.lessonsTotal, s.attempts, s.bestPercent, s.passed ? "Yes" : "No", s.lastActivity].map(csvCell).join(","));
    }
  }
  await audit(user.id, "progress.exported", null, { rows: rows.length - 1 });
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(rows.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sta-training-progress-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
