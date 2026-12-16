import { NextResponse } from "next/server";
import { canViewAllProgress, getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExercise } from "@/features/practical/load";

// Streams one epoch image from the private storage bucket after checking that
// the user is active and allowed to see this exercise.
export async function GET(_req: Request, { params }: { params: Promise<{ exercise: string; file: string }> }) {
  const { exercise: slug, file } = await params;
  const user = await getCurrentUser();
  if (!user || user.status !== "active" || !user.role) return new NextResponse("Not authorised", { status: 403 });

  const loaded = await getExercise(slug).catch(() => null);
  if (!loaded || loaded.exercise.kind !== "epoch_drill") return new NextResponse("Not found", { status: 404 });
  const { exercise } = loaded;
  if (exercise.status !== "published" && !canViewAllProgress(user.role)) return new NextResponse("Not found", { status: 404 });
  if (!exercise.items.some((i) => i.image === file)) return new NextResponse("Not found", { status: 404 });

  const { data, error } = await createAdminClient().storage.from("epoch-images").download(`${slug}/${file}`);
  if (error || !data) return new NextResponse("Image not uploaded yet", { status: 404 });
  return new NextResponse(data, {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, max-age=3600" },
  });
}
